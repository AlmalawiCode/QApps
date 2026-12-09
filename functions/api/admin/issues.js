// functions/api/admin/issues.js — the owner's list of known problems
// (Cloudflare Access only, like the rest of /api/admin/).
//   GET  /api/admin/issues?app=mishkat       → all, hidden ones too
//   POST /api/admin/issues {id?, app, category, title, status, fixed_in,
//                           workaround, hidden, message_id}
//        no id → add; with id → change the fields given.

import { APPS, CATEGORY_RE, ISSUE_STATUSES, json, ensureSchema, nowIso } from "../../../lib/feedback/common.js";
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

const txt = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function onRequestGet({ request, env }) {
  const denied = await guard(request, env);
  if (denied) return denied;
  const app = new URL(request.url).searchParams.get("app") || "";
  const rows = await env.DB
    .prepare(`SELECT * FROM known_issues ${APPS.includes(app) ? "WHERE app = ?" : ""} ORDER BY hidden, category, id DESC`)
    .bind(...(APPS.includes(app) ? [app] : []))
    .all();
  return json({ ok: true, issues: rows.results || [] });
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
  const db = env.DB;
  const now = nowIso();
  if (!d.id) {
    const title = txt(d.title, 300);
    if (!APPS.includes(d.app) || !CATEGORY_RE.test(d.category || "") || !title) {
      return json({ ok: false, error: "bad_request" }, 400);
    }
    const status = ISSUE_STATUSES.includes(d.status) ? d.status : "working";
    const mid = Number.isInteger(Number(d.message_id)) && Number(d.message_id) > 0 ? Number(d.message_id) : null;
    const r = await db
      .prepare("INSERT INTO known_issues (app, category, title, status, fixed_in, workaround, message_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id")
      .bind(d.app, d.category, title, status, txt(d.fixed_in, 20) || null, txt(d.workaround, 600) || null, mid, now, now)
      .first();
    return json({ ok: true, id: r?.id });
  }
  const id = Number(d.id);
  if (!Number.isInteger(id) || id < 1) return json({ ok: false, error: "bad_request" }, 400);
  const sets = [];
  const args = [];
  if (d.title !== undefined) { const t = txt(d.title, 300); if (!t) return json({ ok: false, error: "bad_request" }, 400); sets.push("title = ?"); args.push(t); }
  if (d.category !== undefined) { if (!CATEGORY_RE.test(d.category)) return json({ ok: false, error: "bad_request" }, 400); sets.push("category = ?"); args.push(d.category); }
  if (d.status !== undefined) { if (!ISSUE_STATUSES.includes(d.status)) return json({ ok: false, error: "bad_request" }, 400); sets.push("status = ?"); args.push(d.status); }
  if (d.fixed_in !== undefined) { sets.push("fixed_in = ?"); args.push(txt(d.fixed_in, 20) || null); }
  if (d.workaround !== undefined) { sets.push("workaround = ?"); args.push(txt(d.workaround, 600) || null); }
  if (d.hidden !== undefined) { sets.push("hidden = ?"); args.push(d.hidden ? 1 : 0); }
  if (!sets.length) return json({ ok: false, error: "bad_request" }, 400);
  sets.push("updated_at = ?"); args.push(now);
  const r = await db.prepare(`UPDATE known_issues SET ${sets.join(", ")} WHERE id = ?`).bind(...args, id).run();
  return json({ ok: true, changed: r.meta?.changes ?? 0 });
}

export function onRequest() {
  return json({ ok: false, error: "method" }, 405);
}
