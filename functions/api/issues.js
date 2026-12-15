// functions/api/issues.js — the known problems of an app («الإبلاغ عن مشكلة»,
// owner 2026-12-09). Public:
//   GET  /api/issues?app=mishkat        → the visible known problems
//   POST /api/issues {id}               → «نعم، هذه مشكلتي» (+1 to found)
// The owner writes them in /admin/ (functions/api/admin/issues.js).

import { APPS, json, sha256hex, ensureSchema, nowIso, readLimited, parseJsonBytes } from "../../lib/feedback/common.js";

const DEFAULT_ORIGINS = ["https://qeuapps.com", "https://www.qeuapps.com"];
const VOTES_PER_DAY = 30;

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ ok: false, error: "not_configured" }, 503);
  const app = new URL(request.url).searchParams.get("app") || "";
  if (!APPS.includes(app)) return json({ ok: false, error: "bad_request" }, 400);
  await ensureSchema(env.DB);
  const rows = await env.DB
    .prepare(
      "SELECT id, category, title, status, fixed_in, workaround, found FROM known_issues " +
      "WHERE app = ? AND hidden = 0 ORDER BY CASE WHEN status = 'working' THEN 0 ELSE 1 END, COALESCE(updated_at, created_at) DESC"
    )
    .bind(app)
    .all();
  return json({ ok: true, issues: rows.results || [] });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.IP_SALT) return json({ ok: false, error: "not_configured" }, 503);
  const origins = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!(origins.length ? origins : DEFAULT_ORIGINS).includes(request.headers.get("Origin") || "")) {
    return json({ ok: false, error: "origin" }, 403);
  }
  const raw = await readLimited(request, 1000);
  if (!raw) return json({ ok: false, error: "too_large" }, 413);
  let data;
  try {
    data = parseJsonBytes(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("not an object");
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  const id = Number(data.id);
  if (!Number.isInteger(id) || id < 1) return json({ ok: false, error: "bad_request" }, 400);
  const db = env.DB;
  await ensureSchema(db);
  // A light limit per visitor (its own fingerprint, so it never uses up the
  // visitor's allowance for sending messages).
  const now = Date.now();
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const ipHash = await sha256hex(`vote|${env.IP_SALT}|${ip}|${new Date(now).toISOString().slice(0, 10)}`);
  const hits = await db.prepare("SELECT COUNT(*) AS n FROM rate_hits WHERE ip_hash = ? AND ts >= ?").bind(ipHash, now - 86_400_000).first();
  if ((hits?.n || 0) >= VOTES_PER_DAY) return json({ ok: true });
  const r = await db.prepare("UPDATE known_issues SET found = found + 1 WHERE id = ? AND hidden = 0").bind(id).run();
  await db.prepare("INSERT INTO rate_hits (ip_hash, ts) VALUES (?, ?)").bind(ipHash, now).run();
  return json({ ok: true, changed: r.meta?.changes ?? 0 });
}

export function onRequest() {
  return json({ ok: false, error: "method" }, 405);
}
