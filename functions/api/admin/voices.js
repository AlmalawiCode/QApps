// functions/api/admin/voices.js — the owner's results of the narrator-voice vote (/voices/), Cloudflare
// Access only. GET ?round=r1 → every vote of that round (the page adds them up) + the list of rounds.
// POST {delete:[ids]} removes test or unwanted votes.

import { json } from "../../../lib/feedback/common.js";
import { adminEmail } from "../../../lib/feedback/access.js";
import { ensureVoiceSchema } from "../../../lib/feedback/voices.js";

async function guard(request, env) {
  if (!env.DB) return json({ ok: false, error: "not_configured" }, 503);
  let who = null;
  try {
    who = await adminEmail(request, env);
  } catch {
    who = null;
  }
  if (!who) return json({ ok: false, error: "unauthorized" }, 401);
  await ensureVoiceSchema(env.DB);
  return null;
}

export async function onRequestGet({ request, env }) {
  const denied = await guard(request, env);
  if (denied) return denied;
  const round = new URL(request.url).searchParams.get("round") || "r1";
  if (!/^r\d{1,3}$/.test(round)) return json({ ok: false, error: "bad_request" }, 400);
  const rounds = await env.DB.prepare("SELECT round, COUNT(*) AS n FROM voice_votes GROUP BY round ORDER BY round").all();
  const rows = await env.DB.prepare("SELECT id, ratings, best, play_order, name, note, device, seconds, created_at FROM voice_votes WHERE round = ? ORDER BY id DESC LIMIT 5000").bind(round).all();
  return json({ ok: true, round, rounds: rounds.results || [], votes: rows.results || [] });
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
  const ids = Array.isArray(d.delete) ? d.delete.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 500) : [];
  if (!ids.length) return json({ ok: false, error: "bad_request" }, 400);
  const r = await env.DB.prepare(`DELETE FROM voice_votes WHERE id IN (${ids.map(() => "?").join(",")})`).bind(...ids).run();
  return json({ ok: true, deleted: r.meta?.changes ?? 0 });
}

export function onRequest() {
  return json({ ok: false, error: "method" }, 405);
}
