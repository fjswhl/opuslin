"""Link public Opuslin scores to work pages. A link never implies complete coverage."""
from collections import defaultdict, Counter
import csv
import json
from pathlib import Path
import re
import unicodedata

from fetch import ROOT, DIRECTORY
from snapshot import read_table

NUMBER = re.compile(r"(?<![a-z])(?:"
    r"(?P<hob>Hob\.?\s*XVI\s*[:.])|(?P<prefix>BWV|HWV|WoO|Op(?:us)?|KV?|S|D|L|B|CD|RCT))"
    r"\.?\s*0*(?P<n>\d+)(?P<suffix>[a-z]?)(?![a-z0-9])"
    r"(?:\s*,?\s*(?:No\.?|Nr\.?|N[°º]|/)\s*0*(?P<part>\d+))?", re.I)
SPECIAL = {"Bach": {"bwv"}, "Mozart": {"k"}, "Scarlatti": {"k"}, "Liszt": {"s"},
           "Schubert": {"d"}, "Debussy": {"l", "cd"}, "Handel": {"hwv"},
           "Chopin": {"b"}, "Haydn": {"hob"}, "Rameau": {"rct"}}
LINK_COLUMNS = ["score_id", "composer", "score", "collection", "format", "page_id", "basis", "evidence", "alternatives"]


def load_scores():
    paths = [ROOT / "catalog/seed/manifest.json", *sorted((ROOT / "catalog/collections").glob("*.json"))]
    scores = [s for path in paths for s in json.loads(path.read_text())["scores"]]
    if len({s["id"] for s in scores}) != len(scores):
        raise ValueError("Duplicate public score ID")
    return [s for s in scores if s["collection"] not in ("原创钢琴小品", "流行钢琴改编", "圣诞特别改编")]


def normalize(text):
    text = unicodedata.normalize("NFKD", text.lower().replace("ł", "l"))
    return " ".join(re.findall("[a-z0-9]+", "".join(c for c in text if not unicodedata.combining(c))))


def numbers(text, composer):
    for m in NUMBER.finditer(text):
        prefix = (m["prefix"] or "hob").lower().replace("opus", "op").replace("kv", "k")
        if prefix not in {"op", "woo"} | SPECIAL.get(composer, set()):
            continue
        if re.match(r"\s*[–—-]\s*\d", text[m.end():]):
            continue  # range, not a single work
        suffix = m["suffix"].lower()
        sub = int(m["part"]) if m["part"] and prefix in {"op", "woo"} else 0
        yield (prefix, int(m["n"]), suffix), sub


def local_number(score):
    composer = score["composer"]
    # The Clementi anthology's opus number is not an identifier for the music it quotes.
    if "克莱门蒂钢琴教程选曲" in score["collection"]:
        return None, 0
    hits = [key for field in ("collection", "name", "nameEn", "title")
            for key in numbers(score.get(field, ""), composer)]
    if not hits:
        return None, 0
    key, sub = next((n for n in hits if n[0][0] not in ("op", "woo")), hits[0])
    return key, sub or next((s for k, s in hits if s and k == key), 0)


def mappings(folder):
    authors = {}
    with (folder / "composers.tsv").open() as fp:
        for row in csv.DictReader(fp, delimiter="\t"):
            authors[row["Pianora"]] = row["IMSLP"]
    series = {}
    with (folder / "collections.tsv").open() as fp:
        for r in csv.DictReader(fp, delimiter="\t"):
            series[r["composer"], r["collection"]] = r["page_id"]
    with (folder / "identifications.tsv").open() as fp:
        known = {r["score_id"]: (r["page_id"], r["evidence"])
                 for r in csv.DictReader(fp, delimiter="\t")}
    return authors, series, known


def links(folder=DIRECTORY):
    authors, series, known = mappings(folder)
    by_author = defaultdict(list)
    for author, full in authors.items():
        by_author[full].append(author)
    index, titles, ids = defaultdict(set), defaultdict(set), {}
    for work in read_table("works", folder):
        pid = work["page_id"]
        ids[pid] = work["composer"]
        if work["page_type"].lower().startswith(("collection", "book")):
            continue
        for author in by_author[work["composer"]]:
            main = re.sub(r"\([^()]*\)", "", work["catalogue"] or work["title"])
            for key, sub in numbers(main, author):
                index[author, key, sub].add(pid)
            for text in (work["title"], *work["aliases"].split(" · ")):
                title = normalize(text)
                if len(title) >= 11:
                    titles[author, title].add(pid)
    for score in sorted(load_scores(), key=lambda s: s["id"]):
        author = score["composer"]
        collection = score["collection"]
        pid, basis, reason = "", "待查", ""
        candidates = set()
        if score["id"] in known:
            pid, reason = known[score["id"]]
            basis = "逐条对照"
        elif (author, collection) in series:
            pid = series[author, collection]
            basis, reason = "曲集对照", collection
        elif author not in authors:
            reason = "作曲家待核"
        else:
            key, sub = local_number(score)
            if key:
                reason = f"{key[0].upper()} {key[1]}{key[2]}" + (f" No.{sub}" if sub else "")
                if sub:
                    candidates = index[author, key, sub]
                candidates = candidates or index[author, key, 0]
                if candidates:
                    basis = "编号关联"
            else:
                reason = "缺少可比编号"
                if "克莱门蒂钢琴教程选曲" not in collection:
                    for name in (score.get("nameEn", ""), score["name"], collection):
                        title = normalize(re.sub(r"\s*\((?:full|Scott Joplin)\)$", "", name))
                        if title and titles[author, title]:
                            candidates = titles[author, title]
                            basis, reason = "同名待核", name
                            break
            if len(candidates) == 1:
                pid = next(iter(candidates))
            elif candidates:
                basis = "多页待核"
        if pid and ids.get(pid) != authors[author]:
            raise ValueError(f"Check composer of {pid} for {score['id']}")
        row = (score["id"], author, score["name"], collection, Path(score["file"]).suffix.lstrip("."),
               pid, basis, reason, " ".join(sorted(candidates)) if len(candidates) > 1 else "")
        yield dict(zip(LINK_COLUMNS, row))


if __name__ == "__main__":
    with (DIRECTORY / "pianora.csv").open("w", newline="", encoding="utf-8-sig") as fp:
        out = csv.DictWriter(fp, fieldnames=LINK_COLUMNS, lineterminator="\n")
        out.writeheader()
        rows = list(links())
        out.writerows(rows)
        print(Counter(r["basis"] for r in rows))
