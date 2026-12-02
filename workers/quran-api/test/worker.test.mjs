// Run: node --test workers/quran-api/test/worker.test.mjs   (from the repository root)
// Exercises the Worker with a fake QF (no network, no secret).
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const calls = [];
function fakeQF(url, init = {}) {
  calls.push(url);
  const u = new URL(url);
  const ok = (body) => new Response(JSON.stringify(body), { status: 200 });
  if (u.pathname === "/oauth2/token") {
    assert.match(init.headers.Authorization, /^Basic /);
    assert.match(init.body, /grant_type=client_credentials/);
    assert.match(init.body, /scope=content.audio.read/);
    return ok({ access_token: "tok", expires_in: 3600 });
  }
  assert.equal(init.headers["x-auth-token"], "tok");
  assert.equal(init.headers["x-client-id"], "cid");
  const p = u.pathname.replace("/content/api/v4", "");
  if (p === "/resources/recitations") return ok({ recitations: [{ id: 7, reciter_name: "Alafasy" }] });
  if (p === "/resources/chapter_reciters") return ok({ reciters: [{ id: 168, name: "Minshawi kids" }] });
  if (p === "/recitations/7/by_chapter/2") {
    const page = Number(u.searchParams.get("page"));
    const files = Array.from({ length: page < 6 ? 50 : 36 }, (_, i) => ({
      verse_key: `2:${(page - 1) * 50 + i + 1}`, url: `Alafasy/mp3/002${String((page - 1) * 50 + i + 1).padStart(3, "0")}.mp3`,
    }));
    return ok({ audio_files: files, pagination: { next_page: page < 6 ? page + 1 : null } });
  }
  if (p === "/chapter_recitations/168/67") {
    assert.equal(u.searchParams.get("segments"), "true");
    return ok({ audio_file: { audio_url: "https://download.quranicaudio.com/qdc/x/67.mp3", timestamps: [] } });
  }
  return new Response("{}", { status: 404 });
}
globalThis.fetch = async (url, init) => fakeQF(String(url), init);

const env = {
  QF_CLIENT_ID: "cid", QF_CLIENT_SECRET: "secret",
  QF_AUTH_BASE: "https://oauth2.example", QF_API_BASE: "https://apis.example/content/api/v4",
};
const ctx = { waitUntil() {} };
const get = (path, e = env, headers = {}) =>
  worker.fetch(new Request(`https://api.qeuapps.com${path}`, { headers }), e, ctx);

test("health says whether the secret is set, without calling QF", async () => {
  calls.length = 0;
  assert.deepEqual(await (await get("/v1/health")).json(), { ok: true, configured: true });
  assert.deepEqual(await (await get("/v1/health", { ...env, QF_CLIENT_SECRET: "" })).json(), { ok: true, configured: false });
  assert.equal(calls.length, 0);
});

test("no secret → 503, never a QF call", async () => {
  calls.length = 0;
  const r = await get("/v1/reciters", { ...env, QF_CLIENT_SECRET: "" });
  assert.equal(r.status, 503);
  assert.equal(calls.length, 0);
});

test("reciters: both catalogues and the credit line", async () => {
  const body = await (await get("/v1/reciters?lang=ar")).json();
  assert.equal(body.recitations[0].id, 7);
  assert.equal(body.reciters[0].id, 168);
  assert.match(body.source, /Quran Foundation/);
});

test("ayahs: all pages joined, URLs made absolute", async () => {
  const r = await get("/v1/ayahs/7/2");
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.equal(body.audio_files.length, 286);
  assert.equal(body.audio_files[0].url, "https://verses.quran.com/Alafasy/mp3/002001.mp3");
  assert.equal(body.audio_files[285].verse_key, "2:286");
});

test("surah file with segments", async () => {
  const body = await (await get("/v1/surah/168/67")).json();
  assert.equal(body.audio_file.audio_url, "https://download.quranicaudio.com/qdc/x/67.mp3");
});

test("bad input is refused before QF is asked", async () => {
  for (const [path, status] of [
    ["/v1/ayahs/7/0", 400], ["/v1/ayahs/7/115", 400], ["/v1/ayahs/abc/1", 400],
    ["/v1/ayahs/999/1", 404], ["/v1/surah/7/1", 404], ["/v2/reciters", 404], ["/v1/other", 404],
  ]) {
    calls.length = 0;
    const r = await get(path);
    assert.equal(r.status, status, path);
    assert.ok(!calls.some((c) => /by_chapter|chapter_recitations/.test(c)), `${path} reached QF audio`);
  }
  const post = await worker.fetch(new Request("https://api.qeuapps.com/v1/reciters", { method: "POST" }), env, ctx);
  assert.equal(post.status, 405);
});

test("rate limits answer 429", async () => {
  const deny = { limit: async () => ({ success: false }) };
  const allow = { limit: async () => ({ success: true }) };
  assert.equal((await get("/v1/reciters", { ...env, PER_IP: allow, PER_DEVICE: deny }, { "x-device": "p1" })).status, 429);
  assert.equal((await get("/v1/reciters", { ...env, PER_IP: deny, PER_DEVICE: allow })).status, 429);
  assert.equal((await get("/v1/reciters", { ...env, PER_IP: allow, PER_DEVICE: allow })).status, 200);
});
