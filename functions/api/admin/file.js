// functions/api/admin/file.js — GET /api/admin/file?id=<attachment id>:
// one picture or voice note of a message, from the private bucket FILES.
// Same guard as the dashboard (Cloudflare Access); never cached publicly.

import { json, ensureSchema } from "../../../lib/feedback/common.js";
import { adminEmail } from "../../../lib/feedback/access.js";

export async function onRequestGet({ request, env }) {
  if (!env.DB || !env.FILES) return json({ ok: false, error: "not_configured" }, 503);
  let who = null;
  try {
    who = await adminEmail(request, env);
  } catch {
    who = null;
  }
  if (!who) return json({ ok: false, error: "unauthorized" }, 401);
  await ensureSchema(env.DB);
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id < 1) return json({ ok: false, error: "bad_request" }, 400);
  const a = await env.DB.prepare("SELECT r2_key, mime FROM attachments WHERE id = ?").bind(id).first();
  if (!a) return json({ ok: false, error: "not_found" }, 404);
  const obj = await env.FILES.get(a.r2_key);
  if (!obj) return json({ ok: false, error: "not_found" }, 404);
  return new Response(obj.body, {
    headers: {
      "content-type": a.mime,
      "cache-control": "private, max-age=3600",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex",
    },
  });
}

export function onRequest() {
  return json({ ok: false, error: "method" }, 405);
}
