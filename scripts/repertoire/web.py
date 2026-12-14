"""Build the browser work index offline from the portable CSV snapshot."""
from collections import defaultdict
import gzip
import hashlib
import json
import re

from albums import build_albums
from beethoven import SONATAS
from database import DIRECTORY, local_table, mapping, read_table
from match import load_scores

# Page-level names and search synonyms. The displayed original title remains in the index.
NAMES = {
    449630: "被遗忘的意象", 5501: "为钢琴而作", 2408: "版画集",
    7652: "意象集 I", 2391: "意象集 II", 2389: "十二首练习曲",
    651683: "炉火映照的夜晚", 34834: "波希米亚舞曲", 9136: "舞曲 · 施蒂里亚塔兰泰拉",
    9130: "素描本的一页", 10162: "假面舞会", 5499: "欢乐岛",
    7052: "竞赛小品", 7050: "纪念册页", 424981: "悲歌",
    1458: "月光奏鸣曲", 2397: "贝加马斯克组曲", 14377: "致爱丽丝", 1480: "热情奏鸣曲",
    1410: "悲怆奏鸣曲", 1462: "暴风雨奏鸣曲", 1474: "华尔斯坦奏鸣曲", 1483: "告别奏鸣曲",
    2312: "夜曲 · Op. 9", 1969: "练习曲 · Op. 10", 1970: "练习曲 · Op. 25", 2344: "前奏曲 · Op. 28",
    2313: "E 小调第十九夜曲", 3848: "升 C 小调第二十夜曲", 41792: "C 小调第二十一夜曲",
    113759: "A 小调圆舞曲 · B. 150",
    2362: "第一钢琴奏鸣曲 · Op. 4", 2363: "第二钢琴奏鸣曲 · Op. 35", 2364: "第三钢琴奏鸣曲 · Op. 58",
    2289: "五首玛祖卡 · Op. 7", 2332: "三首波洛奈兹 · Op. 71", 2626: "三首苏格兰舞曲 · Op. 72",
    152708: "E 大调圆舞曲 · B. 44",
    6592: "《六人集》第六变奏 · B. 113",
    16011: "降 G 大调对舞曲 · B. 17",
    41966: "E 大调中板《纪念册页》 · B. 151（WN 56）",
    162187: "降 B 大调玛祖卡《沃沃夫斯卡》 · B. 73（WN 41）",
    143036: "降 E 大调圆舞曲《持续地》 · B. 133（WN 53）",
    28254: "降 A 大调前奏曲 · B. 86（WN 44）",
    45743: "降 B 大调波洛奈兹 · B. 3（WN 1）",
    45764: "降 A 大调波洛奈兹 · B. 5（WN 3）",
    199598: "降 A 大调玛祖卡 · B. 85（WN 45）",
    152738: "A 小调玛祖卡 · B. 134（Notre temps）",
    72018: "A 大调帕格尼尼的回忆 · B. 37（WN 16）",
    45768: "降 B 小调波洛奈兹 · B. 13（WN 10）",
    24486: "降 G 大调波洛奈兹 · B. 36（WN 35）",
    30273: "降 A 大调圆舞曲 · B. 21",
    115348: "两首玛祖卡 · B. 16", 113698: "侯爵加洛普舞曲 · WN 59", 15875: "降 B 大调如歌的小品 · B. 84",
    2261: "升 F 大调第二即兴曲 · Op. 36", 2333: "升 F 小调第五波洛奈兹 · Op. 44",
    2628: "A 大调音乐会快板 · Op. 46", 6593: "E 大调德国民歌变奏曲 · B. 14",
    3809: "平静的行板与华丽大波洛奈兹 · Op. 22",
    2394: "前奏曲 · 第一册", 2396: "前奏曲 · 第二册", 2799: "童年情景", 2982: "哥德堡变奏曲",
    2383: "两首阿拉伯风格曲", 4215: "三首裸体舞曲", 7983: "25 首简易进阶练习曲", 2716: "四季",
    3722: "图画展览会", 2387: "儿童园地", 7506: "玄秘曲", 1846: "第 11 钢琴奏鸣曲",
}
# These numbers refer to complete works, not positions within an opus.
ALIASES = {2313: "Nocturne No. 19", 3848: "Nocturne No. 20", 41792: "Nocturne No. 21"}
PART_NAMES = {
    2383: ["第一首", "第二首"],
    449630: ["缓板，忧郁而温柔", "卢浮宫的回忆", "《我们不再去森林》的几个侧面"],
    5501: ["前奏曲", "萨拉班德舞曲", "托卡塔"],
    2408: ["塔", "格拉纳达之夜", "雨中庭院"],
    7652: ["水中倒影", "向拉莫致敬", "运动"],
    2391: ["穿过树叶的钟声", "月落荒寺", "金鱼"],
    2387: ["格拉杜斯博士", "大象的摇篮曲", "给洋娃娃的小夜曲", "雪花飞舞", "小牧童", "木偶的步态舞"],
    2394: ["德尔斐的舞女", "帆", "原野上的风", "声音和香气在晚风中飘荡", "阿纳卡普里的山丘", "雪上足迹", "西风所见", "亚麻色头发的少女", "中断的小夜曲", "沉没的教堂", "帕克之舞", "游吟艺人"],
    2396: ["雾", "枯叶", "葡萄酒之门", "善舞的仙女", "石南花", "古怪的拉维纳将军", "月光下的露台", "水妖", "向匹克威克先生致敬", "古瓮", "交替三度", "焰火"],
    2389: ["五指练习", "三度", "四度", "六度", "八度", "八指练习", "半音阶", "装饰音", "重复音", "对比音响", "复合琶音", "和弦"],
    2362: ["第一乐章 · 庄严的快板", "第二乐章 · 小步舞曲", "第三乐章 · 小广板", "第四乐章 · 终曲，急板"],
    2363: ["第一乐章 · 庄板转倍速", "第二乐章 · 谐谑曲", "第三乐章 · 葬礼进行曲", "第四乐章 · 终曲，急板"],
    2364: ["第一乐章 · 庄严的快板", "第二乐章 · 谐谑曲", "第三乐章 · 广板", "第四乐章 · 终曲，不太快的急板"],
    115348: ["第一首 · G 大调（WN 8）", "第二首 · 降 B 大调（WN 7）"],
    2289: ["第一首 · 降 B 大调", "第二首 · A 小调", "第三首 · F 小调", "第四首 · 降 A 大调", "第五首 · C 大调"],
    2332: ["第一首 · D 小调", "第二首 · 降 B 大调", "第三首 · F 小调"],
    2626: ["第一苏格兰舞曲 · D 大调", "第二苏格兰舞曲 · G 大调", "第三苏格兰舞曲 · 降 D 大调"],
    2312: ["降 B 小调第一夜曲", "降 E 大调第二夜曲", "B 大调第三夜曲"],
    2311: ["F 大调第四夜曲", "升 F 大调第五夜曲", "G 小调第六夜曲"],
    2305: ["升 C 小调第七夜曲", "降 D 大调第八夜曲"],
    2306: ["B 大调第九夜曲", "降 A 大调第十夜曲"],
    2307: ["G 小调第十一夜曲", "G 大调第十二夜曲"],
    2308: ["C 小调第十三夜曲", "升 F 小调第十四夜曲"],
    2309: ["F 小调第十五夜曲", "降 E 大调第十六夜曲"],
    2310: ["B 大调第十七夜曲", "E 大调第十八夜曲"],
    2397: ["前奏曲", "小步舞曲", "月光", "帕斯皮耶舞曲"],
    1458: ["第一乐章 · 持续的柔板", "第二乐章 · 小快板", "第三乐章 · 激动的急板"],
}
MORE_PARTS = {14377: ["beethoven_fur_elise"]}
FEATURED = [1458, 2397, 2312, 786915, 2799, 14377, 2394, 7983, 2344, 533917, 1480, 2383]


