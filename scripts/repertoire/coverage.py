"""Audit selected series at section level. Keep unmatched sections explicit."""
import csv
import re
from collections import defaultdict, Counter

from beethoven import SONATAS
from cycles import ALBUM_POSITIONS, VOLUME_MEMBERS, MOZART, movements
from snapshot import DIRECTORY, read_table
from metadata import url

# Op. 9 through 62, then Op. 72 No. 1, B. 49 and B. 108 in recital order.
NOCTURNES = {"2312": 3, "2311": 3, "2305": 2, "2306": 2, "2307": 2, "2308": 2,
             "2309": 2, "2310": 2, "2313": 1, "3848": 1, "41792": 1}
SERIES = {
    "1283540": ("C.P.E. 巴赫 · D 大调键盘奏鸣曲 H.286", 3),
    "32360": ("莉莉·布朗热 · 三首钢琴小品", 3),
    "2331": ("肖邦 · 两首波洛奈兹 Op.40", 2),
    "2373": ("肖邦 · 三首圆舞曲 Op.64", 3),
    "1778": ("格里格 · 抒情小品第三册 Op.43", 6),
    "8342": ("麦克道威尔 · 林地素描 Op.51", 10),
    "22848": ("德沃夏克 · 幽默曲 Op.101", 8),
    **{pid: ("肖邦 · 夜曲", count) for pid, count in NOCTURNES.items()},
    "2362": ("肖邦 · 钢琴奏鸣曲", 4),
    "2363": ("肖邦 · 钢琴奏鸣曲", 4),
    "2364": ("肖邦 · 钢琴奏鸣曲", 4),
    "115348": ("肖邦 · 玛祖卡 B.16", 2),
    "2289": ("肖邦 · 玛祖卡 Op.7", 5),
    "2332": ("肖邦 · 波洛奈兹 Op.71", 3),
    "2626": ("肖邦 · 苏格兰舞曲 Op.72", 3),
    "1969": ("肖邦 · 练习曲 Op.10", 12),
    "1970": ("肖邦 · 练习曲 Op.25", 12),
    "2344": ("肖邦 · 前奏曲 Op.28", 24),
    # 81 catalogue positions. Étude retrouvée has no separate work page in this snapshot.
    **{pid: ("德彪西 · 独立钢琴作品", 1) for pid in (
        "9574", "2404", "10189", "7080", "2407", "11234", "4580", "9127", "6052",
        "651683", "34834", "9136", "9130", "10162", "5499", "7052", "7050", "424981",
    )},
    "2383": ("德彪西 · 两首阿拉伯风格曲", 2),
    "2397": ("德彪西 · 贝加马斯克组曲", 4),
    "449630": ("德彪西 · 被遗忘的意象", 3),
    "5501": ("德彪西 · 为钢琴而作", 3),
    "2408": ("德彪西 · 版画集", 3),
    "7652": ("德彪西 · 意象集 I", 3),
    "2391": ("德彪西 · 意象集 II", 3),
    "2387": ("德彪西 · 儿童园地", 6),
    "2389": ("德彪西 · 十二首练习曲", 12),
    "2394": ("德彪西 · 前奏曲 I", 12),
    "2396": ("德彪西 · 前奏曲 II", 12),
    **{str(pid): ("贝多芬 · " + title, count) for pid, (_, count, title) in SONATAS.items()},
    **{str(pid): ("莫扎特 · 钢琴奏鸣曲", 3) for pid in MOZART},
    "2062": ("舒伯特 · 即兴曲", 4),
    "2063": ("舒伯特 · 即兴曲", 4),
    "5664": ("拉赫玛尼诺夫 · 幻想小品 Op.3", 5),
    "2671": ("门德尔松 · 无词歌 Op.19b", 6),
    "2672": ("门德尔松 · 无词歌 Op.30", 6),
    "2673": ("门德尔松 · 无词歌 Op.38", 6),
    "2674": ("门德尔松 · 无词歌 Op.53", 6),
    "2675": ("门德尔松 · 无词歌 Op.62", 6),
    "2676": ("门德尔松 · 无词歌 Op.67", 6),
    "2677": ("门德尔松 · 无词歌 Op.85", 6),
    "2678": ("门德尔松 · 无词歌 Op.102", 6),
    "3410": ("勃拉姆斯 · 两首狂想曲 Op.79", 2),
    "2034": ("舒伯特 · A 大调钢琴奏鸣曲 D.664", 3),
    "2697": ("舒曼 · 三首浪漫曲 Op.28", 3),
    "2569": ("李斯特 · 帕格尼尼大练习曲 S.141", 6),
    "2716": ("柴可夫斯基 · 四季 Op.37a", 12),
    "2066": ("舒伯特 · 音乐瞬间 D.780", 6),
    "4652": ("勃拉姆斯 · 六首钢琴小品 Op.118", 6),
    "2017": ("拉赫玛尼诺夫 · 前奏曲", 10),
    "2018": ("拉赫玛尼诺夫 · 前奏曲", 13),
    "2010": ("拉赫玛尼诺夫 · 音乐瞬间 Op.16", 6),
    "4266": ("勃拉姆斯 · 叙事曲 Op.10", 4),
    "2567": ("李斯特 · 超技练习曲 S.139", 12),
    "9968": ("李斯特 · 旅行岁月第一册 S.160", 9),
    "9970": ("李斯特 · 旅行岁月第二册 S.161", 7),
    "11334": ("李斯特 · 威尼斯与那不勒斯 S.162", 3),
    "14018": ("李斯特 · B 小调钢琴奏鸣曲 S.178", 1),
    "2602": ("李斯特 · 梅菲斯特圆舞曲 S.514", 1),
    "2799": ("舒曼 · 童年情景 Op.15", 13),
    "7983": ("布格缪勒 · 25 首练习曲 Op.100", 25),
    "3340": ("贝多芬 · 七首小品 Op.33", 7),
    "3338": ("贝多芬 · 十一首小品 Op.119", 11),
    "3342": ("贝多芬 · 六首小品 Op.126", 6),
    "3722": ("穆索尔斯基 · 图画展览会", 16),
    "6617": ("克莱门蒂 · 六首小奏鸣曲 Op.36", 17),
    "180600": ("巴赫 · 六首小前奏曲 BWV 933–938", 6),
    "3267": ("巴赫 · 二部创意曲 BWV 772–786", 15),
    "3268": ("巴赫 · 三部创意曲 BWV 787–801", 15),
    "2982": ("巴赫 · 哥德堡变奏曲 BWV 988", 31),
    "9363": ("斯克里亚宾 · 二十四首前奏曲 Op.11", 24),
    "7375": ("斯克里亚宾 · 十二首练习曲 Op.8", 12),
    "7388": ("斯克里亚宾 · 八首练习曲 Op.42", 8),
    "2592": ("李斯特 · 安慰曲 S.172 定稿", 6),
    "2598": ("李斯特 · 爱之梦 S.541", 3),
    "10294": ("李斯特 · 两首音乐会练习曲 S.145", 2),
    "2187": ("舒曼 · 帕格尼尼随想曲练习 Op.3", 6),
    "2182": ("舒曼 · 帕格尼尼音乐会练习曲 Op.10", 6),
    "5510": ("拉赫玛尼诺夫 · 第二钢琴奏鸣曲 Op.36（1931 年版）", 3),
    "4215": ("萨蒂 · 三首裸体歌舞", 3),
    "7506": ("萨蒂 · 玄秘曲第 1–3 首", 3),
    "1081363": ("莫扎特 · D 大调快板 K.626b/16", 1),
    "7743": ("舒伯特 · C 小调稍快板 D.915", 1),
    "607560": ("克拉拉·舒曼 · 学生简易前奏曲", 2),
    "20227": ("斯克里亚宾 · 左手前奏曲与夜曲 Op.9", 2),
    "251292": ("巴赫 · 第一英国组曲 BWV 806", 10),
    "411511": ("巴赫 · 第二英国组曲 BWV 807", 7),
    "414618": ("巴赫 · 第三英国组曲 BWV 808", 7),
    "587952": ("巴赫 · 第四英国组曲 BWV 809", 7),
    "414602": ("巴赫 · 第五英国组曲 BWV 810", 7),
    "587962": ("巴赫 · 第六英国组曲 BWV 811", 8),
    "587994": ("巴赫 · 第一法国组曲 BWV 812", 6),
    "593317": ("巴赫 · 第二法国组曲 BWV 813", 6),
    "772457": ("巴赫 · 第三法国组曲 BWV 814", 7),
    "772456": ("巴赫 · 第四法国组曲 BWV 815", 7),
    "463781": ("巴赫 · 第五法国组曲 BWV 816", 7),
    "587996": ("巴赫 · 第六法国组曲 BWV 817", 8),
    "667897": ("巴赫 · 第一帕蒂塔 BWV 825", 6),
    "667909": ("巴赫 · 第三帕蒂塔 BWV 827", 7),
    "667915": ("巴赫 · 第四帕蒂塔 BWV 828", 7),
    "667918": ("巴赫 · 第五帕蒂塔 BWV 829", 7),
    "667919": ("巴赫 · 第六帕蒂塔 BWV 830（1725 六乐章版）", 6),
    "180532": ("巴赫 · 升 F 小调托卡塔 BWV 910", 1),
    "180548": ("巴赫 · E 小调托卡塔 BWV 914", 1),
    "2954": ("巴赫 · 意大利协奏曲 BWV 971", 3),
    "180601": ("巴赫 · 五首小前奏曲 BWV 939–943", 5),
    "478949": ("亨德尔 · 艾尔斯福德键盘曲集", 20),
    "481322": ("亨德尔 · 降 B 大调小奏鸣曲 HWV 585", 1),
    "116974": ("莫扎特 · G 大调吉格舞曲 K.574", 1),
    "116890": ("莫扎特 · F 大调小步舞曲 K.2", 1),
    "55775": ("莫扎特 · 《小星星》主题十二变奏曲 K.265", 1),
    "1869": ("莫扎特 · D 小调幻想曲 K.397", 1),
    "297841": ("莫扎特 · C 小调小葬礼进行曲 K.453a", 1),
    "12221": ("贝多芬 · F 大调六首变奏曲 Op.34", 1),
    "5827": ("贝多芬 · 英雄主题十五首变奏曲与赋格 Op.35", 1),
    "12224": ("贝多芬 · D 大调六首变奏曲 Op.76", 1),
    "12377": ("贝多芬 · G 小调幻想曲 Op.77", 1),
    "4426": ("贝多芬 · 迪亚贝利变奏曲 Op.120", 1),
    "5670": ("贝多芬 · 随想回旋曲《丢了一分钱的愤怒》Op.129", 1),
    "12227": ("贝多芬 · 德雷斯勒进行曲主题九首变奏曲 WoO 63", 1),
    "12251": ("贝多芬 · 瑞士民歌主题六首变奏曲 WoO 64", 1),
    "12253": ("贝多芬 · 《爱神降临》主题二十四首变奏曲 WoO 65", 1),
    "12259": ("贝多芬 · 九首变奏曲 WoO 69", 1),
    "12261": ("贝多芬 · 六首变奏曲 WoO 70", 1),
    "16885": ("贝多芬 · 俄罗斯舞曲十二变奏曲 WoO 71", 1),
    "5873": ("贝多芬 · 《天佑吾王》主题七首变奏曲 WoO 78", 1),
    "5830": ("贝多芬 · C 小调三十二首变奏曲 WoO 80", 1),
    "563072": ("克拉拉·舒曼 · 四首波兰舞曲 Op.1", 4),
    "982866": ("克拉拉·舒曼 · A 小调浪漫曲 WoO 28", 1),
    "3129": ("哈农 · 钢琴练指法（全 60 首）", 60),
    "8821": ("车尔尼 · 初步教程 Op.599", 100),
    "780817": ("库劳 · C 大调小奏鸣曲 Op.20 No.1", 3),
    "780819": ("库劳 · G 大调小奏鸣曲 Op.20 No.2", 3),
    "780821": ("库劳 · F 大调小奏鸣曲 Op.20 No.3", 3),
    "149059": ("迪亚贝利 · 28 首旋律练习曲 Op.149（四手联弹）", 28),
    "96125": ("贝多芬 · 两首小奏鸣曲 Anh.5", 4),
    "176677": ("车尔尼 · 流畅练习曲 Op.849", 30),
    "3452": ("车尔尼 · 速度练习曲 Op.299（全 40 首）", 40),
    "9953": ("车尔尼 · 手指灵巧练习曲 Op.740（全 50 首）", 50),
    "40483": ("莱蒙 · 儿童钢琴练习曲 Op.37（全 50 首）", 50),
    "227024": ("杜维诺伊 · 钢琴初级练习曲 Op.176（全 25 首）", 25),
    "116926": ("莫扎特 · D 大调回旋曲 K.485", 1),
    "31149": ("拜厄 · 钢琴基本教程 Op.101（全 109 首）", 109),
    "780827": ("库劳 · C 大调小奏鸣曲 Op.55 No.1", 2),
    "780830": ("库劳 · G 大调小奏鸣曲 Op.55 No.2", 3),
    "780832": ("库劳 · C 大调小奏鸣曲 Op.55 No.3", 2),
    "780834": ("库劳 · F 大调小奏鸣曲 Op.55 No.4", 3),
    "780842": ("库劳 · D 大调小奏鸣曲 Op.55 No.5", 2),
    "780849": ("库劳 · C 大调小奏鸣曲 Op.55 No.6", 2),
    "7428": ("萨蒂 · 三首高雅圆舞曲", 3),
    "179288": ("巴赫 · 半音阶幻想曲与赋格 BWV 903", 2),
    "44645": ("贝多芬 · 两首回旋曲 Op.51", 2),
    "7373": ("斯克里亚宾 · 三首小品 Op.2", 3),
    "20232": ("斯克里亚宾 · 六首前奏曲 Op.13", 6),
    "20234": ("斯克里亚宾 · 五首前奏曲 Op.15", 5),
    "4554": ("斯克里亚宾 · 五首前奏曲 Op.16", 5),
    "4654": ("勃拉姆斯 · 七首幻想曲 Op.116", 7),
    "4642": ("勃拉姆斯 · 三首间奏曲 Op.117", 3),
    "4666": ("勃拉姆斯 · 四首钢琴小品 Op.119", 4),
    "6512": ("勃拉姆斯 · 八首钢琴小品 Op.76", 8),
    "3793": ("阿尔贝尼兹 · 西班牙组曲 Op.47", 8),
    "23569": ("布格缪勒 · 18 首特征练习曲 Op.109", 18),
    "23567": ("布格缪勒 · 12 首辉煌旋律练习曲 Op.105", 12),
    "2930": ("舒曼 · 森林情景 Op.82", 9),
    "2829": ("舒曼 · 蝴蝶 Op.2", 12),
    "14563": ("格什温 · 三首钢琴前奏曲", 3),
    "22724": ("门德尔松 · 六首儿童小品 Op.72", 6),
    "2766": ("舒曼 · C 大调阿拉伯风格曲 Op.18", 1),
    "1776": ("格里格 · 抒情小品第一册 Op.12", 8),
    "1777": ("格里格 · 抒情小品第二册 Op.38", 8),
    "1779": ("格里格 · 抒情小品第四册 Op.47", 7),
    "1780": ("格里格 · 抒情小品第五册 Op.54", 6),
    "1781": ("格里格 · 抒情小品第六册 Op.57", 6),
    "1782": ("格里格 · 抒情小品第七册 Op.62", 6),
    "1783": ("格里格 · 抒情小品第八册 Op.65", 6),
    "1784": ("格里格 · 抒情小品第九册 Op.68", 6),
    "1785": ("格里格 · 抒情小品第十册 Op.71", 7),
    "22823": ("德沃夏克 · 剪影 Op.8", 12),
    "1703": ("海顿 · G 大调钢琴奏鸣曲 Hob.XVI:27", 3),
    "1704": ("海顿 · 降 E 大调钢琴奏鸣曲 Hob.XVI:28", 3),
    "1719": ("海顿 · G 大调钢琴奏鸣曲 Hob.XVI:39", 3),
    "1728": ("海顿 · C 大调钢琴奏鸣曲 Hob.XVI:48", 2),
    "17052": ("梅特纳 · 四首童话 Op.26", 4),
    "21270": ("梅特纳 · 四首童话 Op.34", 4),
    "21477": ("梅特纳 · 四首童话 Op.35", 4),
    "22005": ("梅特纳 · 三首童话 Op.42", 3),
    "50842": ("梅特纳 · 两首童话 Op.48", 2),
    "9626": ("J. C. 巴赫 · 六首键盘奏鸣曲 Op.5", 16),
    "9606": ("J. C. 巴赫 · 六首键盘奏鸣曲 Op.17", 13),
    "9506": ("W. F. 巴赫 · C 大调键盘奏鸣曲 F.1", 3),
    "9497": ("W. F. 巴赫 · D 大调键盘奏鸣曲 F.3", 3),
    "86693": ("舒伯特 · 流浪者幻想曲 D.760", 1),
    "3367": ("巴拉基列夫 · 伊斯拉美 Op.18", 1),
    "3208": ("普罗科菲耶夫 · D 小调托卡塔 Op.11", 1),
    "2707": ("舒曼 · 少年曲集 Op.68", 43),
    "19418": ("柴可夫斯基 · 儿童曲集 Op.39", 24),
    "1087323": ("普莱斯 · 洗衣妇的一天（早期版）", 4),
    "1380445": ("龙卡尔 · 20 首库埃卡舞曲", 20),
    "165508": ("杜塞克 · 六首简易奏鸣曲 Op. 46", 12),
}


