-- 0008_voice_votes.sql — the narrator-voice vote of /voices/ (owner, 2026-12-19).
-- The API (lib/feedback/voices.js) also creates it on first use.
CREATE TABLE IF NOT EXISTS voice_votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  round TEXT NOT NULL,          -- r1, r2 … (assets/audio/voices/voices.json)
  ratings TEXT NOT NULL,        -- JSON {"v01":3,"v02":1,…}: 3 مريح, 2 مقبول, 1 غير مريح
  best TEXT NOT NULL,           -- r1: the best voice id; r2+: JSON {"m":"v04","f":"v06"} (best per group)
  play_order TEXT,              -- JSON list: the shuffled order this visitor saw
  name TEXT,                    -- optional
  note TEXT,                    -- optional
  device TEXT,                  -- mobile | desktop
  seconds INTEGER,              -- time on the page before sending
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_voice_votes_round ON voice_votes(round, created_at);
