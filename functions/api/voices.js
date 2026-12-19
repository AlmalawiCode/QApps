// functions/api/voices.js — POST /api/voices: one visitor's vote on the narrator voices of /voices/
// (owner, 2026-12-19). Each voice gets 3 (مريح) / 2 (مقبول) / 1 (غير مريح), plus one «best» voice per group
// (men / women, since round r2: they are never compared with each other).
// Nobody sees the results here; the owner reads them on /admin/voices/ (Cloudflare Access only).
// Protection: same-origin, Turnstile (when configured), honeypot + minimum time, 20 votes a day per
// connection (salted one-way fingerprint, kept 24 h), 2000 votes a day for the whole site.

import { json, sha256hex, nowIso, readLimited, parseJsonBytes } from "../../lib/feedback/common.js";
import { ensureVoiceSchema } from "../../lib/feedback/voices.js";

const DEFAULT_ORIGINS = ["https://qeuapps.com", "https://www.qeuapps.com"];
const ID_RE = /^v\d{2,3}$/;
const ROUND_RE = /^r\d{1,3}$/;
const LIMITS = { perDay: 20, dailyCap: 2000 };
const clean = (v, max) => (typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, max) : "");

export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.IP_SALT) return json({ ok: false, error: "not_configured" }, 503);
  const origins = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!(origins.length ? origins : DEFAULT_ORIGINS).includes(request.headers.get("Origin") || "")) {
    return json({ ok: false, error: "origin" }, 403);
  }
  const raw = await readLimited(request, 12000);
  if (!raw) return json({ ok: false, error: "too_large" }, 413);
  let d;
  try {
    d = parseJsonBytes(raw);
    if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error("not an object");
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  if (clean(d.website, 200) !== "") return json({ ok: true });   // robot
  if (!(Number(d.t) >= 5000)) return json({ ok: true });         // too fast to have listened

  const round = clean(d.round, 8);
  const r = d.ratings;
  if (!ROUND_RE.test(round) || !r || typeof r !== "object" || Array.isArray(r)) return json({ ok: false, error: "bad_request" }, 400);
  const ratings = {};
  for (const [k, v] of Object.entries(r).slice(0, 100)) {
    if (!ID_RE.test(k) || ![1, 2, 3].includes(v)) return json({ ok: false, error: "bad_request" }, 400);
    ratings[k] = v;
  }
  if (!Object.keys(ratings).length) return json({ ok: false, error: "bad_request" }, 400);
  // best: one voice per group since round r2 ({"m":"v04","f":"v06"}); a plain id in round r1.
  let best;
  if (typeof d.best === "string") {
    best = clean(d.best, 8);
    if (!(best in ratings)) return json({ ok: false, error: "bad_request" }, 400);
  } else if (d.best && typeof d.best === "object" && !Array.isArray(d.best)) {
    const b = {};
    for (const [g, id] of Object.entries(d.best).slice(0, 6)) {
      if (!/^[a-z]{1,8}$/.test(g) || typeof id !== "string" || !(id in ratings)) return json({ ok: false, error: "bad_request" }, 400);
      b[g] = id;
    }
    if (!Object.keys(b).length) return json({ ok: false, error: "bad_request" }, 400);
    best = JSON.stringify(b);
  } else {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  const order = Array.isArray(d.order) ? d.order.filter((x) => typeof x === "string" && ID_RE.test(x)).slice(0, 100) : [];
  const name = clean(d.name, 80) || null;
  const note = clean(d.note, 1000) || null;
  const device = d.mobile === true ? "mobile" : "desktop";

  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  if (env.TURNSTILE_SECRET) {
    const form = new FormData();
    form.append("secret", env.TURNSTILE_SECRET);
    form.append("response", clean(d.token, 4096));
    form.append("remoteip", ip);
    let verdict = { success: false };
    try {
      verdict = await (await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form })).json();
    } catch {
      return json({ ok: false, error: "verify_unavailable" }, 503);
    }
    if (!verdict.success) return json({ ok: false, error: "bot_check" }, 403);
  }

  const db = env.DB;
  await ensureVoiceSchema(db);
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const ipHash = await sha256hex(`voice|${env.IP_SALT}|${ip}|${day}`);
  await db.prepare("DELETE FROM rate_hits WHERE ts < ?").bind(now - 86_400_000).run();
  const hits = await db.prepare("SELECT COUNT(*) AS n FROM rate_hits WHERE ip_hash = ?").bind(ipHash).first();
  if ((hits?.n || 0) >= LIMITS.perDay) return json({ ok: false, error: "rate_limited" }, 429);
  const today = await db.prepare("SELECT COUNT(*) AS n FROM voice_votes WHERE created_at >= ?").bind(day + "T00:00:00.000Z").first();
  if ((today?.n || 0) >= LIMITS.dailyCap) return json({ ok: false, error: "busy" }, 429);

  await db.batch([
    db.prepare("INSERT INTO rate_hits (ip_hash, ts) VALUES (?, ?)").bind(ipHash, now),
    db.prepare("INSERT INTO voice_votes (round, ratings, best, play_order, name, note, device, seconds, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(round, JSON.stringify(ratings), best, JSON.stringify(order), name, note, device, Math.round(Number(d.t) / 1000), nowIso()),
  ]);
  return json({ ok: true });
}

export function onRequest() {
  return json({ ok: false, error: "method" }, 405);
}
