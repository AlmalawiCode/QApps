-- 0008_reply_queue.sql — «الردود» (/admin/replies/, owner 2026-12-19).
-- The API creates this itself on first use (lib/feedback/common.js); this file
-- is the same SQL, for reference or to set the table up by hand:
--   npx wrangler d1 execute qapps-feedback --remote --file migrations/0008_reply_queue.sql

CREATE TABLE IF NOT EXISTS reply_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source TEXT NOT NULL,              -- note (table messages) | email (the mailbox)
  ref TEXT NOT NULL,                 -- messages.id, or the email's Message-ID
  app TEXT,
  received_at TEXT,                  -- ISO time (UTC)
  from_name TEXT,
  contact TEXT,                      -- email or number, as the person wrote it
  subject TEXT,
  body TEXT NOT NULL,                -- what the person wrote
  rule TEXT,                         -- alone | ask (REPLY_RULES.md, lists A and B)
  why TEXT,                          -- why this reply, or what the owner must decide
  reply_subject TEXT,
  reply TEXT,                        -- the proposed reply (the owner may edit it)
  accepted INTEGER NOT NULL DEFAULT 0,
  edited INTEGER NOT NULL DEFAULT 0, -- 1 = the owner changed the proposed text
  comment TEXT,                      -- the owner's remark
  state TEXT NOT NULL DEFAULT 'proposed', -- proposed | approved | changes | sent | closed
  created_at TEXT NOT NULL,
  saved_at TEXT,
  sent_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reply_ref ON reply_queue(source, ref);
CREATE INDEX IF NOT EXISTS idx_reply_state ON reply_queue(state);
