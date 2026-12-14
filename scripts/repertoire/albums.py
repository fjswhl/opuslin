"""Compile score collections independently of the much larger reference catalogue."""
from collections import defaultdict
from hashlib import sha256
import json
import re
import unicodedata

from database import DIRECTORY
from beethoven import SONATAS

# Keep these public links stable even when a particular edition is replaced.
FEATURED = {
    ("Chopin", "夜曲 · Op. 9"): ("chopin-nocturnes-op-9", "Nocturnes · Op. 9"),
    ("Bach", "平均律钢琴曲集 I"): ("bach-wtc-1", "The Well-Tempered Clavier I"),
    ("Debussy", "贝加马斯克组曲 · L. 75"): ("debussy-suite-bergamasque", "Suite bergamasque · L. 75"),
    ("Schumann", "童年情景 · Op. 15"): ("schumann-kinderszenen", "Kinderszenen · Op. 15"),
    ("Beethoven", "月光奏鸣曲 · Op. 27 No. 2"): ("beethoven-moonlight", "Moonlight Sonata · Op. 27 No. 2"),
    ("Bach", "平均律钢琴曲集 II"): ("bach-wtc-2", "The Well-Tempered Clavier II"),
    ("Chopin", "前奏曲 · Op. 28"): ("chopin-preludes", "Preludes · Op. 28"),
    ("Debussy", "前奏曲集 I"): ("debussy-preludes-1", "Préludes · Book I"),
    ("Bach", "哥德堡变奏曲 · BWV 988"): ("bach-goldberg", "Goldberg Variations · BWV 988"),
    ("Burgmüller", "25 首简易进阶练习曲 · Op. 100"): ("burgmuller-op-100", "25 Progressive Studies · Op. 100"),
    ("Chopin", "练习曲 · Op. 10"): ("chopin-etudes-10", "Études · Op. 10"),
    ("Chopin", "练习曲 · Op. 25"): ("chopin-etudes-25", "Études · Op. 25"),
    ("Debussy", "前奏曲集 II"): ("debussy-preludes-2", "Préludes · Book II"),
    ("Bach", "二部创意曲 · BWV 772–786"): ("bach-inventions", "Two-part Inventions · BWV 772–786"),
    ("Bach", "三部创意曲 · BWV 787–801"): ("bach-sinfonias", "Sinfonias · BWV 787–801"),
    ("Joplin", "拉格泰姆钢琴曲"): ("joplin-ragtime", "Piano Rags"),
    ("Chopin", "夜曲 · 遗作"): ("chopin-nocturnes-posthumous", "Posthumous Nocturnes"),
    ("Chopin", "圆舞曲 · B. 150"): ("chopin-waltz-b150", "Waltz · B. 150"),
    ("Debussy", "十二首练习曲"): ("debussy-etudes", "Douze Études"),
    ("Debussy", "版画集"): ("debussy-estampes", "Estampes"),
    ("Debussy", "意象集 II"): ("debussy-images-2", "Images II"),
    ("Debussy", "被遗忘的意象"): ("debussy-images-oubliees", "Images oubliées"),
    ("Debussy", "钢琴独奏小品"): ("debussy-dcml-pieces", "Solo Piano Pieces · DCML"),
}


def natural(text):
    return [int(x) if x.isdigit() else x.casefold() for x in re.split(r'(\d+)', text)]


def album_id(key):
    author = unicodedata.normalize("NFKD", key[0]).encode("ascii", "ignore").decode().lower()
    prefix = re.sub("[^a-z0-9]+", "-", author).strip("-") or "album"
    return prefix + "-" + sha256("\n".join(key).encode()).hexdigest()[:12]


# This posthumous opus spans three work pages. The nocturne's genre number
# (19) and each écossaise's within-set number cannot determine album order.
CHOPIN_OP72 = ("mutopia_509", "lib_42ee4707991800", "chopin_op72_3", "chopin_op72_4", "nifc_44eeb4ca16e4cd")


def score_order(score):
    if score["id"] in CHOPIN_OP72:
        return CHOPIN_OP72.index(score["id"]), []
    name = score["name"]
    if score["composer"] == "Bach" and "988" in score["collection"]:
        if score["id"] == "bach_goldberg_aria":
            return 0, []
        match = re.search(r"(?:Variations?\s*[-·]?|第)\s*(\d+)", name, re.I)
    else:
        match = re.search(r"(?:\bN(?:o|r)?[.°º]?\s*|\bBWV\s+|第\s*)(\d+)", name, re.I)
    return (int(match[1]) if match else 10000), natural(name)


