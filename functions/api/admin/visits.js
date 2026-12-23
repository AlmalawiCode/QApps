// functions/api/admin/visits.js — the owner's daily visit count of the three learning sections
// (/admin/visits/, owner 2026-12-23). Cloudflare Access only. Reads the site's own page counter
// (store_clicks, written by /api/promo/e): no cookie, no address.
//
// GET ?days=30 → per Saudi day and section (ar = /learn/arabic-grade-5/, en = /learn/english-grade-5/,
//   prog = /learn/programming/):
//     v = visitors: browser sessions that opened the section (kind "sect", counted since `since`)
//     d = direct arrivals: sessions whose FIRST page of the site was in the section (kind "visit")
//     p = pages opened in the section (kind "visit" + "view")
//   Lessons are not listed one by one: any page of a section counts for the section.

import { adminEmail } from "../../../lib/feedback/access.js";
import { jsonOut, ensurePromoSchema } from "../../../lib/promo/common.js";

const DAY = "substr(datetime(created_at, '+3 hours'), 1, 10)";
const SECT = `CASE WHEN page LIKE '/learn/arabic-grade-5/%' THEN 'ar'
                   WHEN page LIKE '/learn/english-grade-5/%' THEN 'en'
                   WHEN page LIKE '/learn/programming/%' THEN 'prog' END`;

export async function onRequestGet({ request, env }) {
  if (!env.DB) return jsonOut({ ok: false, error: "not_configured" }, 503);
  let who = null;
  try {
    who = await adminEmail(request, env);
  } catch {
    who = null;
  }
  if (!who) return jsonOut({ ok: false, error: "unauthorized" }, 401);
  await ensurePromoSchema(env.DB);

  const days = Math.min(366, Math.max(1, Number(new URL(request.url).searchParams.get("days")) || 30));
  const today = new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10);
  const since = new Date(new Date(today + "T00:00:00+03:00").getTime() - (days - 1) * 86_400_000).toISOString();
  const [rows, first] = await env.DB.batch([
    env.DB.prepare(
      `SELECT ${DAY} AS day, ${SECT} AS s, SUM(kind = 'sect') AS v, SUM(kind = 'visit') AS d, SUM(kind IN ('visit', 'view')) AS p
         FROM store_clicks
        WHERE created_at >= ? AND page LIKE '/learn/%' AND kind IN ('visit', 'view', 'sect')
        GROUP BY day, s HAVING s IS NOT NULL ORDER BY day DESC`
    ).bind(since),
    env.DB.prepare(`SELECT MIN(${DAY}) AS day, MIN(created_at) AS at FROM store_clicks WHERE kind = 'sect'`),
  ]);
  return jsonOut({ ok: true, today, days, since: first.results?.[0]?.day || null, since_at: first.results?.[0]?.at || null, rows: rows.results || [] });
}

export function onRequest() {
  return jsonOut({ ok: false, error: "method" }, 405);
}
