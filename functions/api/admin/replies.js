// functions/api/admin/replies.js — «الردود» (/admin/replies/, owner 2026-12-19).
//   GET  /api/admin/replies                 → every row of reply_queue + counts
//   POST /api/admin/replies {items:[{id, accepted, reply, reply_subject, comment, close}]}
//                                           → the owner's decision, several at once
// Cloudflare Access only. The page never sends an email: it stores the owner's
// decision; a reply is sent from the owner's laptop only when its row says
// state = approved. A row already sent can no longer be changed here.

import { REPLY_LIMITS, json, ensureSchema, nowIso } from "../../../lib/feedback/common.js";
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
  const rows = await env.DB.prepare(
    "SELECT * FROM reply_queue ORDER BY CASE state WHEN 'proposed' THEN 0 WHEN 'changes' THEN 1 WHEN 'approved' THEN 2 WHEN 'sent' THEN 3 ELSE 4 END, id DESC LIMIT 500"
  ).all();
  const list = rows.results || [];
  const counts = {};
  for (const r of list) counts[r.state] = (counts[r.state] || 0) + 1;
  return json({ ok: true, replies: list, counts });
}

const text = (v, max) => (typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) : null);

export async function onRequestPost({ request, env }) {
  const denied = await guard(request, env);
  if (denied) return denied;
  let d;
  try {
    d = await request.json();
  } catch {
    return json({ ok: false, error: "bad_request" }, 400);
  }
  const items = Array.isArray(d.items) ? d.items.slice(0, 200) : [];
  if (!items.length) return json({ ok: false, error: "bad_request" }, 400);
  const ids = [];
  for (const it of items) {
    const id = Number(it && it.id);
    if (!Number.isInteger(id) || id <= 0) return json({ ok: false, error: "bad_request" }, 400);
    ids.push(id);
  }
  const cur = await env.DB.prepare(`SELECT id, state, reply, reply_subject FROM reply_queue WHERE id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all();
  const have = new Map((cur.results || []).map((r) => [r.id, r]));
  const now = nowIso();
  const stmts = [];
  for (const it of items) {
    const row = have.get(Number(it.id));
    if (!row || row.state === "sent") continue; // unknown, or already sent: untouched
    const reply = text(it.reply, REPLY_LIMITS.reply) ?? (row.reply || "");
    const subject = text(it.reply_subject, REPLY_LIMITS.subject) ?? (row.reply_subject || "");
    const comment = text(it.comment, REPLY_LIMITS.comment) || null;
    const close = it.close === true;
    const accepted = it.accepted === true && !close;
    // Accepted needs a text to send. «لا يحتاج رداً» closes the row.
    if (accepted && !reply) return json({ ok: false, error: "empty_reply", id: row.id }, 400);
    const state = close ? "closed" : accepted ? "approved" : comment ? "changes" : "proposed";
    const edited = reply !== (row.reply || "") || subject !== (row.reply_subject || "");
    stmts.push(
      env.DB.prepare(
        "UPDATE reply_queue SET accepted = ?, state = ?, comment = ?, reply = ?, reply_subject = ?, " +
          "edited = CASE WHEN ? = 1 THEN 1 ELSE edited END, saved_at = ? WHERE id = ? AND state != 'sent'"
      ).bind(accepted ? 1 : 0, state, comment, reply, subject, edited ? 1 : 0, now, row.id)
    );
  }
  if (!stmts.length) return json({ ok: true, changed: 0, saved_at: now });
  const res = await env.DB.batch(stmts);
  const changed = res.reduce((n, r) => n + (r.meta?.changes ?? 0), 0);
  return json({ ok: true, changed, saved_at: now });
}

export function onRequest() {
  return json({ ok: false, error: "method" }, 405);
}
