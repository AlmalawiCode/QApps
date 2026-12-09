-- 0006_known_issues.sql — «الإبلاغ عن مشكلة» (owner, 2026-12-09).
-- Reports get a category and the phone model; the owner lists known
-- problems per category (shown on /apps/<app>/report/). The API creates all
-- of this itself on first use (lib/feedback/common.js); same SQL here.
ALTER TABLE messages ADD COLUMN category TEXT;
ALTER TABLE messages ADD COLUMN device TEXT;
CREATE TABLE IF NOT EXISTS known_issues (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  app TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,              -- one line for the public
  status TEXT NOT NULL DEFAULT 'working',  -- working | fixed
  fixed_in TEXT,                    -- e.g. 1.0.2
  workaround TEXT,                  -- what to do until it is fixed
  found INTEGER NOT NULL DEFAULT 0, -- «نعم، هذه مشكلتي» taps
  hidden INTEGER NOT NULL DEFAULT 0,
  message_id INTEGER,               -- the report it was made from, if any
  created_at TEXT NOT NULL,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_known_issues_app ON known_issues(app, hidden);
