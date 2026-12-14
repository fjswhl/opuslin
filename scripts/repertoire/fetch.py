"""Read public IMSLP work descriptions, never the scores or recordings."""
import argparse
from datetime import datetime, timezone
import gzip
import json
from pathlib import Path
import subprocess
import time
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[2]
DIRECTORY = ROOT / "catalog" / "works"
API = "https://imslp.org/api.php"
USER_AGENT = "OpuslinCatalog/0.1 (https://github.com/fjswhl/opuslin; music catalog metadata)"
last_start = 0


def categories():
    return {row.split("\t")[0]: row.split("\t")[1] for row in
            (DIRECTORY / "categories.tsv").read_text().splitlines()[1:] if row}


def request(**query):
    global last_start
    url = API + "?" + urlencode(dict(action="query", format="json", **query))
    for attempt in range(5):
        # IMSLP requests at least two seconds between crawls.
        time.sleep(max(0, last_start + 2.25 - time.monotonic()))
        last_start = time.monotonic()
        try:
            response = subprocess.check_output(["curl", "-fsS", "--compressed", "--max-time", "90",
                                                "-A", USER_AGENT, url])
            data = json.loads(response)
            if data == [] and query.get("generator") == "categorymembers" and "gcmcontinue" not in query:
                check = request(list="categorymembers", cmtitle=query["gcmtitle"], cmlimit=1)
                if not check["query"]["categorymembers"]:
                    return {"query": {"pages": {}}}
                raise ValueError("No pages returned for a nonempty category")
            if not isinstance(data, dict):
                raise ValueError("Invalid API response")
            if "query" in data and not data.get("warnings"):
                return data
            raise ValueError(str(data.get("error") or data.get("warnings"))[:200])
        except (subprocess.CalledProcessError, ValueError) as exc:
            if attempt == 4:
                raise
            print(f"Retry after {exc}", flush=True)
            time.sleep(8 * 2**attempt)


def batches(folder, name, online=False):
    cache = folder / name
    if online:
        cache.mkdir(exist_ok=True, parents=True)
    cursor = ""
    seen = set()
    while True:
        if cursor in seen:
            raise ValueError(f"Repeated cursor for {name}")
        seen.add(cursor)
        path = cache / f"{len(seen):04}.json.gz"
        if not path.exists() and online:
            data = request(generator="categorymembers", gcmtitle="Category:" + name, gcmlimit=500,
                           gcmnamespace=0, prop="revisions", rvprop="ids|content",
                           **({"gcmcontinue": cursor} if cursor else {}))
            if set(data.get("query-continue", {})) - {"categorymembers"}:
                raise ValueError(f"Partial revisions in {name}")
            pages = list(data["query"].get("pages", {}).values())
            if any("revid" not in p["revisions"][0] or "*" not in p["revisions"][0] for p in pages):
                raise ValueError(f"Missing revision in {name}")
            next_cursor = data.get("query-continue", {}).get("categorymembers", {}).get("gcmcontinue")
            batch = dict(category=name, cursor=cursor, next=next_cursor, pages=pages,
                         fetched=datetime.now(timezone.utc).isoformat(timespec="seconds"))
            temp = path.with_suffix(".tmp")
            with gzip.open(temp, "wt", compresslevel=3) as fp:
                json.dump(batch, fp, ensure_ascii=False)
            temp.replace(path)
            print(batch["fetched"], name, len(seen), len(pages), flush=True)
        with gzip.open(path, "rt") as fp:
            batch = json.load(fp)
        if (batch["category"], batch["cursor"]) != (name, cursor):
            raise ValueError(f"Stale cursor at {path}")
        yield batch
        cursor = batch["next"]
        if not cursor:
            break


def get_totals():
    """Read the independent category counters in groups below the API title limit."""
    names = list(categories())
    totals = {}
    for start in range(0, len(names), 40):
        titles = "|".join("Category:" + name for name in names[start:start + 40])
        pages = request(prop="categoryinfo", titles=titles)["query"]["pages"]
        for page in pages.values():
            totals[page["title"].removeprefix("Category:")] = page.get("categoryinfo", {}).get("pages", 0)
    return {name: totals[name] for name in names}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path, help="New directory per snapshot. Reuse to resume.")
    parser.add_argument("--only", nargs="+", choices=list(categories()))
    args = parser.parse_args()
    args.cache.mkdir(exist_ok=True, parents=True)
    totals = get_totals()
    (args.cache / "totals.json").write_text(json.dumps(totals, indent=2) + "\n")
    for category in args.only or categories():
        if not totals[category]:
            print(f"Empty category {category}", flush=True)
            continue
        for _ in batches(args.cache, category, True):
            pass
