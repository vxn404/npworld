-- Additional content collections used by the restored couple-space UI.
CREATE TABLE IF NOT EXISTS hidden_messages (
 id TEXT PRIMARY KEY,
 title TEXT NOT NULL,
 body TEXT NOT NULL,
 published INTEGER NOT NULL DEFAULT 1,
 created_by TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS scratch_cards (
 id TEXT PRIMARY KEY,
 title TEXT NOT NULL,
 body TEXT NOT NULL,
 published INTEGER NOT NULL DEFAULT 1,
 created_by TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS bucket_items (
 id TEXT PRIMARY KEY,
 title TEXT NOT NULL,
 category TEXT NOT NULL DEFAULT 'Little dreams',
 completed INTEGER NOT NULL DEFAULT 0,
 sort_order INTEGER NOT NULL DEFAULT 0,
 created_by TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS timeline (
 id TEXT PRIMARY KEY,
 title TEXT NOT NULL,
 event_date TEXT NOT NULL,
 description TEXT DEFAULT '',
 created_by TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_hidden_messages_created ON hidden_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scratch_cards_created ON scratch_cards(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bucket_items_sort ON bucket_items(sort_order, created_at);
CREATE INDEX IF NOT EXISTS idx_timeline_date ON timeline(event_date);
