# /// script
# requires-python = ">=3.10"
# dependencies = ["openpyxl==3.1.5"]
# ///
"""Read back the delivered Excel, SQLite and CSV files together, producing an audit report."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import re
import sqlite3
from zipfile import ZipFile

from openpyxl import load_workbook

from database import DB, DEST, local_table
from fetch import DIRECTORY
from match import load_scores, links
from coverage import coverage


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def verify(public):
    source = json.loads((DIRECTORY / "sources.json").read_text())
    db = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)

    def scalar(sql):
        return db.execute(sql).fetchone()[0]

    def check(ok, label):
        if not ok:
            raise ValueError(label)

    check(scalar("PRAGMA integrity_check") == "ok", "Database integrity")
    for table, expected in source["sha256"].items():
        check(digest(DIRECTORY / (table + ".csv.gz")) == expected, table + " checksum")
        check(scalar(f"SELECT count(*) FROM {table}") == source["totals"][table], table + " count")
    for table in ("sections", "files", "coverage", "membership", "pianora"):
        check(scalar(f"SELECT count(*) FROM {table} x LEFT JOIN works w USING(page_id) "
                     "WHERE x.page_id IS NOT NULL AND w.page_id IS NULL") == 0, table + " parent")
    check(dict(db.execute("""SELECT c.name,count(m.page_id) FROM categories c LEFT JOIN membership m
           USING(name) GROUP BY c.name""")) == source["categories"], "Category cardinalities")
    check(list(links()) == list(local_table("pianora")), "Current public manifests")
    check(list(coverage()) == list(local_table("coverage")), "Movement alignment")
    check(len(list(local_table("candidates"))) == scalar("SELECT count(*) FROM candidates"), "Candidate export")
    scores = load_scores()
    check({s["id"] for s in scores} == {r[0] for r in db.execute("SELECT score_id FROM pianora")}, "Score IDs")
    check(scalar("""SELECT count(*) FROM candidates WHERE page_id=2394 OR page_id=1480""") == 0,
          "Other instrumentation or restricted license leaked into the priority list")
    check(scalar("SELECT count(*) FROM candidates WHERE page_id=2312 AND format_hint='LilyPond'") > 0,
          "Chopin source")
    check(scalar("SELECT count(*) FROM coverage WHERE page_id=786915 AND position=1 AND score_ids=''") == 1,
          "BWV 893 prelude")
    check(scalar("SELECT count(*) FROM coverage WHERE page_id=1458 AND score_ids!=''") == 3,
          "Moonlight movements")
    for query, pid in [("肖邦 AND nocturnes AND 9", 2312), ("bach AND BWV AND 893", 786915),
                       ("debussy AND preludes AND 125", 2394), ("Beethoven AND moonlight", 1458)]:
        check(pid in {r[0] for r in db.execute("SELECT rowid FROM search WHERE search MATCH ?", (query,))}, query)

    book = DEST / "Opuslin.xlsx"
    sheet_sql = {
        "重点分曲": "coverage", "优先核谱": "candidates", "钢琴独奏": "details WHERE solo=1",
        "扩展目录": "details WHERE solo=0", "数字附件": "files WHERE format_hint LIKE '%MusicXML%' OR format_hint LIKE '%LilyPond%'",
        "曲库对照": "pianora", "分曲索引": "sections", "分类核验": "categories",
    }
    wb = load_workbook(book, read_only=True, data_only=False)
    check(wb.sheetnames == ["总览", *sheet_sql], "Sheet order")
    rows = {}
    with ZipFile(book) as archive:
        check(archive.testzip() is None, "Office ZIP integrity")
        for i, (name, table) in enumerate(sheet_sql.items(), 2):
            ws = wb[name]
            count = scalar("SELECT count(*) FROM " + table)
            check(ws.max_row == count + 3, name + " row count")
            check(len(next(ws.iter_rows(min_row=3, values_only=True))) == ws.max_column, name + " header")
            xml = archive.read(f"xl/worksheets/sheet{i}.xml")
            check(b"<autoFilter " in xml and b'state="frozen"' in xml and b"<f>" not in xml, name + " controls")
            rows[name] = count
            if name in ("钢琴独奏", "扩展目录"):
                refs = archive.read(f"xl/worksheets/_rels/sheet{i}.xml.rels")
                check(refs.count(b'Target="https://imslp.org/wiki/') == count, name + " links")
                page_ids = set(map(int, re.findall(rb'<c r="H\d+"[^>]*><v>(\d+)</v></c>', xml)))
                check(page_ids == {r[0] for r in db.execute("SELECT page_id FROM " + table)}, name + " IDs")
            del xml
    wb.close()
    result = dict(date=source["date"], workbook_rows=rows, counters=source["retrieved_vs_counter"],
                  unique_pages=source["totals"]["works"],
                  candidate_pages=scalar("SELECT count(DISTINCT page_id) FROM candidates"),
                  candidate_pages_without_links=scalar("SELECT count(DISTINCT page_id) FROM candidates WHERE local_count=0"),
                  linked_scores=scalar("SELECT count(page_id) FROM pianora"),
                  missing_sections=scalar("SELECT count(*) FROM coverage WHERE score_ids=''"),
                  sha256={f.name: digest(f) for f in (DB, book)})
    if public:
        published = {s["id"]: s for s in json.loads(public.read_text()) if s["collection"] not in
                     ("原创钢琴小品", "流行钢琴改编")}
        check(len(published) == len(scores) and all(published[s["id"]][k] == s[k] for s in scores
              for k in ("name", "composer", "collection", "file")), "Public catalog snapshot")
        result["public_snapshot"] = dict(classical_scores=len(published), sha256=digest(public))
    db.close()
    report = json.dumps(result, indent=2, ensure_ascii=False)
    (DEST / "verification.json").write_text(report + "\n")
    print(report)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--public", type=Path, help="Optional array from all pages of the public catalog API")
    verify(parser.parse_args().public)
