-- 0005_attachments.sql — pictures and a voice note with a message
-- (owner, 2026-12-09). The files are in the private R2 bucket
-- qapps-feedback-files (Pages binding FILES); this table describes them.
-- The API creates it itself on first use (lib/feedback/common.js); this file
-- is the same SQL, for reference or manual setup:
--   npx wrangler d1 execute qapps-feedback --remote --file migrations/0005_attachments.sql
CREATE TABLE IF NOT EXISTS attachments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message_id INTEGER NOT NULL,      -- messages.id
  created_at TEXT NOT NULL,         -- ISO time (UTC)
  kind TEXT NOT NULL,               -- image | audio
  mime TEXT NOT NULL,               -- from the file's own first bytes
  r2_key TEXT NOT NULL,             -- msg/<message id>/<n>.<ext>
  bytes INTEGER NOT NULL,
  seconds INTEGER                   -- voice length as the page measured it
);
CREATE INDEX IF NOT EXISTS idx_attachments_message ON attachments(message_id);
CREATE INDEX IF NOT EXISTS idx_attachments_created ON attachments(created_at);
