-- 0007_tester_requests.sql — «اطلب الانضمام إلى التجربة» (owner, 2026-12-09).
-- The API creates it itself (lib/feedback/common.js); same SQL here.
CREATE TABLE IF NOT EXISTS tester_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  app TEXT NOT NULL,                 -- mishkat
  platform TEXT NOT NULL,            -- android | ios
  email TEXT NOT NULL,               -- lower-case; Google account / Apple ID
  name TEXT,
  status TEXT NOT NULL DEFAULT 'new',-- new | accepted | notified | rejected
  created_at TEXT NOT NULL,
  updated_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_tester_unique ON tester_requests(app, platform, email);
