CREATE TABLE IF NOT EXISTS assistant_budget_authority (
 id TEXT PRIMARY KEY NOT NULL,
 activated_at TEXT NOT NULL,
 import_day TEXT NOT NULL,
 import_attempts INTEGER NOT NULL CHECK(import_attempts>=0),
 import_blocked INTEGER NOT NULL CHECK(import_blocked IN (0,1))
);
