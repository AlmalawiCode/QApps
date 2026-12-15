// functions/api/testers.js — POST /api/testers: a request to join an app's
// closed test (owner, 2026-12-09). Nothing is sent to anyone and nobody is
// added automatically: the owner accepts each request in /admin/testers/.
// Protection: same-origin, Turnstile, 3 requests a day per visitor, 100 a
// day for the whole site, email shape, one row per app+phone+email.

import { APPS, TESTER_PLATFORMS, TESTER_LIMITS, EMAIL_RE, json, sha256hex, ensureSchema, nowIso, readLimited, parseJsonBytes } from "../../lib/feedback/common.js";

const DEFAULT_ORIGINS = ["https://qeuapps.com", "https://www.qeuapps.com"];
const clean = (v, max) => (typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, max) : "");

export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.TURNSTILE_SECRET || !env.IP_SALT) return json({ ok: false, error: "not_configured" }, 503);
  const origins = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!(origins.length ? origins : DEFAULT_ORIGINS).includes(request.headers.get("Origin") || "")) {
    return json({ ok: false, error: "origin" }, 403);
  }
  const raw = await readLimited(request, 6000);
  if (!raw) return json({ ok: false, error: "too_large" }, 413);
  let d;
  try {
    d = parseJsonBytes(raw);
    if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error("not an object");
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  if (clean(d.website, 200) !== "") return json({ ok: true });      // robot
  if (!(Number(d.t) >= 2000)) return json({ ok: true });            // too fast

  const app = clean(d.app, 40);
  const platform = clean(d.platform, 10);
  const email = clean(d.email, 120).toLowerCase();
  const name = clean(d.name, 80) || null;
  if (!APPS.includes(app) || !TESTER_PLATFORMS.includes(platform)) return json({ ok: false, error: "bad_request" }, 400);
  if (!EMAIL_RE.test(email)) return json({ ok: false, error: "email" }, 400);

  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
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

  const db = env.DB;
  await ensureSchema(db);
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const ipHash = await sha256hex(`join|${env.IP_SALT}|${ip}|${day}`);
  await db.prepare("DELETE FROM rate_hits WHERE ts < ?").bind(now - 86_400_000).run();
  const hits = await db.prepare("SELECT COUNT(*) AS n FROM rate_hits WHERE ip_hash = ?").bind(ipHash).first();
  if ((hits?.n || 0) >= TESTER_LIMITS.perDay) return json({ ok: false, error: "rate_limited" }, 429);
  const today = await db.prepare("SELECT COUNT(*) AS n FROM tester_requests WHERE created_at >= ?").bind(day + "T00:00:00.000Z").first();
  if ((today?.n || 0) >= TESTER_LIMITS.dailyCap) return json({ ok: false, error: "busy" }, 429);

  await db.prepare("INSERT INTO rate_hits (ip_hash, ts) VALUES (?, ?)").bind(ipHash, now).run();
  const had = await db.prepare("SELECT status FROM tester_requests WHERE app = ? AND platform = ? AND email = ?").bind(app, platform, email).first();
  if (had) return json({ ok: true, already: true, status: had.status === "rejected" ? "new" : had.status });
  const iso = nowIso();
  await db.prepare("INSERT INTO tester_requests (app, platform, email, name, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'new', ?, ?)")
    .bind(app, platform, email, name, iso, iso).run();
  return json({ ok: true });
}

export function onRequest() {
  return json({ ok: false, error: "method" }, 405);
}
