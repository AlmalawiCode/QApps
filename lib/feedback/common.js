// lib/feedback/common.js — shared rules for the website's "Contact & suggest"
// channel (proposal: /proposals/qapps_feedback_proposal_ar.html, approved
// 2026-11-01). Used by the Pages Functions in /functions/api/.
//
// Why here and not in /functions: every file under /functions becomes a
// route; shared code lives outside and is bundled in by the build.
// No secrets in this file (it is public like the rest of the repo); secrets
// come from the Pages environment (see README → "Contact & suggest").

export const APPS = ["docmatic", "vault", "countdown-keeper", "mishkat", "onetalk", "new-app", "general"];
export const TYPES = ["message", "improve", "feature", "problem"];
export const STATUSES = ["new", "review", "done", "archived"];
export const LANGS = ["ar", "en"];

// Where a message came from (2026-11): the apps open /suggest/ with
//   ?app=…&lang=<app language>&src=app&platform=ios|android&v=<version>
// so messages sent from inside an app are marked and get priority.
// (A link can be copied, so "app" is a strong hint, not a proof.)
export const SOURCES = ["app", "web"];
export const PLATFORMS = ["ios", "android"];

export const LIMITS = {
  minText: 10,
  maxText: 2000,
  maxName: 80,
  maxContact: 120,
  perHour: 5,      // messages from one visitor in an hour
  perDay: 10,      // … and in a day
  dailyCap: 300,   // messages for the whole site in a day (env DAILY_CAP overrides)
  minMillis: 2000, // faster than this after opening the page = a robot
  maxLinks: 2,     // more links than this marks the message "suspicious"
};

// Pictures and a voice note with a message (owner, 2026-12-09, all «A»):
// kept in the private R2 bucket bound as FILES, described in `attachments`.
// The page shrinks pictures before sending; these are the server's limits.
export const FILE_LIMITS = {
  maxImages: 3,
  maxImageBytes: 2 * 1024 * 1024,
  maxAudioBytes: 5 * 1024 * 1024,   // 10 minutes of speech ≈ 2.5 MB
  maxAudioSeconds: 600,
  dailyBytes: 500 * 1024 * 1024,    // all files of the whole site in a day
  maxRequestBytes: 12 * 1024 * 1024,
};

// What a file really is, from its first bytes (never its name or the
// browser's word for it). Returns {kind, mime, ext} or null.
export function sniff(bytes) {
  const b = bytes, at = (i, ...v) => v.every((x, k) => b[i + k] === x);
  if (b.length < 12) return null;
  if (at(0, 0xff, 0xd8, 0xff)) return { kind: "image", mime: "image/jpeg", ext: "jpg" };
  if (at(0, 0x89, 0x50, 0x4e, 0x47)) return { kind: "image", mime: "image/png", ext: "png" };
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return { kind: "image", mime: "image/webp", ext: "webp" };
  if (at(0, 0x1a, 0x45, 0xdf, 0xa3)) return { kind: "audio", mime: "audio/webm", ext: "webm" };
  if (at(0, 0x4f, 0x67, 0x67, 0x53)) return { kind: "audio", mime: "audio/ogg", ext: "ogg" };
  if (at(4, 0x66, 0x74, 0x79, 0x70)) return { kind: "audio", mime: "audio/mp4", ext: "m4a" };
  return null;
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });
}