def build_albums(works, rows):
    groups = defaultdict(list)
    # Two PDMX labels refer to sonatas already represented by Mutopia.
    # Preserve their previous public URLs after grouping the editions.
    merged = {
        ("Beethoven", "钢琴奏鸣曲 · Op. 78"): ("Beethoven", "Sonata No. 24 · Op. 78"),
        ("Beethoven", "钢琴奏鸣曲 · Op. 111"): ("Beethoven", "Sonata No. 32 · Op. 111"),
    }
    for score in rows.values():
        key = score["composer"], score["collection"]
        groups[merged.get(key, key)].append(score)
    by_score = {sid: w for w in works for sid, *_ in w["scores"]}

    def edition(sid):
        s = rows[sid]
        return [sid, s["name"], s.get("nameEn", "")]

    albums = []
    for key, scores in groups.items():
        author, name = key
        ids = {s["id"] for s in scores}
        pages = {by_score[sid]["id"]: by_score[sid] for sid in ids if sid in by_score}
        slug, english = FEATURED.get(key, (album_id(key), ""))
        # Only use movement positions when the full set of associations is exact.
        # The two WTC volumes span 24 separate work pages each.
        ordered = sorted(pages.values(), key=lambda w: natural(w["opus"]))
        tracked = (len(pages) == 1 or slug.startswith("bach-wtc-")) and all(w["links"] for w in ordered)
        whole = [sid for w in ordered for sid in w.get("whole", [])]
        tracked = tracked and ids - set(whole) == {sid for w in ordered for group in w["links"] for sid in group}
        tracks = []
        if tracked:
            for w in ordered:
                for i, links in enumerate(w["links"]):
                    title = w["partNames"][i] if i < len(w["partNames"]) else ""
                    en = w["parts"][i]
                    if slug.startswith("bach-wtc-"):
                        bwv = w["opus"].split(";")[0].strip()
                        title = ("前奏曲" if i == 0 else "赋格") + " · " + bwv
                        en = ("Prelude" if i == 0 else "Fugue") + " · " + bwv
                    tracks.append(dict(name=title or en, en=en, page=w["id"], scores=[edition(sid) for sid in links]))
            if not english and len(pages) == 1:
                english = ordered[0]["title"]
        else:
            # Retain unlinked scores too. A collection label alone cannot establish completeness.
            for s in sorted(scores, key=score_order):
                row = dict(scores=[edition(s["id"])])
                if s["id"] in by_score:
                    row["page"] = by_score[s["id"]]["id"]
                tracks.append(row)
        # A set can mix editions with different terms. Credit only the selected file.
        for track in tracks:
            notices = {sid: [rows[sid]["sourceName"], rows[sid]["license"]]
                       for sid, *_ in track["scores"] if rows[sid].get("sourceName") and rows[sid].get("license")}
            if notices:
                track["notices"] = notices
        if sorted([s[0] for track in tracks for s in track["scores"]] + whole) != sorted(ids):
            raise ValueError(f"Album has missing or repeated editions: {key}")
        if tracked and len(ordered) == 1 and ordered[0]["id"] in SONATAS:
            w = ordered[0]
            _, _, sonata = SONATAS[w["id"]]
            name = sonata + " · " + w["opus"].replace("Op.", "Op. ").replace("No.", "No. ")
        album = dict(id=slug, composer=author, name=name, en=english, tracked=tracked, tracks=tracks)
        labels = sorted({score["collection"] for score in scores} - {name})
        if labels:
            album["collections"] = labels
        if whole:
            album["whole"] = [edition(sid) for sid in whole]
        aliases = [album_id(old) for old, new in merged.items() if new == key]
        if aliases:
            album["aliases"] = aliases
        albums.append(album)

    if len({a["id"] for a in albums}) != len(groups) or not set(FEATURED).issubset(groups):
        raise ValueError("Check album identifiers and featured catalogue links")
    rank = {slug: i for i, (slug, _) in enumerate(FEATURED.values())}
    albums.sort(key=lambda a: (rank.get(a["id"], len(rank)), len(a["tracks"]) == 1,
                               a["composer"].casefold(), natural(a["name"])))
    output = "[\n" + ",\n".join(json.dumps(a, ensure_ascii=False, separators=(",", ":")) for a in albums) + "\n]\n"
    path = DIRECTORY / "albums.json"
    if not path.exists() or path.read_text() != output:
        path.write_text(output)
    print(f"Indexed {len(albums)} collections from {len(rows)} scores for {len({a['composer'] for a in albums})} composers")
