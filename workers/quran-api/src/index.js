// workers/quran-api/src/index.js — the apps' go-between for the Quran Foundation
// (QF) Content API, served at https://api.qeuapps.com.
//
// Why it exists: QF's terms forbid putting the client secret inside a mobile app
// ("A browser or mobile app must not embed a Content API client_secret"), so the
// phone asks this Worker, and the Worker asks QF with the secret. The recordings
// themselves never pass through here: the phone downloads them straight from QF's
// audio hosts. QF's terms also forbid re-hosting the recordings, so nothing here
// stores audio — only the small JSON answers, for at most one day.
//
// Endpoints (all GET, JSON):
//   /v1/reciters?lang=ar|en       both QF catalogues: ayah-by-ayah recitations and
//                                 chapter (one file per surah) reciters
//   /v1/ayahs/{recitation}/{surah}  one audio URL per ayah (absolute)
//   /v1/surah/{reciter}/{surah}     one audio file for the surah + ayah timings with
//                                 word segments [word_index, start_ms, end_ms]
//   /v1/health                    is the secret configured? (no QF call)
//
// Protection (owner decision 5-أ): only these paths, surah 1..114, ids that exist in
// QF's catalogue, and rate limits per phone (X-Device header) and per IP.
//
// Paths and token flow follow QF's official SDK @quranjs/api 3.19.0:
//   POST {auth}/oauth2/token  (Basic client_id:secret, grant_type=client_credentials)
//   headers x-auth-token + x-client-id; relative ayah URLs resolve on verses.quran.com.

const VERSES_BASE = "https://verses.quran.com/";
const SCOPE = "content.audio.read";
const CACHE_SECONDS = 24 * 60 * 60; // QF terms allow server copies for at most 1 week
const LANGS = new Set(["ar", "en"]);

let token = null; // { value, expiresAt } — kept per isolate; a token lives 3600 s

export default {
  async fetch(request, env, ctx) {
    try {
      return await handle(request, env, ctx);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.code }, err.status);
      console.error("quran-api failure", err && err.stack ? err.stack : err);
      return json({ error: "upstream" }, 502);
    }
  },
};

class HttpError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

async function handle(request, env, ctx) {
  if (request.method !== "GET") throw new HttpError(405, "method");
  const url = new URL(request.url);
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] !== "v1") throw new HttpError(404, "not_found");

  if (parts[1] === "health" && parts.length === 2) {
    return json({ ok: true, configured: Boolean(env.QF_CLIENT_SECRET) });
  }

  await checkLimits(request, env);
  if (!env.QF_CLIENT_SECRET) throw new HttpError(503, "not_configured");

  const lang = LANGS.has(url.searchParams.get("lang")) ? url.searchParams.get("lang") : "ar";

  if (parts[1] === "reciters" && parts.length === 2) {
    const catalogue = await catalogues(env, ctx, url.origin, lang);
    return json(catalogue, 200, CACHE_SECONDS);
  }

  if ((parts[1] === "ayahs" || parts[1] === "surah") && parts.length === 4) {
    const id = wholeNumber(parts[2]);
    const surah = wholeNumber(parts[3]);
    if (id === null) throw new HttpError(400, "bad_reciter");
    if (surah === null || surah < 1 || surah > 114) throw new HttpError(400, "bad_surah");

    const catalogue = await catalogues(env, ctx, url.origin, "en");
    if (parts[1] === "ayahs") {
      if (!catalogue.recitations.some((r) => r.id === id)) throw new HttpError(404, "unknown_reciter");
      const body = await cached(ctx, url.origin, `ayahs/${id}/${surah}`, () => ayahFiles(env, id, surah));
      return json(body, 200, CACHE_SECONDS);
    }
    if (!catalogue.reciters.some((r) => r.id === id)) throw new HttpError(404, "unknown_reciter");
    const body = await cached(ctx, url.origin, `surah/${id}/${surah}`, () => surahFile(env, id, surah));
    return json(body, 200, CACHE_SECONDS);
  }

  throw new HttpError(404, "not_found");
}

