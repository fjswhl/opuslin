"""Rebuild the work-level proofreading queue from metadata only, without fetching attachments."""
from collections import defaultdict, Counter
import csv
import json

from database import DIRECTORY, local_table, mapping, read_table

REVIEW = DIRECTORY / 'review'


def joined(values):
    return ' | '.join(dict.fromkeys(v for v in values if v))


def save(name, rows, fields):
    with (REVIEW / name).open('w', newline='', encoding='utf-8-sig') as fp:
        writer = csv.DictWriter(fp, fields, lineterminator='\n')
        writer.writeheader()
        for row in rows:
            writer.writerow({k: "'" + v if isinstance(v, str) and v.lstrip().startswith(('=', '+', '-', '@')) else v
                             for k, v in row.items()})


def queue(editions):
    by_page, descriptions = defaultdict(list), defaultdict(list)
    expected = {}
    for c in local_table("candidates"):
        if int(c["local_count"]):
            continue
        key = (c["page_id"], c["group_no"], c["item_no"])
        if key in expected:
            raise ValueError(f"Duplicate candidate {key}")
        expected[key] = c
        by_page[c["page_id"]].append(c)
    groups = {k[:2] for k in expected}
    for f in read_table("files"):
        group = (f["page_id"], f["group_no"])
        if group not in groups:
            continue
        if f["filename"].lower().endswith(".pdf"):
            descriptions[group].append(f["description"])
        c = expected.pop((*group, f["item_no"]), None)
        if c and (f["open_label"] != "1" or f["role"] != "原谱区" or
                  any(c[field] != f[field] for field in ("filename", "license", "format_hint"))):
            raise ValueError(f"Recheck candidate {f['filename']}")
    if expected:
        raise ValueError("Missing source attachments")
    tasks = []
    for w in read_table("works"):
        pid = w["page_id"]
        if pid not in by_page:
            continue
        files = by_page[pid]
        direct = any(c["filename"].lower().endswith(".mxl") for c in files)
        pdfs = [d for c in files for d in descriptions[pid, c['group_no']]]
        risk = []
        if w["instrumentation"].lower() not in ("piano", "piano solo"):
            risk.append("核对独奏编制")
        if w["page_type"] != "Work":
            risk.append("核对合集或改编")
        if any(c["heading"] not in ("", "Complete", "Scores", "Source Files") for c in files):
            risk.append("核对章节")
        if not pdfs or any(d.rstrip(".").lower() != "complete score" for d in pdfs):
            risk.append("核对同组附件是否为全谱")
        linked = [s["id"] for s in editions if str(s["pageId"]) == pid]
        step = ("4 已接入替代谱本" if linked else "3 先核对范围" if risk else
                "1 核验 MXL" if direct else "2 检查压缩包")
        tasks.append(dict(step=step, page_id=pid, zh=files[0]["zh"], composer=w["composer"], title=w["title"],
                          catalogue=w["catalogue"], instrumentation=w["instrumentation"], check=joined(risk),
                          direct_mxl=int(direct), attachments=len(files), formats=joined(c["format_hint"] for c in files),
                          groups=joined(c["group_no"]+"."+c["item_no"] for c in files),
                          filenames=joined(c["filename"] for c in files), labels=joined(c["license"] for c in files),
                          pdf_descriptions=joined(pdfs), edition_ids=joined(linked), url=files[0]["url"]))
    if len(tasks) != len(by_page):
        raise ValueError("Unknown or duplicated work page in queue")
    tasks.sort(key=lambda t: (t["step"], t["composer"], t["title"]))
    save("queue.csv", tasks, list(tasks[0]))
    print(len(tasks), "pages,", sum(t["attachments"] for t in tasks), "files,",
          sum(t["direct_mxl"] for t in tasks), "pages with MXL.", dict(Counter(t["step"] for t in tasks)))


def gaps(editions):
    notes = mapping("review")
    resolved = {(str(s["pageId"]), str(s["position"])) for s in editions if "position" in s}
    rows = [{**c, "review": notes.get(c["page_id"], "")} for c in local_table("coverage")
            if not c["score_ids"] and (c["page_id"], c["position"]) not in resolved]
    save("gaps.csv", rows, ["series", "page_id", "catalogue", "position", "section", "score_ids", "status", "url", "review"])
    print(len(rows), "remaining sections in the tracked series")


if __name__ == '__main__':
    additions = json.loads((DIRECTORY / "editions" / "manifest.json").read_text())["scores"]
    queue(additions)
    gaps(additions)
