-- Server-delivered curated playlists schema (admin-ready).
CREATE TABLE catalog_playlists (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  featured INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  accent TEXT NOT NULL DEFAULT '#ab3018',
  title TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  i18n TEXT NOT NULL DEFAULT '{}',
  covers TEXT NOT NULL DEFAULT '[]',
  estimated_minutes INTEGER NOT NULL DEFAULT 0,
  track_count INTEGER NOT NULL DEFAULT 0,
  composer_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
) WITHOUT ROWID;

CREATE INDEX catalog_playlists_public_order
  ON catalog_playlists(published, sort_order, id);
CREATE INDEX catalog_playlists_featured_order
  ON catalog_playlists(published, featured, sort_order, id);
CREATE INDEX catalog_playlists_category_order
  ON catalog_playlists(published, category, sort_order, id);

CREATE TABLE catalog_playlist_tracks (
  playlist_id TEXT NOT NULL REFERENCES catalog_playlists(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  score_id TEXT NOT NULL,
  composer TEXT NOT NULL,
  title_zh TEXT NOT NULL,
  title_en TEXT NOT NULL,
  subtitle_zh TEXT NOT NULL DEFAULT '',
  subtitle_en TEXT NOT NULL DEFAULT '',
  album_id TEXT NOT NULL DEFAULT '',
  album_position INTEGER,
  seconds INTEGER,
  PRIMARY KEY (playlist_id, position),
  UNIQUE (playlist_id, score_id)
) WITHOUT ROWID;

CREATE INDEX catalog_playlist_tracks_score
  ON catalog_playlist_tracks(score_id);

CREATE TRIGGER catalog_playlist_track_insert AFTER INSERT ON catalog_playlist_tracks BEGIN
  UPDATE catalog_playlists
  SET track_count = (SELECT COUNT(*) FROM catalog_playlist_tracks WHERE playlist_id = NEW.playlist_id),
      composer_count = (SELECT COUNT(DISTINCT composer) FROM catalog_playlist_tracks WHERE playlist_id = NEW.playlist_id),
      updated_at = unixepoch()
  WHERE id = NEW.playlist_id;
END;

CREATE TRIGGER catalog_playlist_track_delete AFTER DELETE ON catalog_playlist_tracks BEGIN
  UPDATE catalog_playlists
  SET track_count = (SELECT COUNT(*) FROM catalog_playlist_tracks WHERE playlist_id = OLD.playlist_id),
      composer_count = (SELECT COUNT(DISTINCT composer) FROM catalog_playlist_tracks WHERE playlist_id = OLD.playlist_id),
      updated_at = unixepoch()
  WHERE id = OLD.playlist_id;
END;

CREATE TRIGGER catalog_playlist_track_update AFTER UPDATE ON catalog_playlist_tracks BEGIN
  UPDATE catalog_playlists
  SET track_count = (SELECT COUNT(*) FROM catalog_playlist_tracks WHERE playlist_id = NEW.playlist_id),
      composer_count = (SELECT COUNT(DISTINCT composer) FROM catalog_playlist_tracks WHERE playlist_id = NEW.playlist_id),
      updated_at = unixepoch()
  WHERE id = NEW.playlist_id;
END;