def coverage():
    with (DIRECTORY / "positions.tsv").open() as fp:
        positions = {r["score_id"]: r["position"] for r in csv.DictReader(fp, delimiter="\t")}
    series = dict(SERIES)
    targets = {}
    for w in read_table("works"):
        pid = w["page_id"]
        if w["composer"] == "Bach, Johann Sebastian" and (bwv := re.search(r"\bBWV (\d+)$", w["title"])):
            n = int(bwv[1])
            if 846 <= n <= 893:
                series[pid] = ("巴赫 · 平均律 " + ("I" if n < 870 else "II"), 2)
        if pid in series:
            targets[pid] = w
    if len(targets) != 48 + len(SERIES):
        raise ValueError("Recheck the 48 WTC pairs and selected pages")
    parts = defaultdict(list)
    for row in movements():
        pid = row["page_id"]
        if pid in series:
            if scope := ALBUM_POSITIONS.get(int(pid)):
                pos = int(row["position"])
                if pos not in scope:
                    continue
                row["position"] = str(scope.index(pos) + 1)
            parts[pid].append(row)
    found = defaultdict(list)
    with (DIRECTORY / "pianora.csv").open(encoding="utf-8-sig") as fp:
        for row in csv.DictReader(fp):
            pid = row["page_id"]
            if member := VOLUME_MEMBERS.get(int(pid or 0)):
                volume, expected = member
                pid = str(volume)
                if positions.get(row["score_id"]) != str(expected):
                    raise ValueError(f"Check the individual page for {row['score_id']}")
            if pid not in series:
                continue
            sid = row["score_id"]
            if sid in positions:
                position = positions[sid]
                if position in ("whole", "excerpt"):
                    continue
            elif series[pid][1] == 1:
                position = "1"
            elif pid not in SERIES and re.search("fug|赋格", row["score"], re.I):
                position = "2"
            elif pid not in SERIES and re.search("pr[aæ]?el|前奏", row["score"], re.I):
                position = "1"
            elif m := re.search(r"No\.(\d+)$", row["evidence"]):
                position = m[1]
            else:
                raise ValueError(f"Review movement for {sid}")
            found[pid, position].append(sid)
    order = {pid: n for n, pid in enumerate(NOCTURNES)}
    order.update({str(pid): n for n, pid in enumerate(MOZART)})
    order.update({"2017": 1, "2018": 2})
    for pid in sorted(targets, key=lambda k: (series[k][0], order.get(k, 0), targets[k]["catalogue"])):
        w = targets[pid]
        if series[pid][1] == 1 and not parts[pid]:
            # A single work may have no separate movement listing.
            parts[pid].append(dict(position="1", title=w["title"]))
        if len(parts[pid]) != series[pid][1]:
            raise ValueError(f"Recheck the movement list on {pid}")
        for part in parts[pid]:
            ids = found.pop((pid, part["position"]), [])
            catalogue = MOZART[int(pid)][1].replace(" ", "") if int(pid) in MOZART else w["catalogue"].split(" ;")[0]
            if pid == "2592":
                catalogue = "S.172"
            yield dict(series=series[pid][0], page_id=pid, catalogue=catalogue,
                       position=part["position"], section=part["title"], score_ids=" | ".join(ids),
                       status="目录有谱" if ids else "未见单独谱目",
                       url=url(w["title"] + " (" + w["composer"] + ")"))
    if found:
        raise ValueError(f"Unknown movement positions: {found}")


if __name__ == "__main__":
    rows = list(coverage())
    print(Counter(r["status"] for r in rows))
    with (DIRECTORY / "coverage.csv").open("w", newline="", encoding="utf-8-sig") as fp:
        out = csv.DictWriter(fp, fieldnames=rows[0], lineterminator="\n")
        out.writeheader()
        out.writerows(rows)
