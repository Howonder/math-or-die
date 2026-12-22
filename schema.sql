CREATE TABLE IF NOT EXISTS questions(id TEXT PRIMARY KEY,status TEXT NOT NULL,payload TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS question_status ON questions(status);
CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,name TEXT NOT NULL,mode TEXT NOT NULL,start INTEGER NOT NULL,expected TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS run_age ON runs(start);
CREATE TABLE IF NOT EXISTS best(mode TEXT NOT NULL,name TEXT NOT NULL,ms INTEGER NOT NULL,PRIMARY KEY(mode,name));
CREATE INDEX IF NOT EXISTS fast ON best(mode,ms,name);

-- Immutable revisions, including the state before the first edit.
CREATE TABLE IF NOT EXISTS bank_versions(
 rev INTEGER PRIMARY KEY, created INTEGER NOT NULL, action TEXT NOT NULL,
 data TEXT NOT NULL, approved_id TEXT, approved_payload TEXT
);
CREATE TRIGGER IF NOT EXISTS bank_accept AFTER INSERT ON bank_versions
 WHEN NEW.approved_id IS NOT NULL
 BEGIN
 UPDATE questions SET status='approved', payload=NEW.approved_payload
 WHERE id=NEW.approved_id AND status='pending';
 END;

CREATE TABLE IF NOT EXISTS game_settings(
 rev INTEGER PRIMARY KEY, created INTEGER NOT NULL, timing TEXT NOT NULL, payload TEXT NOT NULL
);
