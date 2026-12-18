// functions/api/admin/inbox.js — ONE list for the owner (/admin/, 2026-12-19:
// «like Gmail: one line each, open it with a tap, and what is answered is not
// shown»). It joins the two tables the owner used to read on two pages:
//   messages     notes from /suggest/ and from the apps
//   reply_queue  the reply proposed for a note, and emails sent to the mailbox
//   GET /api/admin/inbox?box=open|done&q=   → rows, newest first, + counts
// A row is OPEN while it still needs the owner: a note not marked done whose
// reply (if any) is not sent, or an email whose reply is not sent or closed.
// Changes go through /api/admin/messages and /api/admin/replies as before.
// Cloudflare Access only.

import { json, ensureSchema } from "../../../lib/feedback/common.js";
import { adminEmail } from "../../../lib/feedback/access.js";

const REPLY_OPEN = new Set(["proposed", "changes", "approved"]);

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ ok: false, error: "not_configured" }, 503);
  let who = null;
  try {
    who = await adminEmail(request, env);
  } catch {
    who = null;
  }
  if (!who) return json({ ok: false, error: "unauthorized" }, 401);
  await ensureSchema(env.DB);
  const db = env.DB;
  const u = new URL(request.url);
  const box = u.searchParams.get("box") === "done" ? "done" : "open";
  const q = (u.searchParams.get("q") || "").trim().slice(0, 100).toLowerCase();

  const [notes, replies] = await db.batch([
    db.prepare("SELECT * FROM messages ORDER BY id DESC LIMIT 1000"),
    db.prepare("SELECT * FROM reply_queue ORDER BY id DESC LIMIT 1000"),
  ]);
  const byNote = new Map();
  for (const r of replies.results || []) if (r.source === "note") byNote.set(String(r.ref), r);

  const rows = [];
  for (const m of notes.results || []) {
    const r = byNote.get(String(m.id)) || null;
    const closed = m.status === "done" || m.status === "archived" || (r && !REPLY_OPEN.has(r.state));
    rows.push({
      key: "n" + m.id, kind: "note", id: m.id, open: !closed, at: m.created_at,
      app: m.app, type: m.type, name: m.name, contact: m.contact, subject: null, body: m.body,
      from_app: m.source === "app", platform: m.platform, app_version: m.app_version, device: m.device, category: m.category,
      status: m.status, note: m.note, reply: r,
    });
  }
  for (const r of replies.results || []) {
    if (r.source !== "email") continue;
    rows.push({
      key: "e" + r.id, kind: "email", id: null, open: REPLY_OPEN.has(r.state), at: r.received_at || r.created_at,
      app: r.app, type: null, name: r.from_name, contact: r.contact, subject: r.subject, body: r.body,
      status: null, note: null, reply: r,
    });
  }
  const counts = { open: rows.filter((x) => x.open).length, done: rows.filter((x) => !x.open).length };
  let list = rows.filter((x) => (box === "open" ? x.open : !x.open));
  if (q) {
    list = list.filter((x) => [x.body, x.name, x.contact, x.subject, x.note, x.reply && x.reply.reply].some((t) => t && String(t).toLowerCase().includes(q)));
  }
  list.sort((a, b) => String(b.at || "").localeCompare(String(a.at || "")));
  list = list.slice(0, 300);

  // Pictures and voice notes of the notes shown.
  const ids = list.filter((x) => x.kind === "note").map((x) => x.id);
  if (ids.length) {
    const att = await db
      .prepare(`SELECT id, message_id, kind, mime, bytes, seconds FROM attachments WHERE message_id IN (${ids.map(() => "?").join(",")}) ORDER BY id`)
      .bind(...ids)
      .all();
    const by = {};
    for (const a of att.results || []) (by[a.message_id] ||= []).push(a);
    for (const x of list) if (x.kind === "note") x.attachments = by[x.id] || [];
  }
  return json({ ok: true, box, rows: list, counts });
}

export function onRequest() {
  return json({ ok: false, error: "method" }, 405);
}
