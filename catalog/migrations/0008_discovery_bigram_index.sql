CREATE TABLE catalog_score_search_bigrams (
  bigram TEXT NOT NULL,
  number INTEGER NOT NULL REFERENCES catalog_scores(number),
  PRIMARY KEY (bigram, number)
) WITHOUT ROWID;

CREATE INDEX catalog_score_search_bigrams_number ON catalog_score_search_bigrams(number);

CREATE TRIGGER catalog_score_bigrams_delete BEFORE DELETE ON catalog_scores BEGIN
  DELETE FROM catalog_score_search_bigrams WHERE number = OLD.number;
END;
