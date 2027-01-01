CREATE TABLE access_sessions (token_hash TEXT PRIMARY KEY, role TEXT NOT NULL CHECK(role IN ('anya','roma')), created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX access_sessions_expiry ON access_sessions(expires_at);
--> statement-breakpoint
CREATE TABLE access_attempts (bucket TEXT PRIMARY KEY, attempts INTEGER NOT NULL, window_start INTEGER NOT NULL);