function wholeNumber(text) {
  return /^[1-9][0-9]{0,5}$/.test(text || "") ? Number(text) : null;
}

async function checkLimits(request, env) {
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const device = (request.headers.get("x-device") || "").slice(0, 64);
  if (env.PER_IP) {
    const { success } = await env.PER_IP.limit({ key: `ip:${ip}` });
    if (!success) throw new HttpError(429, "rate_limited");
  }
  if (env.PER_DEVICE) {
    const { success } = await env.PER_DEVICE.limit({ key: `d:${device || ip}` });
    if (!success) throw new HttpError(429, "rate_limited");
  }
}

// --- QF catalogues -----------------------------------------------------------

async function catalogues(env, ctx, origin, lang) {
  return cached(ctx, origin, `catalogues/${lang}`, async () => {
    const [ayah, chapter] = await Promise.all([
      qf(env, `/resources/recitations?language=${lang}`),
      qf(env, `/resources/chapter_reciters?language=${lang}`),
    ]);
    return {
      source: "Quran data provided by Quran Foundation (quran.foundation)",
      recitations: ayah.recitations || [],
      reciters: chapter.reciters || [],
    };
  });
}

// --- audio -------------------------------------------------------------------

async function ayahFiles(env, id, surah) {
  const files = [];
  for (let page = 1; page <= 10; page++) { // 286 ayahs / 50 per page = 6 pages at most
    const data = await qf(env, `/recitations/${id}/by_chapter/${surah}?per_page=50&page=${page}`);
    for (const f of data.audio_files || []) {
      files.push({ ...f, url: absolute(f.url) });
    }
    const next = data.pagination && data.pagination.next_page;
    if (!next) break;
  }
  return { recitation: id, surah, audio_files: files };
}

async function surahFile(env, id, surah) {
  const data = await qf(env, `/chapter_recitations/${id}/${surah}?segments=true`);
  return { reciter: id, surah, ...data };
}

function absolute(path) {
  if (!path) return path;
  if (/^https?:\/\//.test(path)) return path;
  if (path.startsWith("//")) return `https:${path}`;
  return VERSES_BASE + path.replace(/^\/+/, "");
}

// --- QF calls ----------------------------------------------------------------

async function qf(env, path) {
  let res = await fetch(env.QF_API_BASE + path, { headers: await qfHeaders(env) });
  if (res.status === 401) { // token revoked or expired early: one fresh try
    token = null;
    res = await fetch(env.QF_API_BASE + path, { headers: await qfHeaders(env) });
  }
  if (res.status === 404) throw new HttpError(404, "not_found_upstream");
  if (res.status === 429) throw new HttpError(503, "upstream_busy");
  if (!res.ok) throw new Error(`QF ${res.status} for ${path}`);
  return res.json();
}

async function qfHeaders(env) {
  return {
    Accept: "application/json",
    "x-auth-token": await accessToken(env),
    "x-client-id": env.QF_CLIENT_ID,
  };
}

async function accessToken(env) {
  if (token && token.expiresAt - 60_000 > Date.now()) return token.value;
  const res = await fetch(`${env.QF_AUTH_BASE}/oauth2/token`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${btoa(`${env.QF_CLIENT_ID}:${env.QF_CLIENT_SECRET}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials", scope: SCOPE }).toString(),
  });
  if (!res.ok) throw new Error(`QF token ${res.status}`);
  const data = await res.json();
  token = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return token.value;
}

// --- one-day cache of QF answers (Cache API, this location only) --------------

async function cached(ctx, origin, key, produce) {
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = new Request(`${origin}/__cache/v1/${key}`);
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit.json();
  }
  const value = await produce();
  if (cache) {
    const stored = new Response(JSON.stringify(value), {
      headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${CACHE_SECONDS}` },
    });
    ctx.waitUntil(cache.put(cacheKey, stored));
  }
  return value;
}

function json(body, status = 200, maxAge = 0) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store",
    },
  });
}
