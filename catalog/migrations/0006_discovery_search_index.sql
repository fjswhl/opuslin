CREATE TABLE catalog_score_facets (
  dimension TEXT NOT NULL,
  value TEXT NOT NULL,
  number INTEGER NOT NULL REFERENCES catalog_scores(number),
  PRIMARY KEY (dimension, value, number)
) WITHOUT ROWID;

CREATE INDEX catalog_score_facets_number ON catalog_score_facets(number);

CREATE TABLE catalog_score_search (
  number INTEGER PRIMARY KEY REFERENCES catalog_scores(number),
  id TEXT NOT NULL UNIQUE,
  search_text TEXT NOT NULL
);

CREATE VIRTUAL TABLE catalog_score_search_fts USING fts5(
  search_text,
  content='catalog_score_search',
  content_rowid='number',
  tokenize='trigram'
);

CREATE TRIGGER catalog_score_search_ai AFTER INSERT ON catalog_score_search BEGIN
  INSERT INTO catalog_score_search_fts(rowid, search_text) VALUES (NEW.number, NEW.search_text);
END;

CREATE TRIGGER catalog_score_search_ad AFTER DELETE ON catalog_score_search BEGIN
  INSERT INTO catalog_score_search_fts(catalog_score_search_fts, rowid, search_text)
  VALUES ('delete', OLD.number, OLD.search_text);
END;

CREATE TRIGGER catalog_score_search_au AFTER UPDATE OF search_text ON catalog_score_search BEGIN
  INSERT INTO catalog_score_search_fts(catalog_score_search_fts, rowid, search_text)
  VALUES ('delete', OLD.number, OLD.search_text);
  INSERT INTO catalog_score_search_fts(rowid, search_text) VALUES (NEW.number, NEW.search_text);
END;

CREATE TRIGGER catalog_score_index_delete BEFORE DELETE ON catalog_scores BEGIN
  DELETE FROM catalog_score_facets WHERE number = OLD.number;
  DELETE FROM catalog_score_search WHERE number = OLD.number;
END;
