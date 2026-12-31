"""Compile score collections independently of the much larger reference catalogue."""
from collections import defaultdict
from hashlib import sha256
import json
import re
import unicodedata

from album_shards import SHARDS_DIRNAME, write_album_shards
from database import DIRECTORY
from beethoven import SONATAS
from cycles import ALBUM_POSITIONS, ALBUM_TITLES, VOLUME_MEMBERS, CYCLES, MOZART, SUBSETS

# Localise the displayed edition without changing the source title used for track order.
SCORE_TITLES = json.loads((DIRECTORY.parent / "score-titles.json").read_text())


def edition_label(score):
    title = SCORE_TITLES.get(score["id"], score)
    return [score["id"], title["name"], title.get("nameEn", "")]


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


# Each group is a selection of independent pieces in recital order.
JOPLIN_COLLECTIONS = {
    "拉格泰姆 · 1900–1906": ("joplin-rags-1900", "Ragtime · 1900–1906"),
    "拉格泰姆 · 1907–1917": ("joplin-rags-1907", "Ragtime · 1907–1917"),
    "进行曲与圆舞曲": ("joplin-marches-waltzes", "Marches and Waltzes"),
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
    elif score["composer"] == "Buxtehude" and "250" in score["collection"]:
        if "咏叹调" in name or "Aria" in name:
            return 0, []
        match = re.search(r"变奏\s*(\d+)", name)
    elif score["composer"] == "Scarlatti":
        match = re.search(r"\bK\.\s*(\d+)([a-z]?)", name, re.I)
        if match:
            return int(match[1]), [match[2].casefold(), *natural(name)]
        match = None
    elif score["composer"] == "Handel" and score["id"].startswith("handel_hwv430d_"):
        if score["id"].endswith("_aria"):
            return 0, []
        match = re.search(r"_var(\d+)$", score["id"])
        return (int(match[1]) if match else 10000), natural(name)
    elif score["composer"] == "C. P. E. Bach":
        match = re.search(r"\bWq\.\s*(\d+)(?:/(\d+))?", name, re.I)
        if match:
            return int(match[1]) * 100 + int(match[2] or 0), natural(name)
        match = None
    elif score["composer"] == "Alkan" and "Op. 31" in score["collection"]:
        match = re.search(r"op\.?\s*31\s*[,\s]*(?:No\.?\s*|Nr\.?\s*)?(\d+)", name, re.I)
        if match:
            return int(match[1]), natural(name)
        match = None
    elif score["composer"] == "Granados" and score["collection"] == "诗意圆舞曲":
        if "引子" in name or "Introducci" in name:
            return 0, []
        if "尾声" in name or "Coda" in name:
            return 9999, []
        match = re.search(r"第\s*(\d+)\s*首", name)
    elif score["composer"] == "Schumann" and score["collection"] == "Carnival Scenes from Vienna, Op. 26":
        if score["id"] == "lib_cc3cb88051e620":
            return 4, []
        match = re.search(r"(?:\bOp\.\s*26\s+No\.?\s*|第\s*)(\d+)", name, re.I)
    elif score["composer"] == "Brahms" and score["collection"] == "F 小调第三钢琴奏鸣曲 · Op. 5":
        match = re.search(r"^brahms_op5_(\d+)_", score["id"])
        return (int(match[1]) if match else 10000), natural(name)
    elif score["composer"] == "Schumann" and score["collection"] == "狂欢节 · Op. 9":
        if score["id"] == "pdmx_1116201":
            return 12, natural(name)
        if score["id"] == "pdmx_5461563":
            return 20, natural(name)
        match = re.search(r"^schumann_op9_(\d+)_", score["id"])
        return (int(match[1]) if match else 10000), natural(name)
    else:
        match = re.search(r"(?:\bN(?:o|r)?[.°º]?\s*|\bBWV\s+|第\s*)(\d+)", name, re.I)
    return (int(match[1]) if match else 10000), natural(name)


def build_albums(works, rows):
    groups = defaultdict(list)
    # Preserve URLs of former one-edition albums after grouping the editions.
    merged = {
        ("Czerny", "钢琴作品 · Op. 849"): ("Czerny", "30 首流畅练习曲 · Op. 849"),
        ("Bach", "Italian Concerto, BWV 971"): ("Bach", "意大利协奏曲 · BWV 971"),
        ("Hanon", "钢琴练指法"): ("Hanon", "哈农钢琴练指法 · 全 60 首"),
        ("Hanon", "哈农钢琴练指法 · 第一册"): ("Hanon", "哈农钢琴练指法 · 全 60 首"),
        ("Bach", "钢琴作品 · BWV 816"): ("Bach", "法国组曲第 5 号 · BWV 816"),
        ("Bach", "钢琴作品 · BWV 817"): ("Bach", "法国组曲第 6 号 · BWV 817"),
        ("Grieg", "键盘作品选"): ("Grieg", "抒情小品 · Op. 65"),
        ("Mendelssohn", "无词歌"): ("Mendelssohn", "无词歌 · Op. 19"),
        ("Beethoven", "钢琴奏鸣曲 · Op. 78"): ("Beethoven", "Sonata No. 24 · Op. 78"),
        ("Beethoven", "钢琴奏鸣曲 · Op. 111"): ("Beethoven", "Sonata No. 32 · Op. 111"),
        ("Schumann", "钢琴独奏作品"): ("Schumann", "阿拉伯风格曲 · Op. 18"),
        ("Bach", "键盘帕蒂塔"): ("Bach", "帕蒂塔第 2 号 · BWV 826"),
    }
    moved = {
        "lib_ec553d7fd8cbd7": ("Bach", "帕蒂塔第 1 号 · BWV 825"),
        "lib_fdf68815526b31": ("Bach", "帕蒂塔第 2 号 · BWV 826"),
        "lib_1dfe4eb8acc410": ("Bach", "帕蒂塔第 5 号 · BWV 829"),
    }
    for score in rows.values():
        key = moved.get(score["id"], (score["composer"], score["collection"]))
        groups[merged.get(key, key)].append(score)
    # The Bach sets have both individual pages and a combined reference page.
    # Only the performing volume contributes tracks and navigable album IDs.
    by_score = {sid: w for w in works if w["id"] not in VOLUME_MEMBERS and w["id"] != 738107
                for sid, *_ in w["scores"]}

    def edition(sid):
        return edition_label(rows[sid])

    albums = []
    by_page = {}
    styles = {w["id"]: w["style"] for w in works}
    for key, scores in groups.items():
        author, name = key
        ids = {s["id"] for s in scores}
        pages = {by_score[sid]["id"]: by_score[sid] for sid in ids if sid in by_score}
        recital = JOPLIN_COLLECTIONS.get(name) if author == "Joplin" else None
        slug, english = recital or FEATURED.get(key, (album_id(key), ""))
        # Only use movement positions when the full set of associations is exact.
        # The two WTC volumes span 24 separate work pages each.
        ordered = sorted(pages.values(), key=lambda w: natural(w["opus"]))
        tracked = (len(pages) == 1 or slug.startswith("bach-wtc-")) and all(w["links"] for w in ordered)
        extras = {kind: [sid for w in ordered for sid in w.get(kind, [])] for kind in ("whole", "excerpt")}
        separate = extras["whole"] + extras["excerpt"]
        tracked = tracked and ids - set(separate) == {sid for w in ordered for group in w["links"] for sid in group}
        tracks = []
        if tracked:
            for w in ordered:
                for i, links in enumerate(w["links"]):
                    if w["id"] in ALBUM_POSITIONS and i+1 not in ALBUM_POSITIONS[w["id"]]:
                        continue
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
            for s in scores if recital else sorted(scores, key=score_order):
                row = dict(scores=[edition(s["id"])])
                if s["id"] in by_score:
                    work = by_score[s["id"]]
                    row["page"] = work["id"]
                    if slug == "joplin-ragtime" and not s.get("nameEn") and work["cn"]:
                        row.update(name=work["cn"], en=s["name"])
                tracks.append(row)
        # A set can mix editions with different terms. Credit only the selected file.
        for track in tracks:
            if track.get("page") in styles:
                track["style"] = styles[track["page"]]
            notices = {sid: [rows[sid]["sourceName"], rows[sid]["license"]]
                       for sid, *_ in track["scores"] if rows[sid].get("sourceName") and rows[sid].get("license")}
            if notices:
                track["notices"] = notices
        if sorted([s[0] for track in tracks for s in track["scores"]] + separate) != sorted(ids):
            raise ValueError(f"Album has missing or repeated editions: {key}")
        if tracked and len(ordered) == 1 and ordered[0]["id"] in SONATAS:
            w = ordered[0]
            _, _, sonata = SONATAS[w["id"]]
            name = sonata + " · " + w["opus"].replace("Op.", "Op. ").replace("No.", "No. ")
        if tracked and len(ordered) == 1 and ordered[0]["id"] in MOZART:
            name = ordered[0]["cn"]
        if len(ordered) == 1 and ordered[0]["id"] in ALBUM_TITLES:
            name, english = ALBUM_TITLES[ordered[0]["id"]]
        album = dict(id=slug, composer=author, name=name, en=english, tracked=tracked, tracks=tracks)
        if tracked and set(pages) == {2982}:
            album["daCapo"] = True
        if tracked and len(ordered) == 1:
            by_page[ordered[0]["id"]] = album
        labels = sorted({score["collection"] for score in scores} - {name})
        if labels:
            album["collections"] = labels
        for kind, extra in extras.items():
            if extra:
                album[kind] = [edition(sid) for sid in extra]
        aliases = [album_id(old) for old, new in merged.items() if new == key]
        if aliases:
            album["aliases"] = aliases
        if tracked and len(ordered) == 1 and ordered[0].get("aliases"):
            search_aliases = [s.strip() for s in ordered[0]["aliases"].split(" · ") if s.strip()]
            if search_aliases:
                album["searchAliases"] = search_aliases
        albums.append(album)

    # Compile ordered links, not a second copy of the tracks. A score still
    # belongs to just one source album for navigation and composer counts.
    by_first = {a["tracks"][0]["scores"][0][0]: a for a in albums if a["tracks"][0]["scores"]}
    for slug, name, english, pages, count in CYCLES:
        cycle_ids = []
        for order, page in enumerate(pages):
            album = by_page[page] if isinstance(page, int) else by_first[page]
            prefix = MOZART[page][1] if page in MOZART else album["name"].split(" · ")[-1]
            members = []
            for pos in SUBSETS.get(page, range(1, len(album["tracks"]) + 1)):
                if page in MOZART or page in SONATAS or slug in ("kuhlau-op20", "kuhlau-op55"):
                    label = prefix + " · " + ("I", "II", "III", "IV")[pos-1] + "."
                elif page == "chopin_nocturne_b49":
                    label = ("B. 49", "B. 108")[pos-1]
                elif slug in ("jc-bach-sonatas", "bach-english-suites", "bach-french-suites", "bach-partitas"):
                    label = f"{prefix} ·"
                else:
                    label = f"{prefix} No. {pos} ·"
                members.append(dict(position=pos, label=label))
                cycle_ids.append(album["tracks"][pos-1]["scores"][0][0])
            album["cycle"] = dict(id=slug, name=name, en=english, order=order, members=members)
        if len(cycle_ids) != count or len(set(cycle_ids)) != count:
            raise ValueError(f"Check cycle order and completeness: {slug}")

    if len({a["id"] for a in albums}) != len(groups) or not set(FEATURED).issubset(groups):
        raise ValueError("Check album identifiers and featured catalogue links")
    rank = {slug: i for i, (slug, _) in enumerate(FEATURED.values())}
    albums.sort(key=lambda a: (rank.get(a["id"], len(rank)), len(a["tracks"]) == 1,
                               a["composer"].casefold(), natural(a["name"])))
    output = "[\n" + ",\n".join(json.dumps(a, ensure_ascii=False, separators=(",", ":")) for a in albums) + "\n]\n"
    path = DIRECTORY / "albums.json"
    if not path.exists() or path.read_text() != output:
        path.write_text(output)
    openings_path = DIRECTORY / "openings.json"
    covers = json.loads(openings_path.read_text()) if openings_path.exists() else {}
    shard_count = write_album_shards(albums, covers, DIRECTORY / SHARDS_DIRNAME)
    print(f"Indexed {len(albums)} collections from {len(rows)} scores for {len({a['composer'] for a in albums})} composers ({shard_count} shards)")
