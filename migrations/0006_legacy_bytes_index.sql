-- Partial index for measureLegacy() to avoid full per-user scans on saved_scores.
CREATE INDEX library_legacy_bytes ON saved_scores(user_id) WHERE stored_bytes IS NULL;
