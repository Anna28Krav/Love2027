CREATE TABLE members (user_id TEXT PRIMARY KEY, role TEXT NOT NULL, created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE invites (id TEXT PRIMARY KEY, token_hash TEXT NOT NULL, created_by TEXT NOT NULL, expires_at TEXT NOT NULL, used_by TEXT);
--> statement-breakpoint
CREATE TABLE entries (id TEXT PRIMARY KEY, kind TEXT NOT NULL, author TEXT NOT NULL, visibility TEXT NOT NULL DEFAULT 'shared', data TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX entries_kind ON entries(kind);
--> statement-breakpoint
CREATE TABLE mail_outbox (id TEXT PRIMARY KEY, entry_id TEXT NOT NULL, state TEXT NOT NULL, created_at TEXT NOT NULL);
--> statement-breakpoint
CREATE UNIQUE INDEX members_role ON members(role);
