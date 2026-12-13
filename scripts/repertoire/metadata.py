"""Normalize factual fields from IMSLP's work-page and score-file templates."""
import html
import re
from urllib.parse import quote

COMMENT = re.compile(r"<!--.*?-->|<ref\b[^>]*>.*?</ref>|<score\b[^>]*>.*?</score>", re.I | re.S)
FIELD = re.compile(r"^\s*\|[ \t]*([^=|\n]{1,70}?)\s*=[ \t]*(.*?)(?=^\s*\||\Z)", re.M | re.S)
SPLIT = re.compile(r"(?im)^[ \t]*\|\s*\*{3,}\s*(AUDIO|FILES|WORK INFO|COMMENTS|END OF TEMPLATE)\s*\*{3,}[^\n]*")
FILE = re.compile(r"(?im)^\s*(?:(=+)[ \t]*([^=\n].*?)[ \t]*=+[ \t]*$|(\{\{#fte:imslpfile\b))")
TEMPLATE = re.compile(r"\{\{([^{}]*)}}")
STRIP = re.compile(r"[\x00-\x1f\x7f-\x9f]")
KEY = re.compile(r"([A-Ga-g])([b#♭♯]?)$")
PIANO = re.compile(r"for (?:1 )?piano(?: solo)?(?:\s*\([^)]*\))?[ .]*$", re.I)
OPEN = re.compile(r"(?:Public Domain(?: \(dedicated\))?|Creative Commons (?:Zero|Attribution(?:-ShareAlike)?) \d+\.\d+)$", re.I)
LABELS = {"mxl": "MusicXML", "musicxml": "MusicXML", "ly": "LilyPond",
          "mscz": "MuseScore", "mscx": "MuseScore", "mei": "MEI", "krn": "Humdrum"}


def url(title):
    return "https://imslp.org/wiki/" + quote(title.replace(" ", "_"), safe="(),.:-")


def template(match):
    name, *params = match[1].split("|")
    name = name.strip().lower()
    if name in ("k", "key") and params and (key := KEY.fullmatch(params[0].strip())):
        shift = {"b": "♭", "#": "♯"}.get(key[2], key[2])
        return key[1].upper() + shift + (" major" if key[1].isupper() else " minor")
    if name in ("flat", "sharp", "natural", "b", "#"):
        return {"flat": "♭", "sharp": "♯", "natural": "♮", "b": "♭", "#": "♯"}[name]
    if name.startswith("link"):
        return " ".join(params[:2])
    return " ".join(p for p in params if "=" not in p)


def clean(text, limit=220):
    text = re.sub(r"\[\[([^]\n]+)]]", lambda m: m[1].split("|")[-1], text)
    text = re.sub(r"\[https?://\S+?(\s+[^]\n]*)?]", lambda m: m[1] or "", text)
    text = re.sub(r"<[^>]*>|'{2,}", " ", text)
    for _ in range(3):
        if "{{" not in text:
            break
        text = TEMPLATE.sub(template, text)
    return " ".join(STRIP.sub(" ", html.unescape(text)).split())[:limit]


def fields(block):
    return {m[1].strip().lower(): m[2].strip() for m in FIELD.finditer(block)}


def sections(page_id, movements):
    position = 0
    for line in movements.splitlines():
        line = line.strip()
        level, number, token = 1, "", ""
        if line.lower().startswith("{{#subitem:") and "|title=" in line:
            info, value = line.removesuffix("}}").split("|title=", 1)
            attributes = dict(re.findall(r"(\w+)=([^|]*)", info))
            token = attributes.get("id", "")
            number = attributes.get("number", "")
            level = int(attributes.get("level") or 1)
        elif entry := re.fullmatch(r"(#+)(?![:*])\s*(.+)", line):
            value, level = entry[2], len(entry[1])
        elif entry := re.fullmatch(r"[:*]*\s*(?:No\.?\s*)?(\d{1,3}|[IVX]+)[.)]\s*(.+)", line, re.I):
            number, value = entry.groups()
        else:
            continue
        if title := clean(value):
            position += 1
            yield (page_id, position, level, number, title, token)


