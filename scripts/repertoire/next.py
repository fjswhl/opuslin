"""Read-only next batch for the Opuslin repertoire plan. Uses the repository snapshot."""
import argparse
from collections import Counter
import csv
from datetime import date
import json
import re

from database import DIRECTORY, local_table
from match import load_scores

REVIEW = DIRECTORY / "review"
# These are audits of an existing series, not new works or completed positions.
SERIES = [
    ("beethoven-sonatas", "贝多芬 32 首钢琴奏鸣曲", "按奏鸣曲编号核对整谱与乐章，再扩充分曲表"),
    ("chopin-nocturnes", "肖邦夜曲", "核对 Op.9 以外的作品号、遗作与重名版本"),
    ("mozart-sonatas", "莫扎特钢琴奏鸣曲", "按 K. 编号核对作品与各乐章，区分改编和片段"),
]
ACTIVE = {"进行中", "校订中", "待发布", "待验收"}
CLOSED = {"已验收", "已排除"}
HOLD = "暂缓"


def slot(row):
    return f"{row['page_id']}:{row['position']}"


def history():
    latest = {}
    with (REVIEW / "progress.tsv").open(encoding="utf-8-sig", newline="") as fp:
        rows = csv.DictReader(fp, delimiter="\t")
        if rows.fieldnames != ["date", "key", "state", "evidence", "next"]:
            raise ValueError("请检查 progress.tsv 表头和制表符")
        for row in rows:
            key = row["key"]
            if (None in row or not all(value and value.strip() for value in row.values())
                    or not re.fullmatch(r"(?:[1-9]\d*:[1-9]\d*|page:[1-9]\d*|series:[a-z0-9-]+)", key)
                    or row["state"] not in ACTIVE | CLOSED | {HOLD}):
                raise ValueError(f"请检查 progress.tsv 第 {rows.line_num} 行")
            current = date.fromisoformat(row["date"])
            if key in latest and date.fromisoformat(latest[key]["date"]) > current:
                raise ValueError(f"{key} 的记录未按日期追加")
            latest[key] = row
    return latest


def plan(limit):
    latest = history()
    parts = list(local_table("coverage"))
    gaps = list(local_table("review/gaps"))
    queue = list(local_table("review/queue"))
    editions = json.loads((DIRECTORY / "editions/manifest.json").read_text())["scores"]
    indexed = {s["score_id"] for s in local_table("pianora")}
    if indexed != {s["id"] for s in load_scores()}:
        raise ValueError("公开清单与 pianora.csv 不一致，请按 catalog/REPERTOIRE.md 重建对照表")
    filled = {f"{s['pageId']}:{s['position']}" for s in editions if 'position' in s}
    missing = {slot(r) for r in parts if not r["score_ids"]} - filled
    if missing != {slot(r) for r in gaps} or len(missing) != len(gaps):
        raise ValueError("分曲表与 gaps.csv 不一致，请运行 npm run catalog:works")
    # Tackle groups with few open positions first. Keep movements of each work together.
    remaining = Counter(r["page_id"] for r in gaps)
    order = {"2799": 0, "7983": 1, "1446": 2, "1407": 3, "1480": 4}
    gaps.sort(key=lambda r: (remaining[r["page_id"]], order.get(r["page_id"], 5),
                             r["series"], int(r["position"])))
    tasks = {}
    for r in gaps:
        tasks[slot(r)] = dict(stage="分曲", title=f"{r['series']} · {r['position']} {r['section']}",
                              action=r["review"] or "先查整谱和别名", url=r["url"])
    for name, title, action in SERIES:
        tasks[f"series:{name}"] = dict(stage="系列核对", title=title, action=action)
    # The queue is sorted by type, not editorial priority. Prefer known classical leads.
    priority = ["1081363", "7743", "651683", "607560"]
    queue.sort(key=lambda r: priority.index(r["page_id"]) if r["page_id"] in priority else len(priority))
    linked = {str(s["pageId"]) for s in editions}
    candidates = [r for r in queue if not r["edition_ids"] and r["page_id"] not in linked]
    for r in candidates:
        if r["page_id"] in remaining:
            continue  # A page-level candidate must not bypass a movement-specific check.
        tasks["page:" + r["page_id"]] = dict(
            stage="候选", title=f"{r['composer']} · {r['title']}",
            action=f"{r['step']} · 附件 {r['groups']} · {r['check'] or r['formats']}", url=r["url"])
    active, paused = [], []
    for key, row in latest.items():
        state = row["state"]
        if state in CLOSED and key in missing:
            raise ValueError(f"{key} 仍有缺口，核查进度与目录。暂缺合格版本时应记录为暂缓")
        # Publishing can remove a row from a generated CSV before playback is verified.
        task = tasks.pop(key, {})
        item = {**task, **row}
        if state in ACTIVE:
            active.append(item)
        elif state == HOLD:
            paused.append(item)
    pending = active + [dict(key=k, **v) for k, v in tasks.items()]
    counts = dict(positions=len(parts), gaps=len(gaps), candidatePages=len(candidates),
                  inProgress=len(active), paused=len(paused))
    return dict(counts=counts, batch=pending[:limit], paused=paused)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=2, help="最多给出多少个任务")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    if args.limit < 1:
        parser.error("--limit 必须大于零")
    try:
        result = plan(args.limit)
    except ValueError as error:
        parser.error(str(error))
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print("仓库快照 · {positions} 个重点位置，{gaps} 个缺口，{candidatePages} 个未接入候选页，"
              "{inProgress} 个在办，{paused} 个暂缓".format(**result["counts"]))
        for task in result["batch"]:
            print(f"\n{task['key']}  {task.get('state') or task['stage']}  {task.get('title', '')}")
            print("  " + (task.get("next") or task["action"]))
            if task.get("evidence"):
                print("  " + task["evidence"])
            if task.get("url"):
                print("  " + task["url"])
        if not result["batch"]:
            print("暂时没有可执行项，请复核暂缓原因和优先系列范围。")
        if result["paused"]:
            print("\n用 --json 查看暂缓原因和重新处理条件。")
