CREATE TABLE pipeline_tasks(id TEXT PRIMARY KEY, run_id TEXT NOT NULL, state TEXT NOT NULL, lease INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, error TEXT);
CREATE INDEX pipeline_tasks_run ON pipeline_tasks(run_id);
CREATE TABLE pipeline_artifacts(run_id TEXT NOT NULL, key TEXT NOT NULL, body TEXT NOT NULL, PRIMARY KEY(run_id,key));
CREATE TABLE pipeline_daily(day TEXT PRIMARY KEY, messages INTEGER NOT NULL DEFAULT 0);
CREATE TABLE backtest_cache(hash TEXT PRIMARY KEY, body TEXT NOT NULL, created_at TEXT NOT NULL);