export async function sha256hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// The tables are created on first use, so setting up the site needs only a
// D1 database bound as DB — no migration step. Same SQL as
// /migrations/0001_feedback.sql (kept for reference and manual setup).
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS messages (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     created_at TEXT NOT NULL,
     app TEXT NOT NULL,
     type TEXT NOT NULL,
     body TEXT NOT NULL,
     name TEXT,
     contact TEXT,
     lang TEXT,
     status TEXT NOT NULL DEFAULT 'new',
     note TEXT,
     flagged INTEGER NOT NULL DEFAULT 0,
     updated_at TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_messages_status ON messages(status)`,
  `CREATE TABLE IF NOT EXISTS rate_hits (ip_hash TEXT NOT NULL, ts INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_rate_hits ON rate_hits(ip_hash, ts)`,
  // Same SQL as /migrations/0005_attachments.sql.
  `CREATE TABLE IF NOT EXISTS attachments (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     message_id INTEGER NOT NULL,
     created_at TEXT NOT NULL,
     kind TEXT NOT NULL,
     mime TEXT NOT NULL,
     r2_key TEXT NOT NULL,
     bytes INTEGER NOT NULL,
     seconds INTEGER
   )`,
  `CREATE INDEX IF NOT EXISTS idx_attachments_message ON attachments(message_id)`,
  `CREATE INDEX IF NOT EXISTS idx_attachments_created ON attachments(created_at)`,
  // «الإبلاغ عن مشكلة» (owner, 2026-12-09): known problems the owner shows
  // under each category, so a tester can find his problem before reporting.
  // Same SQL as /migrations/0006_known_issues.sql.
  `CREATE TABLE IF NOT EXISTS known_issues (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     app TEXT NOT NULL,
     category TEXT NOT NULL,
     title TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'working',
     fixed_in TEXT,
     workaround TEXT,
     found INTEGER NOT NULL DEFAULT 0,
     hidden INTEGER NOT NULL DEFAULT 0,
     message_id INTEGER,
     created_at TEXT NOT NULL,
     updated_at TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS idx_known_issues_app ON known_issues(app, hidden)`,
  // Requests to join an app's test (owner, 2026-12-09): the tester sends the
  // email of his Google / Apple account; the owner accepts, adds it in Play
  // Console (or TestFlight) and sends the message himself. Same SQL as
  // /migrations/0007_tester_requests.sql.
  `CREATE TABLE IF NOT EXISTS tester_requests (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     app TEXT NOT NULL,
     platform TEXT NOT NULL,
     email TEXT NOT NULL,
     name TEXT,
     status TEXT NOT NULL DEFAULT 'new',
     created_at TEXT NOT NULL,
     updated_at TEXT
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_tester_unique ON tester_requests(app, platform, email)`,
  // «الردود» (owner, 2026-12-19): every message that may need an answer — a
  // note from /suggest/ or an app, or an email sent straight to the mailbox —
  // with the reply proposed for it. The owner ticks «موافق» and saves at
  // /admin/replies/; only a saved, accepted reply may be sent. Rows are put in
  // from the owner's laptop (the site itself cannot read a mailbox); the site
  // only shows them and stores his decision. Same SQL as
  // /migrations/0008_reply_queue.sql.
  `CREATE TABLE IF NOT EXISTS reply_queue (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     source TEXT NOT NULL,
     ref TEXT NOT NULL,
     app TEXT,
     received_at TEXT,
     from_name TEXT,
     contact TEXT,
     subject TEXT,
     body TEXT NOT NULL,
     rule TEXT,
     why TEXT,
     reply_subject TEXT,
     reply TEXT,
     accepted INTEGER NOT NULL DEFAULT 0,
     edited INTEGER NOT NULL DEFAULT 0,
     comment TEXT,
     state TEXT NOT NULL DEFAULT 'proposed',
     created_at TEXT NOT NULL,
     saved_at TEXT,
     sent_at TEXT
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_reply_ref ON reply_queue(source, ref)`,
  `CREATE INDEX IF NOT EXISTS idx_reply_state ON reply_queue(state)`,
];

// proposed = waiting for the owner; approved = he accepted and saved (may be
// sent); changes = he saved a remark without accepting; sent; closed = no
// answer will be sent.
export const REPLY_STATES = ["proposed", "approved", "changes", "sent", "closed"];
export const REPLY_LIMITS = { reply: 6000, subject: 200, comment: 1500 };

export const TESTER_PLATFORMS = ["android", "ios"];
export const TESTER_STATUSES = ["new", "accepted", "notified", "rejected"];
export const TESTER_LIMITS = { perDay: 3, dailyCap: 100 };
export const EMAIL_RE = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]+\.[A-Za-z]{2,24}$/;

// A report's category («الأذان», «المصحف» …): a short slug from the page
// (content/report/<app>.json lists them; the server only checks the shape).
export const CATEGORY_RE = /^[a-z0-9-]{2,30}$/;
export const ISSUE_STATUSES = ["working", "fixed"];

// Columns added after the first release — ADDITIVE ONLY (nullable, no
// data touched). Same SQL as /migrations/0002_message_source.sql.
const ADDED_COLUMNS = [
  ["source", "TEXT"],      // app | web
  ["platform", "TEXT"],    // ios | android (app messages only)
  ["app_version", "TEXT"], // e.g. 1.0.4+15
  ["user_lang", "TEXT"],   // the visitor's real language (the app's), e.g. ja
  ["category", "TEXT"],    // problem reports: the part of the app (2026-12-09)
  ["device", "TEXT"],      // problem reports: phone model / system, if known
];

async function upgrade(db) {
  await db.batch(SCHEMA.map((s) => db.prepare(s)));
  const cols = await db.prepare("PRAGMA table_info(messages)").all();
  const have = new Set((cols.results || []).map((c) => c.name));
  const add = ADDED_COLUMNS.filter(([n]) => !have.has(n));
  if (add.length) {
    await db.batch(add.map(([n, t]) => db.prepare(`ALTER TABLE messages ADD COLUMN ${n} ${t}`)));
  }
  await db.prepare("CREATE INDEX IF NOT EXISTS idx_messages_source ON messages(source)").run();
}

let schemaReady = null;
export function ensureSchema(db) {
  if (!schemaReady) {
    schemaReady = upgrade(db).catch((e) => {
      schemaReady = null; // try again on the next request
      throw e;
    });
  }
  return schemaReady;
}

export function nowIso() {
  return new Date().toISOString();
}

// The body of a public request, read with a hard limit. A sender can leave out Content-Length
// (chunked upload) and so skip a header check; here the bytes are counted as they arrive and
// reading stops past `max`. Returns null when the body is too large.
export async function readLimited(request, max) {
  const declared = request.headers.get("content-length");
  if (declared !== null && !(Number(declared) <= max)) return null;
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const parts = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > max) { try { await reader.cancel(); } catch {} return null; }
    parts.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
export function parseJsonBytes(bytes) {
  return JSON.parse(new TextDecoder().decode(bytes));
}
