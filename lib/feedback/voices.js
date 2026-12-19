// lib/feedback/voices.js — the table of the narrator-voice vote (/voices/, owner 2026-12-19).
// Same SQL as /migrations/0008_voice_votes.sql; created on first use.

const VOICE_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS voice_votes (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     round TEXT NOT NULL,
     ratings TEXT NOT NULL,
     best TEXT NOT NULL,
     play_order TEXT,
     name TEXT,
     note TEXT,
     device TEXT,
     seconds INTEGER,
     created_at TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS idx_voice_votes_round ON voice_votes(round, created_at)`,
  `CREATE TABLE IF NOT EXISTS rate_hits (ip_hash TEXT NOT NULL, ts INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_rate_hits ON rate_hits(ip_hash, ts)`,
];

let ready = null;
export function ensureVoiceSchema(db) {
  if (!ready) {
    ready = db.batch(VOICE_SCHEMA.map((s) => db.prepare(s))).catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}
