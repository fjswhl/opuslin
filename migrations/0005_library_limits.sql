-- Existing objects are measured via R2 HEAD on their owner's next visit.
ALTER TABLE saved_scores ADD COLUMN stored_bytes INTEGER;
ALTER TABLE saved_scores ADD COLUMN notation_bytes INTEGER NOT NULL DEFAULT 0;
CREATE INDEX library_cleanup ON saved_scores(ready,created_at) WHERE ready<>1;

CREATE TABLE library_saves (
  owner TEXT NOT NULL,
  day INTEGER NOT NULL,
  saves INTEGER NOT NULL,
  PRIMARY KEY (owner,day)
);
-- Record new reservations atomically with the row insert. Deleting an item
-- frees space but does not reset the daily allowance.
CREATE TRIGGER library_count AFTER INSERT ON saved_scores BEGIN
  INSERT INTO library_saves(owner,day,saves) VALUES(NEW.user_id,NEW.created_at/86400000,1)
    ON CONFLICT(owner,day) DO UPDATE SET saves=saves+1;
END;

-- A signed-in request is reversible until a maintainer starts processing it.
CREATE TABLE account_closures (
  owner TEXT PRIMARY KEY,
  requested_at INTEGER NOT NULL,
  processing INTEGER NOT NULL DEFAULT 0
);