def build():
    snapshot = json.loads((DIRECTORY / "sources.json").read_text())
    for table, expected in snapshot["sha256"].items():
        if hashlib.sha256((DIRECTORY / (table + ".csv.gz")).read_bytes()).hexdigest() != expected:
            raise ValueError(f"Snapshot mismatch in {table}")
    authors = mapping("composer-zh")
    groups = mapping("categories")
    rows = {s["id"]: s for s in load_scores()}
    local = defaultdict(list)
    for item in local_table("pianora"):
        # Never bind a name-only guess or a multi-match to the player.
        if item["basis"] in ("曲集对照", "编号关联", "逐条对照"):
            local[int(item["page_id"])].append(item["score_id"])
    whole = {sid for sid, position in mapping("positions").items() if position == "whole"}
    positions = defaultdict(dict)
    for row in local_table("coverage"):
        positions[int(row["page_id"])][int(row["position"])] = row["score_ids"].split(" | ") if row["score_ids"] else []
    for pid, ids in MORE_PARTS.items():
        positions[pid] = {i: [sid] for i, sid in enumerate(ids, 1)}
    editions = DIRECTORY / "editions"
    for s in json.loads((editions / "manifest.json").read_text())["scores"]:
        pid, sid = s["pageId"], s["id"]
        if not all(s.get(k) for k in ("sourceUrl", "transcriber", "license", "licenseUrl", "changes")):
            raise ValueError(f"Missing edition provenance for {sid}")
        if not re.fullmatch(r"[a-zA-Z0-9_-]+\.ly", s["file"]):
            raise ValueError(f"Invalid bundled LilyPond filename for {sid}")
        if sid in rows or hashlib.sha256((editions / s["file"]).read_bytes()).hexdigest() != s["sha256"]:
            raise ValueError(f"Invalid edition {sid}")
        rows[sid] = s
        local[pid].append(sid)
        if "position" in s:
            positions[pid][s["position"]].append(sid)
    sections = defaultdict(list)
    for row in read_table("sections"):
        sections[int(row["page_id"])].append(row["title"])
    works = []
    for w in read_table("works"):
        pid = int(w["page_id"])
        titles = sections.get(pid, [])
        zh = NAMES.get(pid, "")
        alias = ALIASES.get(pid)
        if pid in SONATAS:
            number, _, name = SONATAS[pid]
            zh = zh or name
            alias = f"{name} · Piano Sonata No. {number}"
        if w["composer"] == "Bach, Johann Sebastian" and (m := re.search(r"BWV (\d+)$", w["title"])):
            number = int(m[1])
            if 846 <= number <= 893:
                zh = f"平均律 · 前奏曲与赋格 BWV {number}"
        part_ids = positions.get(pid, {})
        if not titles and list(part_ids) == [1]:
            titles = [w["title"]]
        if part_ids and (sorted(part_ids) != list(range(1,len(titles)+1)) or
                         set(local[pid]) - whole != {s for ids in part_ids.values() for s in ids}):
            raise ValueError(f"Recheck movement links on {pid}")
        full = [sid for sid in local.get(pid, []) if sid in whole]
        if full and (not part_ids or any(s in full for ids in part_ids.values() for s in ids)):
            raise ValueError(f"Check complete score mapping on {pid}")
        scores = [[sid, rows[sid]["name"], rows[sid].get("nameEn", "")] for sid in local.get(pid, [])]
        categories = list(dict.fromkeys(groups[g] for g in w["categories"].split(" | ")))
        categories.sort(key=lambda group: '改编' in group)
        works.append(dict(id=pid, author=w["composer"], zh=authors.get(w["composer"], ""),
                          title=w["title"], cn=zh, opus=w["catalogue"], key=w["key"],
                          style=w["style"], year=w["composed"],
                          aliases=" · ".join(filter(None, (w["aliases"], alias))),
                          groups=categories, parts=titles, partNames=PART_NAMES.get(pid, []),
                          links=[part_ids[i] for i in sorted(part_ids)], scores=scores))
        if full:
            works[-1]["whole"] = full
    if whole != {s for w in works for s in w.get("whole", [])}:
        raise ValueError("Unlinked whole scores")
    works.sort(key=lambda w: (FEATURED.index(w["id"]) if w["id"] in FEATURED else len(FEATURED),
                              not bool(w["scores"]), w["author"], w["title"]))
    ids = {w["id"] for w in works}
    if len(works) != len(ids) or len(ids) != snapshot["totals"]["works"]:
        raise ValueError("Missing or duplicate work pages")
    if not (set(local) | set(positions)).issubset(ids):
        raise ValueError("Stale work associations")
    build_albums(works, rows)
    result = DIRECTORY / "index.json.gz"
    payload = gzip.compress(json.dumps(works, ensure_ascii=False, separators=(",", ":")).encode(), compresslevel=6, mtime=0)
    if not result.exists() or result.read_bytes() != payload:
        result.write_bytes(payload)
    linked = sum(bool(w["scores"]) for w in works)
    scores = sum(len(w["scores"]) for w in works)
    print(f"Indexed {len(works)} work pages, {linked} pages with {scores} linked scores, {len(payload):,} bytes")


if __name__ == "__main__":
    build()
