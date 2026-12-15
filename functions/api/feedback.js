// functions/api/feedback.js — POST /api/feedback: a visitor's message from
// the "Contact & suggest" page (/suggest/). Saves it in D1 after every
// protection layer of the approved proposal (decision ه):
//   site-only origin · hidden honeypot field · minimum time on the page ·
//   field checks · Cloudflare Turnstile · per-visitor hour/day limits ·
//   a daily cap for the whole site · "suspicious" flag for many links.
// Fails closed: without its configuration it answers 503 "not_configured"
// and the page falls back to WhatsApp / email, so nothing is lost.
//
// Env (Pages → Settings): DB (D1 binding), TURNSTILE_SECRET, IP_SALT,
// optional ALLOWED_ORIGINS (comma list), DAILY_CAP, FILES (R2 binding).
//
// Pictures and a voice note (owner, 2026-12-09): the page then sends
// multipart/form-data — the same fields as JSON in a part named "data",
// up to 3 pictures "image0..2" and one "audio" with "seconds". Each file
// is checked by its own first bytes and size, kept in the private bucket
// FILES and described in `attachments`. A voice note may stand without
// text. Past the site's daily file budget the text is still saved.

import { APPS, TYPES, LANGS, SOURCES, PLATFORMS, LIMITS, FILE_LIMITS, CATEGORY_RE, sniff, json, sha256hex, ensureSchema, nowIso, readLimited, parseJsonBytes } from "../../lib/feedback/common.js";

const DEFAULT_ORIGINS = ["https://qeuapps.com", "https://www.qeuapps.com"];

function clean(v, max) {
  return typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, max) : "";
}

