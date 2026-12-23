// functions/api/visits.js — GET /api/visits: visitor totals per day, for the owner's phone widget
// (owner 2026-12-23). PUBLIC, read only: a widget cannot pass Cloudflare Access. It gives counts and
// nothing else: no page, source, device, language, message or code. The full view stays in
// /admin/visits/ (functions/api/admin/visits.js), whose section counts this file must match.
//
// → { ok, today, since, days: [{ day, all, ar, en, prog }] }  the last 30 Saudi days, oldest first
//     all  = visitors of the whole site: browser sessions (kind "visit")
//     ar, en, prog = visitors of a learning section (kind "sect"); before `since`, the day when that
//            exact count began, direct arrivals (kind "visit" whose first page was in the section)

import { jsonOut, ensurePromoSchema } from "../../lib/promo/common.js";

const DAYS = 30;
const DAY_MS = 86_400_000;
const CACHE = "public, max-age=60"; // one database read a minute in each data centre, however often it is asked

const DAY = "substr(datetime(created_at, '+3 hours'), 1, 10)";
const SECT = `CASE WHEN page LIKE '/learn/arabic-grade-5/%' THEN 'ar'
                   WHEN page LIKE '/learn/english-grade-5/%' THEN 'en'
                   WHEN page LIKE '/learn/programming/%' THEN 'prog' END`;

export async function onRequestGet({ request, env, waitUntil }) {
  if (!env.DB) return jsonOut({ ok: false, error: "not_configured" }, 503);

  const cache = typeof caches === "undefined" ? null : caches.default;
  const key = new URL("/api/visits", request.url).href; // a query string does not get past the cache
  const hit = cache && (await cache.match(key));
  if (hit) return hit;

  await ensurePromoSchema(env.DB);
  const today = new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10);
  const start = new Date(today + "T00:00:00+03:00").getTime() - (DAYS - 1) * DAY_MS;
  const [rows, first] = await env.DB.batch([
    env.DB.prepare(
      `SELECT ${DAY} AS day, ${SECT} AS s, SUM(kind = 'visit') AS d, SUM(kind = 'sect') AS v
         FROM store_clicks
        WHERE created_at >= ? AND kind IN ('visit', 'sect')
        GROUP BY day, s`
    ).bind(new Date(start).toISOString()),
    env.DB.prepare(`SELECT MIN(${DAY}) AS day FROM store_clicks WHERE kind = 'sect'`),
  ]);

  const since = first.results?.[0]?.day || null;
  const days = Array.from({ length: DAYS }, (_, i) => ({
    day: new Date(start + 3 * 3_600_000 + i * DAY_MS).toISOString().slice(0, 10), all: 0, ar: 0, en: 0, prog: 0,
  }));
  const byDay = new Map(days.map((d) => [d.day, d]));
  for (const r of rows.results || []) {
    const d = byDay.get(r.day);
    if (!d) continue;
    d.all += r.d;
    if (r.s) d[r.s] = since && r.day >= since ? r.v : r.d;
  }

  const res = jsonOut({ ok: true, today, since, days }, 200, CACHE);
  if (cache) waitUntil(cache.put(key, res.clone()));
  return res;
}

export function onRequest() {
  return jsonOut({ ok: false, error: "method" }, 405);
}
