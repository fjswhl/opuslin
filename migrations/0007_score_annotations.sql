-- Private per-score personal annotations (fingerings, bar highlights, short text notes)
-- keyed by stable score identity (catalog:<id> or file:<sha256>), strictly isolated per user.
CREATE TABLE score_annotations (
  user_id TEXT NOT NULL,
  score_key TEXT NOT NULL,
  payload TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, score_key)
);

CREATE INDEX score_annotations_user ON score_annotations(user_id, updated_at DESC);