export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.TURNSTILE_SECRET || !env.IP_SALT) {
    return json({ ok: false, error: "not_configured" }, 503);
  }

  // Only from our own pages.
  const origins = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const allowed = origins.length ? origins : DEFAULT_ORIGINS;
  const origin = request.headers.get("Origin") || "";
  if (!allowed.includes(origin)) return json({ ok: false, error: "origin" }, 403);

  const ctype = request.headers.get("content-type") || "";
  const multipart = ctype.startsWith("multipart/form-data");
  const raw = await readLimited(request, multipart ? FILE_LIMITS.maxRequestBytes : 16_000);
  if (!raw) return json({ ok: false, error: "too_large" }, 413);
  let data;
  const files = []; // {kind, mime, ext, bytes: Uint8Array, seconds}
  try {
    if (multipart) {
      const form = await new Response(raw, { headers: { "content-type": ctype } }).formData();
      data = JSON.parse(String(form.get("data") || "{}"));
      for (let i = 0; i < FILE_LIMITS.maxImages; i++) {
        const f = form.get("image" + i);
        if (f && typeof f !== "string") files.push({ part: "image", f });
      }
      const a = form.get("audio");
      if (a && typeof a !== "string") {
        files.push({ part: "audio", f: a, seconds: Math.round(Number(form.get("seconds")) || 0) });
      }
    } else {
      data = parseJsonBytes(raw);
    }
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return json({ ok: false, error: "bad_request" }, 400);
  for (const x of files) {
    const max = x.part === "image" ? FILE_LIMITS.maxImageBytes : FILE_LIMITS.maxAudioBytes;
    if (x.f.size > max) return json({ ok: false, error: "file_too_large" }, 413);
    x.bytes = new Uint8Array(await x.f.arrayBuffer());
    const t = sniff(x.bytes);
    if (!t || t.kind !== x.part) return json({ ok: false, error: "file_type" }, 415);
    Object.assign(x, t);
    if (x.kind === "audio" && x.seconds > FILE_LIMITS.maxAudioSeconds + 5) {
      return json({ ok: false, error: "audio_too_long" }, 413);
    }
  }
  const hasAudio = files.some((x) => x.kind === "audio");

  // Robots: the hidden field is filled, or the form was sent too fast.
  // Answer "ok" so a robot learns nothing, and save nothing.
  if (clean(data.website, 200) !== "") return json({ ok: true });
  if (!(Number(data.t) >= LIMITS.minMillis)) return json({ ok: true });

  const app = clean(data.app, 40);
  const type = clean(data.type, 20);
  const body = clean(data.message, LIMITS.maxText + 1);
  const name = clean(data.name, LIMITS.maxName);
  const contact = clean(data.contact, LIMITS.maxContact);
  const lang = LANGS.includes(data.lang) ? data.lang : "en";
  // From inside an app? (see SOURCES in common.js)
  const source = SOURCES.includes(data.source) ? data.source : "web";
  const platform = source === "app" && PLATFORMS.includes(data.platform) ? data.platform : null;
  const appVersion = source === "app" ? clean(data.appVersion, 20).replace(/[^0-9A-Za-z.+-]/g, "") || null : null;
  const userLang = /^[a-z]{2}$/.test(data.userLang || "") ? data.userLang : lang;
  // «الإبلاغ عن مشكلة»: the part of the app, and the phone if the page knew it.
  const category = CATEGORY_RE.test(data.category || "") ? data.category : null;
  const device = clean(data.device, 80) || null;
  if (!APPS.includes(app) || !TYPES.includes(type)) return json({ ok: false, error: "bad_request" }, 400);
  // A voice note may stand alone (owner: some would rather speak than write).
  if (body.length > LIMITS.maxText || (body.length < LIMITS.minText && !hasAudio)) {
    return json({ ok: false, error: "length" }, 400);
  }

  // Cloudflare Turnstile ("not a robot"), checked on the server.
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const form = new FormData();
  form.append("secret", env.TURNSTILE_SECRET);
  form.append("response", clean(data.token, 4096));
  form.append("remoteip", ip);
  let verdict = { success: false };
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    verdict = await r.json();
  } catch {
    return json({ ok: false, error: "verify_unavailable" }, 503);
  }
  if (!verdict.success) return json({ ok: false, error: "bot_check" }, 403);

  const db = env.DB;
  await ensureSchema(db);

  // Per-visitor limits. The address is kept only as a salted fingerprint
  // that changes every day, and rows older than 24 hours are deleted.
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const ipHash = await sha256hex(`${env.IP_SALT}|${ip}|${day}`);
  await db.prepare("DELETE FROM rate_hits WHERE ts < ?").bind(now - 86_400_000).run();
  const hits = await db
    .prepare("SELECT SUM(ts >= ?) AS hour, COUNT(*) AS day FROM rate_hits WHERE ip_hash = ?")
    .bind(now - 3_600_000, ipHash)
    .first();
  if ((hits?.hour || 0) >= LIMITS.perHour || (hits?.day || 0) >= LIMITS.perDay) {
    return json({ ok: false, error: "rate_limited" }, 429);
  }

  // A cap for the whole site, so an attack can never flood the inbox.
  const cap = Number(env.DAILY_CAP) || LIMITS.dailyCap;
  const today = await db
    .prepare("SELECT COUNT(*) AS n FROM messages WHERE created_at >= ?")
    .bind(day + "T00:00:00.000Z")
    .first();
  if ((today?.n || 0) >= cap) return json({ ok: false, error: "busy" }, 429);

  const links = (body.match(/https?:\/\/|www\./gi) || []).length;
  const flagged = links > LIMITS.maxLinks ? 1 : 0;

  const created = nowIso();
  const row = await db.prepare(
    "INSERT INTO messages (created_at, app, type, body, name, contact, lang, status, flagged, source, platform, app_version, user_lang, category, device) " +
    "VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?) RETURNING id"
  ).bind(created, app, type, body || "🎙️", name || null, contact || null, lang, flagged, source, platform, appVersion, userLang, category, device).first();
  await db.prepare("INSERT INTO rate_hits (ip_hash, ts) VALUES (?, ?)").bind(ipHash, now).run();

  // The files: within the site's budget for the day, else the text alone.
  let filesKept = 0;
  if (files.length && env.FILES && row) {
    const used = await db
      .prepare("SELECT COALESCE(SUM(bytes), 0) AS b FROM attachments WHERE created_at >= ?")
      .bind(day + "T00:00:00.000Z")
      .first();
    const total = files.reduce((n, x) => n + x.bytes.length, 0);
    if ((used?.b || 0) + total <= FILE_LIMITS.dailyBytes) {
      let n = 0;
      for (const x of files) {
        const key = `msg/${row.id}/${++n}.${x.ext}`;
        try {
          await env.FILES.put(key, x.bytes, { httpMetadata: { contentType: x.mime } });
          await db.prepare(
            "INSERT INTO attachments (message_id, created_at, kind, mime, r2_key, bytes, seconds) VALUES (?, ?, ?, ?, ?, ?, ?)"
          ).bind(row.id, created, x.kind, x.mime, key, x.bytes.length, x.kind === "audio" ? x.seconds || null : null).run();
          filesKept++;
        } catch {
          // The text is saved; a lost file must not lose the message.
        }
      }
    }
  }
  return json({ ok: true, files: filesKept, filesSent: files.length });
}

export function onRequest() {
  return json({ ok: false, error: "method" }, 405);
}
