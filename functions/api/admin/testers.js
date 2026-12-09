// functions/api/admin/testers.js — the owner's list of requests to join a
// test (Cloudflare Access only). GET ?app=&platform=&status= ; POST
// {ids:[…], status} changes the status of several at once.

import { APPS, TESTER_PLATFORMS, TESTER_STATUSES, json, ensureSchema, nowIso } from "../../../lib/feedback/common.js";
import { adminEmail } from "../../../lib/feedback/access.js";

async function guard(request, env) {
  if (!env.DB) return json({ ok: false, error: "not_configured" }, 503);
  let who = null;
  try {
    who = await adminEmail(request, env);
  } catch {
    who = null;
  }
  if (!who) return json({ ok: false, error: "unauthorized" }, 401);
  await ensureSchema(env.DB);
  return null;
}

export async function onRequestGet({ request, env }) {
  const denied = await guard(request, env);
  if (denied) return denied;
  const u = new URL(request.url);
  const where = [];
  const args = [];
  const app = u.searchParams.get("app") || "";
  const platform = u.searchParams.get("platform") || "";
  if (APPS.includes(app)) { where.push("app = ?"); args.push(app); }
  if (TESTER_PLATFORMS.includes(platform)) { where.push("platform = ?"); args.push(platform); }
  const w = where.length ? "WHERE " + where.join(" AND ") : "";
  const rows = await env.DB.prepare(`SELECT * FROM tester_requests ${w} ORDER BY CASE status WHEN 'new' THEN 0 WHEN 'accepted' THEN 1 WHEN 'notified' THEN 2 ELSE 3 END, id DESC LIMIT 2000`).bind(...args).all();
  return json({ ok: true, requests: rows.results || [] });
}

export async function onRequestPost({ request, env }) {
  const denied = await guard(request, env);
  if (denied) return denied;
  let d;
  try {
    d = await request.json();
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  const ids = Array.isArray(d.ids) ? d.ids.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 2000) : [];
  if (!ids.length || !TESTER_STATUSES.includes(d.status)) return json({ ok: false, error: "bad_request" }, 400);
  const r = await env.DB
    .prepare(`UPDATE tester_requests SET status = ?, updated_at = ? WHERE id IN (${ids.map(() => "?").join(",")})`)
    .bind(d.status, nowIso(), ...ids)
    .run();
  return json({ ok: true, changed: r.meta?.changes ?? 0 });
}

export function onRequest() {
  return json({ ok: false, error: "method" }, 405);
}