def format_hint(filename, description, notes):
    ext = filename.rsplit(".", 1)[-1].lower()
    if ext in LABELS:
        return LABELS[ext]
    if ext not in ("zip", "rar", "7z", "xml", "gz", "tar"):
        return ""
    text = " ".join([filename, description, notes]).lower()
    tags = []
    if re.search(r"music[ -]?m?xml|\bmxl\b|\bxml\b|[._-]m?xml[._-]", text):
        tags.append("MusicXML")
    if re.search(r"lily[ -]?pond|\.ly\b", text):
        tags.append("LilyPond")
    if tags:
        return "+".join(tags)
    if re.search(r"musescore|\.mscz", text):
        return "MuseScore"
    return "待核格式"


def score_files(page_id, raw):
    headings = {}
    markers = list(FILE.finditer(raw))
    group = 0
    for i, marker in enumerate(markers):
        if marker[1]:
            level = len(marker[1])
            headings = {k: v for k, v in headings.items() if k < level}
            headings[level] = clean(marker[2].lstrip("* "))
            continue
        end = markers[i + 1].start() if i + 1 < len(markers) else len(raw)
        block = fields(raw[marker.end():end].strip().removesuffix("}}"))
        group += 1
        heading = " / ".join(headings.values())
        role = "原谱区"
        if re.search(r"arrangement|transcription|(?:^| / )for ", heading, re.I):
            role = "独奏改编" if any(PIANO.fullmatch(h) for h in headings.values()) else "其他或待核改编"
        rights = clean(block.get("copyright", ""))
        files = [(m[1], value) for k, value in block.items()
                 if (m := re.fullmatch(r"file name\s*(\d+)", k)) and value]
        archives = sum(bool(re.search(r"\.(zip|rar|gz|7z)$", v, re.I)) for _, v in files)
        for seq, name in files:
            filename = name.splitlines()[0].split("|")[0].strip()
            description = clean(block.get("file description " + seq, block.get("file description" + seq, "")))
            notes = block.get("misc. notes", "") if archives == 1 and filename.lower().endswith(".zip") else ""
            hint = format_hint(filename, description, notes)
            yield (page_id, group, int(seq), role, heading, filename, description, hint,
                   clean(block.get("image type", "")), rights, int(bool(OPEN.fullmatch(rights))))


def extract(page, names):
    page_id = page["pageid"]
    revision = page["revisions"][0]
    text = COMMENT.sub("", revision["*"])
    parts = SPLIT.split(text)
    content = dict(zip((x.upper() for x in parts[1::2]), parts[2::2]))
    if "WORK INFO" not in content and "FILES" in content:
        # A few older pages omit the separator but still have the standard fields.
        files, sep, info = content["FILES"].partition("\n|Work Title=")
        content.update({"FILES": files, "WORK INFO": sep + info})
    meta = fields(content.get("WORK INFO", ""))
    title, _, author = page["title"].rpartition(" (")
    if not title or not author.endswith(")"):
        raise ValueError(f"Unknown title syntax: {page['title']}")
    author = author[:-1]
    movements = meta.get("number of movements/sections", "")
    header = meta.get("movements header") or (movements.splitlines() or [""])[0]
    header = "" if re.match(r"(?:#|:|\{\{#subitem:)", header) else clean(header).rstrip(":")
    aliases = dict.fromkeys(clean(meta.get(key, "")) for key in ("work title", "alternative title"))
    aliases = " · ".join(alias for alias in aliases if alias and alias != title)
    extra = [clean(meta.get(k, "")) for k in ("opus/catalogue number", "key", "piece style",
             "year/date of composition", "year of first publication", "instrumentation")]
    kind = clean(meta.get("page type", "")) or ("Work" if meta else "待核")
    work = (page_id, revision["revid"], author, title, aliases, *extra, kind, header, " | ".join(names))
    return work, list(sections(page_id, movements)), list(score_files(page_id, content.get("FILES", "")))
