"""Make a portable snapshot from complete, contiguous IMSLP category responses."""
import argparse
from collections import Counter, defaultdict
import csv
from datetime import datetime, timedelta, timezone
from contextlib import contextmanager, ExitStack
import gzip
import hashlib
import io
import json
from pathlib import Path

from fetch import API, DIRECTORY, batches, categories
from metadata import extract

COLUMNS = {
    "works": "page_id revision_id composer title aliases catalogue key style composed published instrumentation page_type movement_header categories",
    "sections": "page_id position level number title subitem_id",
    "files": "page_id group_no item_no role heading filename description format_hint image_type license open_label",
}


@contextmanager
def writer(folder, name, columns):
    path = folder / (name + ".csv.gz")
    with path.open("wb") as dest, gzip.GzipFile(filename="", mode="wb", fileobj=dest, mtime=0,
                                                compresslevel=6) as gz, io.TextIOWrapper(gz, encoding="utf8") as text:
        out = csv.writer(text, lineterminator="\n")
        out.writerow(columns.split())
        yield out


def read_table(name, folder=DIRECTORY):
    with gzip.open(folder / (name + ".csv.gz"), "rt", encoding="utf8", newline="") as fp:
        yield from csv.DictReader(fp)


def build(cache, dest):
    dest.mkdir(exist_ok=True, parents=True)
    names, best, counts = defaultdict(list), {}, {}
    dates = []
    for name in categories():
        ids = set()
        for batch in batches(cache, name):
            dates.append(batch["fetched"])
            for page in batch["pages"]:
                pid = page["pageid"]
                if pid in ids or page["ns"] != 0:
                    raise ValueError(f"Unexpected duplicate or namespace in {name} at {pid}")
                ids.add(pid)
                names[pid].append(name)
                best[pid] = max(best.get(pid, 0), page["revisions"][0]["revid"])
        counts[name] = len(ids)
    expected = json.loads((cache / "totals.json").read_text())
    differences = {k: (v, expected.get(k)) for k, v in counts.items() if v != expected.get(k)}
    # A stale counter on this nonstandard category was confirmed by an empty
    # categorymembers list as well as the page generator. Always report the gap.
    if differences and differences != {"For pianos (3), orchestra": (0, 1)}:
        raise ValueError(differences)
    totals = Counter()
    with ExitStack() as stack:
        writers = {k: stack.enter_context(writer(dest, k, v)) for k, v in COLUMNS.items()}
        for name in categories():
            for batch in batches(cache, name):
                for page in batch["pages"]:
                    pid = page["pageid"]
                    if best.get(pid) != page["revisions"][0]["revid"]:
                        continue
                    del best[pid]
                    work, sections, files = extract(page, names[pid])
                    writers["works"].writerow(work)
                    writers["sections"].writerows(sections)
                    writers["files"].writerows(files)
                    totals.update(works=1, sections=len(sections), files=len(files))
    if best or len(names) != totals["works"]:
        raise ValueError("Missing work pages")
    hashes = {name: hashlib.sha256((dest / (name + ".csv.gz")).read_bytes()).hexdigest() for name in COLUMNS}
    result = dict(source="IMSLP contributors", api=API, license="https://creativecommons.org/licenses/by-sa/4.0/",
                  date=str(datetime.fromisoformat(max(dates)).astimezone(timezone(timedelta(hours=8))).date()),
                  first=min(dates), last=max(dates), categories=counts, totals=totals,
                  retrieved_vs_counter=differences, sha256=hashes)
    (dest / "sources.json").write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    print(totals)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("--output", type=Path, default=DIRECTORY)
    args = parser.parse_args()
    build(args.cache, args.output)
