"""Build a local, queryable SQLite catalog from the snapshot, without network access."""
import csv
import json
import sqlite3

from fetch import categories, DIRECTORY
from metadata import url
from snapshot import read_table

DEST = DIRECTORY / "exports"
DB = DEST / "pianora.sqlite"
INTEGER = {"page_id", "revision_id", "position", "level", "group_no", "item_no", "open_label"}


def local_table(name):
    with (DIRECTORY / (name + ".csv")).open(encoding="utf-8-sig") as fp:
        yield from csv.DictReader(fp)


def mapping(name):
    return dict(row.split("\t") for row in (DIRECTORY / (name + ".tsv")).read_text().splitlines()[1:])


def database(path=DB):
    path.parent.mkdir(exist_ok=True, parents=True)
    temp = path.with_suffix(".tmp")
    temp.unlink(missing_ok=True)
    conn = sqlite3.connect(temp)
    with conn:
        for table in ("works", "sections", "files", "pianora", "coverage"):
            records = read_table(table) if table in ("works", "sections", "files") else local_table(table)
            fields = list(next(records))
            columns = [f'"{field}" ' + ("INTEGER" if field in INTEGER else "TEXT") for field in fields]
            conn.execute(f'CREATE TABLE {table} ({", ".join(columns)})')
            records = read_table(table) if table in ("works", "sections", "files") else local_table(table)
            conn.executemany(f'INSERT INTO {table} VALUES ({",".join("?" for _ in fields)})',
                             (tuple(r[k] or None if k in INTEGER else r[k] for k in fields) for r in records))
        conn.executescript("""
            CREATE UNIQUE INDEX by_work ON works(page_id);
            CREATE INDEX by_author ON works(composer, catalogue);
            CREATE UNIQUE INDEX by_section ON sections(page_id, position);
            CREATE UNIQUE INDEX by_file ON files(page_id, group_no, item_no);
            CREATE UNIQUE INDEX by_score ON pianora(score_id);
            CREATE INDEX by_link ON pianora(page_id);
            CREATE TABLE categories(name TEXT PRIMARY KEY, family TEXT, pages INTEGER, counter INTEGER);
            CREATE TABLE membership(page_id INTEGER, name TEXT, PRIMARY KEY(page_id, name));
            CREATE TABLE details(page_id INTEGER PRIMARY KEY, zh TEXT, url TEXT, solo INTEGER);
            CREATE TABLE review(page_id INTEGER PRIMARY KEY, note TEXT);
            CREATE TABLE source(json TEXT);
        """)
        stats = json.loads((DIRECTORY / "sources.json").read_text())
        conn.execute("INSERT INTO source VALUES (?)", (json.dumps(stats, ensure_ascii=False),))
        conn.executemany("INSERT INTO categories VALUES (?,?,?,?)",
                         ((name, family, stats["categories"][name],
                           stats["retrieved_vs_counter"].get(name, [0, stats["categories"][name]])[1])
                          for name, family in categories().items()))
        zh = mapping("composer-zh")
        conn.executemany("INSERT INTO review VALUES (?,?)", mapping("review").items())
        for pid, title, composer, names in conn.execute("SELECT page_id,title,composer,categories FROM works"):
            groups = names.split(" | ")
            conn.executemany("INSERT INTO membership VALUES (?,?)", ((pid, c) for c in groups))
            conn.execute("INSERT INTO details VALUES (?,?,?,?)",
                         (pid, zh.get(composer, ""), url(f"{title} ({composer})"), int("For piano" in groups)))
        conn.executescript("""
            CREATE INDEX by_category ON membership(name);
            CREATE TABLE totals AS
            SELECT page_id, count(*) AS file_count,
                sum(role='原谱区' AND lower(filename) LIKE '%.pdf' AND open_label=1) AS pdf_labels,
                max(role='原谱区' AND format_hint LIKE '%MusicXML%') AS has_xml,
                max(role='原谱区' AND format_hint LIKE '%LilyPond%') AS has_ly,
                max(role='原谱区' AND open_label=1 AND
                    (format_hint LIKE '%MusicXML%' OR format_hint LIKE '%LilyPond%')) AS open_format
            FROM files GROUP BY page_id;
            CREATE UNIQUE INDEX by_total ON totals(page_id);
            CREATE VIEW catalog AS
            SELECT w.*, d.zh,d.url,d.solo, coalesce(f.file_count,0) AS file_count,
                coalesce(f.pdf_labels,0) AS pdf_labels, coalesce(f.has_xml,0) AS has_xml,
                coalesce(f.has_ly,0) AS has_ly, coalesce(f.open_format,0) AS open_format,
                (SELECT count(*) FROM sections s WHERE s.page_id=w.page_id) AS section_count,
                (SELECT count(*) FROM pianora p WHERE p.page_id=w.page_id) AS local_count
            FROM works w JOIN details d USING(page_id) LEFT JOIN totals f USING(page_id);
            CREATE VIEW candidates AS
            SELECT w.composer,w.zh,w.title,w.catalogue,w.local_count,w.url,f.* FROM catalog w
            JOIN files f USING(page_id) WHERE w.solo=1 AND f.role='原谱区'
            AND (f.format_hint LIKE '%MusicXML%' OR f.format_hint LIKE '%LilyPond%') AND f.open_label=1;
            CREATE VIRTUAL TABLE search USING fts5(composer,zh,title,aliases,catalogue,tokenize='unicode61 remove_diacritics 2');
            INSERT INTO search(rowid,composer,zh,title,aliases,catalogue)
            SELECT page_id,composer,zh,title,aliases,catalogue FROM catalog;
            ANALYZE;
        """)
    leads = conn.execute("""SELECT page_id, zh, composer, title, catalogue, local_count, format_hint,
                            license, heading, description, filename, group_no, item_no, url
                            FROM candidates ORDER BY local_count>0,composer,title,group_no,item_no""")
    with (DIRECTORY / "candidates.csv").open("w", encoding="utf-8-sig", newline="") as fp:
        out = csv.writer(fp, lineterminator="\n")
        out.writerow([col[0] for col in leads.description])
        for row in leads:
            out.writerow(["'" + s if isinstance(s, str) and s.startswith(("=", "+", "@", "-")) else s
                          for s in row])
    conn.close()
    temp.replace(path)
    print(path)


if __name__ == "__main__":
    database()
