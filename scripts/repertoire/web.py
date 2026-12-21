"""Build the browser work index offline from the portable CSV snapshot."""
from collections import defaultdict
import gzip
import hashlib
import json
import math
import re

from albums import SCORE_TITLES, build_albums, edition_label
from beethoven import SONATAS
from cycles import ALBUM_POSITIONS, VOLUME_PAGES, MOZART, movements
from database import DIRECTORY, local_table, mapping, read_table
from match import load_scores

# Page-level names and search synonyms. The displayed original title remains in the index.
NAMES = {
    2576: "夜之幽灵 · M. 55", 4975: "库普兰之墓 · M. 68", 4841: "小奏鸣曲 · M. 40",
    1283540: "D 大调键盘奏鸣曲 · H. 286", 32360: "三首钢琴小品",
    192896: "音乐风俗画 · Op. 14", 505972: "童年情景 · Op. 202",
    6766: "两首旋律 · Op. 3", 131397: "银波 · Op. 39",
    2331: "两首波洛奈兹 · Op. 40", 2334: "英雄波兰舞曲 · Op. 53", 2373: "三首圆舞曲 · Op. 64",
    1778: "抒情小品第三册 · Op. 43", 1783: "抒情小品第八册 · Op. 65",
    8342: "林地素描 · Op. 51", 22848: "八首幽默曲 · Op. 101",
    55775: "小星星变奏曲 · K. 265",
    149036: "纪念册页",
    165508: "六首简易奏鸣曲 · Op. 46",
    496104: "降 E 大调钢琴小品 · WAB 119",
    586215: "C大调幻想曲 · H. 291",
    652262: "逆行和声",
    696232: "施蒂里亚舞曲 · WAB 122",
    876037: "遐想曲",
    1011708: "阿波罗进行曲",
    20644: "密西西比拉格",
    23981: "晚会波尔卡",
    715810: "新奥尔良布鲁斯",
    1037497: "独立精神进行曲",
    1672858: "亲和进行曲",
    1380445: "玻利维亚民族音乐 · 20 首库埃卡舞曲",
    1087323: "洗衣妇的一天 · 四首小品（早期版）",
    6699: "无花果叶拉格",
    6700: "枫叶拉格",
    6701: "演艺人",
    7615: "原创拉格",
    10782: "磁力拉格",
    13253: "蜜桃拉格",
    13254: "向日葵慢舞",
    13255: "轻松的赢家",
    13256: "阿拉巴马的微风",
    13257: "精英切分音",
    13259: "紧张的生活",
    13260: "拉格泰姆舞曲（钢琴版）",
    13261: "有好戏看",
    13262: "垂柳",
    13263: "棕榈叶拉格",
    13264: "梧桐树",
    13265: "宠儿",
    13266: "菊花",
    13267: "瀑布",
    13269: "贝蒂娜 · 音乐会圆舞曲",
    13270: "莉奥拉",
    13271: "尤金妮娅",
    13273: "无与伦比",
    13274: "剑兰拉格",
    13275: "探照灯拉格",
    13277: "玫瑰叶拉格",
    13278: "天芥菜花束",
    13279: "甘蔗",
    13281: "菠萝拉格",
    13282: "华尔街拉格",
    13283: "欢乐时光圆舞曲",
    13284: "慰藉 · 墨西哥小夜曲",
    13285: "乡村俱乐部",
    13286: "悦耳之声",
    13287: "典范拉格",
    13288: "停步拉格",
    13289: "幸福拉格",
    13290: "新拉格（修订版）",
    13291: "命运拉格",
    13292: "沉思拉格",
    13293: "克拉什大碰撞进行曲",
    13294: "联合进行曲",
    13295: "和声俱乐部圆舞曲",
    13296: "奥古斯坦俱乐部圆舞曲",
    13297: "庄严进行曲",
    13298: "宾克斯圆舞曲",
    13299: "玫瑰花蕾进行曲",
    13300: "安托瓦内特",
    13301: "拉格泰姆教程（六首练习）",
    13302: "克利奥法",
    205387: "斯怀普西蛋糕步舞曲",
    434481: "百合女王",
    2707: "少年曲集 · Op. 68", 19418: "儿童曲集 · Op. 39",
    1081363: "D 大调快板 · K. 626b/16", 7743: "C 小调稍快板 · D. 915",
    607560: "学生简易前奏曲", 20227: "左手前奏曲与夜曲 · Op. 9",
    411511: "第二英国组曲 · BWV 807", 667909: "第三帕蒂塔 · BWV 827",
    7428: "三首高雅圆舞曲", 179288: "半音阶幻想曲与赋格 · BWV 903",
    44645: "两首回旋曲 · Op. 51", 7373: "三首小品 · Op. 2",
    20232: "六首前奏曲 · Op. 13", 20234: "五首前奏曲 · Op. 15", 4554: "五首前奏曲 · Op. 16",
    4654: "七首幻想曲 · Op. 116", 1776: "抒情小品第一册 · Op. 12",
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
    3722: "图画展览会", 2387: "儿童园地", 7506: "玄秘曲",
    2062: "四首即兴曲 · D. 899", 2063: "四首即兴曲 · D. 935",
    5664: "幻想小品 · Op. 3", 2017: "十首前奏曲 · Op. 23", 2018: "十三首前奏曲 · Op. 32",
    2010: "音乐瞬间 · Op. 16", 4266: "四首叙事曲 · Op. 10", 2567: "超技练习曲 · S. 139",
    2671: "无词歌第一册 · Op. 19b",
    2672: "无词歌第二册 · Op. 30",
    2673: "无词歌第三册 · Op. 38",
    2674: "无词歌第四册 · Op. 53",
    2675: "无词歌第五册 · Op. 62",
    2676: "无词歌第六册 · Op. 67",
    2677: "无词歌第七册 · Op. 85",
    2678: "无词歌第八册 · Op. 102",
    3410: "两首狂想曲 · Op. 79", 2034: "A 大调钢琴奏鸣曲 · D. 664",
    2697: "三首浪漫曲 · Op. 28", 2569: "帕格尼尼大练习曲 · S. 141",
    2066: "音乐瞬间 · D. 780", 4652: "六首钢琴小品 · Op. 118",
    3340: "七首小品 · Op. 33", 3338: "十一首小品 · Op. 119", 3342: "六首小品 · Op. 126",
    6617: "六首小奏鸣曲 · Op. 36", 180600: "六首小前奏曲 · BWV 933–938",
    3267: "二部创意曲 · BWV 772–786", 3268: "三部创意曲 · BWV 787–801",
    738107: "二部与三部创意曲 · BWV 772–801",
    9363: "二十四首前奏曲 · Op. 11", 7375: "十二首练习曲 · Op. 8", 7388: "八首练习曲 · Op. 42",
    2592: "安慰曲 · S. 171a 与 S. 172", 2598: "爱之梦 · S. 541", 10294: "两首音乐会练习曲 · S. 145",
    9968: "旅行岁月第一册 · S. 160", 9970: "旅行岁月第二册 · S. 161",
    11334: "威尼斯与那不勒斯 · S. 162", 14018: "B 小调钢琴奏鸣曲 · S. 178",
    2602: "梅菲斯特圆舞曲第一号 · S. 514",
    2187: "帕格尼尼随想曲练习 · Op. 3", 2182: "帕格尼尼音乐会练习曲 · Op. 10",
    5510: "第二钢琴奏鸣曲 · Op. 36",
    1777: "抒情小品第二册 · Op. 38",
    1779: "抒情小品第四册 · Op. 47",
    1780: "抒情小品第五册 · Op. 54",
    1781: "抒情小品第六册 · Op. 57",
    1782: "抒情小品第七册 · Op. 62",
    1784: "抒情小品第九册 · Op. 68",
    1785: "抒情小品第十册 · Op. 71",
    22823: "剪影 · Op. 8",
    1703: "G 大调钢琴奏鸣曲 · Hob. XVI:27",
    1704: "降 E 大调钢琴奏鸣曲 · Hob. XVI:28",
    1719: "G 大调钢琴奏鸣曲 · Hob. XVI:39",
    1728: "C 大调钢琴奏鸣曲 · Hob. XVI:48",
    17052: "四首童话 · Op. 26",
    21270: "四首童话 · Op. 34",
    21477: "四首童话 · Op. 35",
    22005: "三首童话 · Op. 42",
    50842: "两首童话 · Op. 48",
    9626: "六首键盘奏鸣曲 · Op. 5",
    9606: "六首键盘奏鸣曲 · Op. 17",
    9506: "C 大调键盘奏鸣曲 · F. 1",
    9497: "D 大调键盘奏鸣曲 · F. 3",
    86693: "流浪者幻想曲 · D. 760",
    3367: "伊斯拉美 · Op. 18",
    3208: "D 小调托卡塔 · Op. 11",
    251292: "英国组曲第 1 号 · BWV 806",
    414618: "英国组曲第 3 号 · BWV 808",
    587952: "英国组曲第 4 号 · BWV 809",
    414602: "英国组曲第 5 号 · BWV 810",
    587962: "英国组曲第 6 号 · BWV 811",
    587994: "法国组曲第 1 号 · BWV 812",
    593317: "法国组曲第 2 号 · BWV 813",
    772457: "法国组曲第 3 号 · BWV 814",
    772456: "法国组曲第 4 号 · BWV 815",
    463781: "法国组曲第 5 号 · BWV 816",
    587996: "法国组曲第 6 号 · BWV 817",
    667897: "帕蒂塔第 1 号 · BWV 825",
    667915: "帕蒂塔第 4 号 · BWV 828",
    667918: "帕蒂塔第 5 号 · BWV 829",
    2954: "意大利协奏曲 · BWV 971",
    180601: "五首小前奏曲 · BWV 939–943",
    3129: "哈农钢琴练指法",
    780817: "C 大调小奏鸣曲 · Op. 20 No. 1",
    149059: "28 首旋律练习曲 · Op. 149",
    6107: "安娜·玛格达莱娜的音乐笔记",
    301725: "F 大调小步舞曲 · BWV Anh. 113",
    357193: "G 大调小步舞曲 · BWV Anh. 114",
    357199: "G 小调小步舞曲 · BWV Anh. 115",
    1363520: "G 大调小步舞曲 · BWV Anh. 116",
    1363524: "F 大调波罗乃兹 · BWV Anh. 117b",
    195456: "降 B 大调小步舞曲 · BWV Anh. 118",
    1017997: "G 小调波罗乃兹 · BWV Anh. 119",
    301733: "A 小调小步舞曲 · BWV Anh. 120",
    1365013: "C 小调小步舞曲 · BWV Anh. 121",
    301429: "D 大调缪塞特舞曲 · BWV Anh. 126",
    326997: "降 E 大调进行曲 · BWV Anh. 127",
    315906: "D 小调波罗乃兹 · BWV Anh. 128",
    301403: "F 大调咏叹调 · BWV Anh. 131",
}
# These numbers refer to complete works, not positions within an opus.
ALIASES = {
    2671: "无词歌 · 無詞歌 · 无言歌 · 无词歌第一册 · Songs Without Words · Lieder ohne Worte · Op. 19",
    2672: "无词歌 · 無詞歌 · 无言歌 · 无词歌第二册 · Songs Without Words · Lieder ohne Worte · Op. 30",
    2673: "无词歌 · 無詞歌 · 无言歌 · 无词歌第三册 · Songs Without Words · Lieder ohne Worte · Op. 38",
    2674: "无词歌 · 無詞歌 · 无言歌 · 无词歌第四册 · Songs Without Words · Lieder ohne Worte · Op. 53",
    2675: "无词歌 · 無詞歌 · 无言歌 · 无词歌第五册 · Songs Without Words · Lieder ohne Worte · Op. 62",
    2676: "无词歌 · 無詞歌 · 无言歌 · 无词歌第六册 · Songs Without Words · Lieder ohne Worte · Op. 67",
    2677: "无词歌 · 無詞歌 · 无言歌 · 无词歌第七册 · Songs Without Words · Lieder ohne Worte · Op. 85",
    2678: "无词歌 · 無詞歌 · 无言歌 · 无词歌第八册 · Songs Without Words · Lieder ohne Worte · Op. 102",
    2576: "夜之加斯帕尔 · 夜之加斯帕 · 夜之精灵 · 夜之幽靈 · 夜之幻影",
    9968: "Années de pèlerinage I · 旅行岁月第一册 · 瑞士组曲 · S.160",
    9970: "Années de pèlerinage II · 旅行岁月第二册 · 意大利组曲 · S.161",
    11334: "Venezia e Napoli · 威尼斯与那不勒斯 · S.162",
    14018: "Liszt Sonata · B minor Sonata · 李斯特钢琴奏鸣曲 · S.178",
    2602: "Mephisto Waltz · 梅菲斯特圆舞曲 · S.514",
    4975: "库普兰的坟墓 · 库普兰的墓 · 顾普兰之墓 · 庫普蘭之墓 · 向库普兰致敬",
    4841: "小奏鳴曲 · 升F小调小奏鸣曲 · Sonatina in F sharp minor",
    1283540: "CPE Bach · H286 · 巴赫 · D 大调奏鸣曲",
    32360: "Trois morceaux · 莉莉布朗热 · 莉莉·布朗热 · 莉莉·布朗杰",
    192896: "Albert Ellmenreich · 艾尔门赖希 · 埃尔门莱希",
    505972: "Theodor Oesten · 奥斯汀 · Kinderszenen",
    6766: "Anton Rubinstein · 安东鲁宾斯坦 · 卢宾斯坦",
    131397: "银波变奏曲 · 威曼 · 怀曼 · Addison P. Wyman",
    22848: "Dvorak · Humoresques · 德沃夏克幽默曲",
    149036: "Arnold Mendelssohn · 阿诺德·门德尔松 · 纪念册的一页",
    165508: "Jan Ladislav Dussek · 杜塞克 · 杜西克 · Six Easy Sonatas · Six sonates faciles · C. 17–22 · Op.46",
    496104: "Anton Bruckner · 降E大调钢琴小品 · WAB119",
    586215: "C. P. E. Bach · CPE Bach · 巴赫 · Fantasia II · Wq 61/6 · Wq 61:6 · H291",
    652262: "Antoine Reicha · Anton Reicha · 安东·赖歇 · 雷哈 · 雷恰 · Musical palindrome · 音乐回文 · 回文曲",
    696232: "Steiermaerker · Steiermarker · WAB122 · 施泰尔马克舞曲",
    876037: "Ferdinand Hiller · 1838 · Milano · Reverie in A minor · IFH 161",
    1011708: "Josephine Lang · 约瑟芬·朗 · Apollo Marsch · Schiller",
    20644: "William H. Krell · Mississippi Rag · Two-Step · 密西西比河拉格",
    23981: "Stephen C. Foster · Soirée Polka · 舞会波尔卡",
    715810: "Jelly Roll Morton · 杰利·罗尔·莫顿 · 新奥尔良蓝调",
    1037497: "Abe Holzmann · 阿贝·霍尔茨曼 · Military March and Two-Step",
    1672858: "Abe Holzmann · 阿贝·霍尔茨曼 · 亲和力进行曲",
    1380445: "20 Cuecas para piano · Simeón Roncal · 西梅翁·龙卡尔 · 库埃卡 · 奎卡舞曲 · 玻利维亚民族音乐",
    6700: "Maple Leaf Rag · 枫叶拉格泰姆",
    6701: "The Entertainer · 娱乐家",
    13254: "Sun Flower Slow Drag · Scott Hayden · 斯科特·海登",
    13260: "Ragtime Dance · 1906",
    13261: "Scott Hayden · 斯科特·海登",
    13278: "Louis Chauvin · 路易斯·肖万",
    13283: "Pleasant Moments · 欢乐时光",
    13284: "Solace · 墨西哥小夜曲",
    13288: "Stop-Time Rag",
    13289: "Scott Hayden · 斯科特·海登",
    13290: "New Rag · Scott Joplin’s New Rag",
    13291: "Scott Hayden · 斯科特·海登",
    13293: "Great Crush Collision March · 火车大碰撞",
    13299: "The Rosebud March",
    13301: "School of Ragtime · 拉格泰姆学校 · 六首练习",
    205387: "Swipesy · Cake Walk · Arthur Marshall · 阿瑟·马歇尔",
    434481: "Arthur Marshall · 阿瑟·马歇尔",
    1087323: "Florence B. Price · 弗洛伦斯·普莱斯 · 洗衣女的一天 · 洗衣妇的一天剪影 · IFP 13",
    2707: "Album for the Young · 青少年曲集 · 少年钢琴曲集",
    19418: "Children’s Album · 儿童钢琴曲集",
    2313: "Nocturne No. 19", 3848: "Nocturne No. 20", 41792: "Nocturne No. 21",
    1777: "抒情小品 · 抒情小品第二册 · Lyric Pieces Book II · Op. 38 · 格里格",
    1779: "抒情小品 · 抒情小品第四册 · Lyric Pieces Book IV · Op. 47 · 格里格",
    1780: "抒情小品 · 抒情小品第五册 · Lyric Pieces Book V · Op. 54 · 侏儒进行曲 · 格里格",
    1781: "抒情小品 · 抒情小品第六册 · Lyric Pieces Book VI · Op. 57 · 格里格",
    1782: "抒情小品 · 抒情小品第七册 · Lyric Pieces Book VII · Op. 62 · 格里格",
    1783: "抒情小品 · 抒情小品第八册 · Lyric Pieces Book VIII · Op. 65 · 特罗尔豪根的婚礼日 · 格里格",
    1784: "抒情小品 · 抒情小品第九册 · Lyric Pieces Book IX · Op. 68 · 格里格",
    1785: "抒情小品 · 抒情小品第十册 · Lyric Pieces Book X · Op. 71 · 格里格",
    22823: "Silhouettes · 德沃夏克剪影 · Op. 8 · B. 98",
    1703: "Haydn Sonata · 海顿 G 大调奏鸣曲 · Hob.XVI:27 · L. 42",
    1704: "Haydn Sonata · 海顿 降E大调奏鸣曲 · Hob.XVI:28 · L. 43",
    1719: "Haydn Sonata · 海顿 G 大调奏鸣曲 · Hob.XVI:39 · L. 52",
    1728: "Haydn Sonata · 海顿 C 大调奏鸣曲 · Hob.XVI:48 · L. 58",
    17052: "Medtner Skazki · 梅特纳童话 · Fairy Tales Op. 26",
    21270: "Medtner Skazki · 梅特纳童话 · 魔琴 · 森林精灵 · Fairy Tales Op. 34",
    21477: "Medtner Skazki · 梅特纳童话 · Fairy Tales Op. 35",
    22005: "Medtner Skazki · 梅特纳童话 · 俄罗斯童话 · Russian Tale · Fairy Tales Op. 42",
    50842: "Medtner Skazki · 梅特纳童话 · 舞蹈童话 · 精灵童话 · Fairy Tales Op. 48",
    9626: "J. C. Bach · 约翰·克里斯蒂安·巴赫 · 六首键盘奏鸣曲 Op. 5 · W.A 1–6",
    9606: "J. C. Bach · 约翰·克里斯蒂安·巴赫 · 六首键盘奏鸣曲 Op. 17 · W.A 7–12",
    9506: "W. F. Bach · 威廉·弗里德曼·巴赫 · C 大调奏鸣曲 F. 1",
    9497: "W. F. Bach · 威廉·弗里德曼·巴赫 · D 大调奏鸣曲 F. 3",
    86693: "Wanderer Fantasy · Wandererfantasie · 流浪者幻想曲 · Op. 15 · D.760",
    3367: "Islamey · 伊斯拉美 · 伊斯拉梅 · 东方幻想曲 · Oriental Fantasy · Op.18 · Balakirev",
    3208: "Prokofiev Toccata · 普罗科菲耶夫托卡塔 · 普罗高菲夫触技曲 · Op.11",
    251292: "英国组曲 · 巴赫英国组曲第1号 · English Suite No. 1 · BWV806",
    414618: "英国组曲 · 巴赫英国组曲第3号 · English Suite No. 3 · BWV808",
    587952: "英国组曲 · 巴赫英国组曲第4号 · English Suite No. 4 · BWV809",
    414602: "英国组曲 · 巴赫英国组曲第5号 · English Suite No. 5 · BWV810",
    587962: "英国组曲 · 巴赫英国组曲第6号 · English Suite No. 6 · BWV811",
    587994: "法国组曲 · 巴赫法国组曲第1号 · French Suite No. 1 · BWV812",
    593317: "法国组曲 · 巴赫法国组曲第2号 · French Suite No. 2 · BWV813",
    772457: "法国组曲 · 巴赫法国组曲第3号 · French Suite No. 3 · BWV814",
    772456: "法国组曲 · 巴赫法国组曲第4号 · French Suite No. 4 · BWV815",
    463781: "法国组曲 · 巴赫法国组曲第5号 · French Suite No. 5 · BWV816",
    587996: "法国组曲 · 巴赫法国组曲第6号 · French Suite No. 6 · BWV817",
    667897: "帕蒂塔 · 古组曲 · 巴赫第一帕蒂塔 · Partita No. 1 · BWV825 · 考级 · ABRSM · RCM",
    667915: "帕蒂塔 · 古组曲 · 巴赫第四帕蒂塔 · Partita No. 4 · BWV828 · 考级 · ABRSM · RCM",
    667918: "帕蒂塔 · 古组曲 · 巴赫第五帕蒂塔 · Partita No. 5 · BWV829 · 考级 · ABRSM · RCM",
    2954: "意大利协奏曲 · Italian Concerto · BWV971 · 考级 · 音协 · 央音 · 上音 · ABRSM · RCM",
    180601: "小前奏曲与赋格 · 五首小前奏曲 · 巴赫初级 · Little Preludes · BWV939–943 · 考级 · 音协 · 央音 · ABRSM · RCM",
    3129: "哈农 · 哈农练指法 · Hanon · Virtuoso Pianist · 基本功 · 考级 · 音协 · 央音 · 上音 · RCM",
    780817: "小奏鸣曲集 · 库劳小奏鸣曲 · Kuhlau Sonatina · Op.20 No.1 · 考级 · 音协 · 央音 · 上音 · ABRSM · RCM",
    149059: "迪亚贝利 · 旋律练习曲 · 四手联弹 · Diabelli Op.149 · 考级 · 启蒙",
    6107: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · 佩措尔德 · Petzold · G 大调小步舞曲 · G 小调小步舞曲 · BWV Anh. 114 · BWV Anh. 115 · BWV Anh. 127 · BWV Anh. 131 · 考级 · 音协 · 央音 · 上音 · ABRSM · RCM",
    357193: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · 小步舞曲 · Petzold · 佩措尔德 · BWV Anh. 114 · 考级 · 音协 · 央音 · ABRSM · RCM",
    357199: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · 小步舞曲 · Petzold · 佩措尔德 · BWV Anh. 115 · 考级 · ABRSM · RCM",
    301429: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · 缪塞特 · 风笛舞曲 · Musette · BWV Anh. 126 · 考级 · 音协 · 央音 · ABRSM · RCM",
    301725: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · BWV Anh. 113 · 考级",
    1363520: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · BWV Anh. 116 · 考级",
    1363524: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · BWV Anh. 117b · 考级",
    195456: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · BWV Anh. 118 · 考级",
    1017997: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · BWV Anh. 119 · 考级",
    301733: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · BWV Anh. 120 · 考级",
    1365013: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · BWV Anh. 121 · 考级",
    326997: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · BWV Anh. 127 · 考级",
    315906: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · BWV Anh. 128 · 考级",
    301403: "安娜·玛格达莱娜笔记 · 巴赫初级钢琴曲集 · BWV Anh. 131 · 考级",
}
PART_NAMES = {
    2576: ["水妖", "绞刑架", "斯卡博"],
    4975: ["前奏曲", "赋格", "福拉纳舞曲", "里戈东舞曲", "小步舞曲", "托卡塔"],
    4841: ["中板", "小步舞曲速度", "活跃的快板"],
    1283540: ["很快的快板", "小快板", "极急板"],
    32360: ["古老的花园", "明亮的花园", "行列"],
    192896: ["狩猎行列", "悲痛与慰藉", "群蝶飞舞", "纺织歌", "萨瓦舞曲", "葬礼进行曲"],
    505972: ["山羊邮车", "荡秋千", "受惊的守夜人", "洋娃娃的梦和醒", "森林的悄悄话", "蒂罗尔小姑娘"],
    6766: ["F 大调旋律", "行板"],
    22848: ["降 E 小调", "B 大调", "降 A 大调", "F 大调", "A 小调", "B 大调", "幽默曲 · 降 G 大调", "降 B 小调"],
    2331: ["军队波兰舞曲 · A 大调", "C 小调波洛奈兹"],
    2373: ["小狗圆舞曲 · 降 D 大调", "升 C 小调圆舞曲", "降 A 大调圆舞曲"],
    1969: ["C 大调", "A 小调", "离别曲 · E 大调", "升 C 小调", "黑键练习曲 · 降 G 大调", "降 E 小调",
           "C 大调", "F 大调", "F 小调", "降 A 大调", "降 E 大调", "革命练习曲 · C 小调"],
    1970: ["降 A 大调", "F 小调", "F 大调", "A 小调", "E 小调", "升 G 小调",
           "升 C 小调", "降 D 大调", "蝴蝶练习曲 · 降 G 大调", "B 小调", "冬风练习曲 · A 小调", "C 小调"],
    2344: ["C 大调", "A 小调", "G 大调", "E 小调", "D 大调", "B 小调", "A 大调", "升 F 小调",
           "E 大调", "升 C 小调", "B 大调", "升 G 小调", "升 F 大调", "降 E 小调", "雨滴前奏曲 · 降 D 大调",
           "降 B 小调", "降 A 大调", "F 小调", "降 E 大调", "C 小调", "降 B 大调", "G 小调", "F 大调", "D 小调"],
    1777: ["摇篮曲", "民歌", "旋律", "哈林舞曲", "春舞", "悲歌", "圆舞曲", "卡农"],
    1778: ["蝴蝶", "孤独的旅人", "在故乡", "小鸟", "爱之歌", "致春天"],
    1779: ["圆舞曲即兴曲", "纪念册的一页", "旋律", "哈林舞曲", "忧郁", "春舞", "悲歌"],
    1780: ["牧童", "挪威农民进行曲", "侏儒进行曲", "夜曲", "谐谑曲", "钟声"],
    1781: ["逝去的日子", "加德", "幻影", "秘密", "她在起舞", "思乡"],
    1782: ["仙女", "感恩", "法国小夜曲", "小溪", "梦境", "归乡"],
    1783: ["青年时代", "农民之歌", "忧郁", "沙龙", "叙事曲风格", "特罗尔豪根的婚礼日"],
    1784: ["水手之歌", "祖母的小步舞曲", "在你脚下", "高山之夜", "摇篮边", "忧郁的圆舞曲"],
    1785: ["从前", "夏日之夜", "小妖精帕克", "森林的寂静", "哈林舞曲", "往事", "回忆"],
    22823: [
        "第一首 · 升 C 小调，猛烈的快板", "第二首 · 降 D 大调，小行板", "第三首 · 降 D 大调，小快板",
        "第四首 · 升 F 小调，活泼地", "第五首 · 升 F 小调，急板", "第六首 · 降 B 大调，稍持续地",
        "第七首 · D 大调，快板", "第八首 · B 小调，小快板", "第九首 · B 大调，快板",
        "第十首 · G 大调，优雅的小快板", "第十一首 · A 大调，中庸的快板", "第十二首 · 升 C 小调，猛烈的快板",
    ],
    1703: ["第一乐章 · 活泼的快板", "第二乐章 · 小步舞曲", "第三乐章 · 终曲，急板"],
    1704: ["第一乐章 · 中庸的快板", "第二乐章 · 小步舞曲", "第三乐章 · 终曲，急板"],
    1719: ["第一乐章 · 活泼的快板", "第二乐章 · 柔板", "第三乐章 · 极急板"],
    1728: ["第一乐章 · 富有表情的行板", "第二乐章 · 回旋曲，急板"],
    17052: ["降 E 大调 · 清新的小快板", "降 E 大调 · 甚活泼地", "F 小调 · 自由叙事地", "升 F 小调 · 绵延地"],
    21270: ["魔琴 · B 小调", "E 小调 · 轻盈如歌的快板", "森林精灵 · A 小调", "D 小调 · 绵延而质朴地"],
    21477: ["C 大调 · 庄严的行板", "G 大调 · 优雅而任性地", "A 小调 · 如歌地，叙事地", "升 C 小调 · 热情而暴风雨般的快板"],
    22005: ["俄罗斯童话 · F 小调", "弗里吉亚调式 · C 小调", "升 G 小调 · 中庸地，叙事地"],
    50842: ["舞蹈童话 · C 大调", "精灵童话 · G 小调"],
    9626: [
        "第 1 首（降 B 大调）· I. 小快板", "第 1 首（降 B 大调）· II. 小步舞曲速度",
        "第 2 首（D 大调）· I. 很快的快板", "第 2 首（D 大调）· II. 很慢的行板",
        "第 2 首（D 大调）· III. 小步舞曲", "第 2 首（D 大调）· IV. 小调中段",
        "第 3 首（G 大调）· I. 快板", "第 3 首（G 大调）· II. 小快板",
        "第 4 首（降 E 大调）· I. 快板", "第 4 首（降 E 大调）· II. 回旋曲",
        "第 5 首（E 大调）· I. 很快的快板", "第 5 首（E 大调）· II. 柔板", "第 5 首（E 大调）· III. 极急板",
        "第 6 首（C 小调）· I. 庄板", "第 6 首（C 小调）· II. 中庸的快板", "第 6 首（C 小调）· III. 小快板",
    ],
    9606: [
        "第 1 首（G 大调）· 小步舞曲与变奏",
        "第 2 首（C 小调）· I. 快板", "第 2 首（C 小调）· II. 行板", "第 2 首（C 小调）· III. 极急板",
        "第 3 首（降 E 大调）· I. 很快的快板", "第 3 首（降 E 大调）· II. 快板",
        "第 4 首（G 大调）· I. 快板", "第 4 首（G 大调）· II. 极快的急板",
        "第 5 首（A 大调）· I. 快板", "第 5 首（A 大调）· II. 急板",
        "第 6 首（降 B 大调）· I. 快板", "第 6 首（降 B 大调）· II. 行板", "第 6 首（降 B 大调）· III. 极急板",
    ],
    9506: ["第一乐章 · 快板", "第二乐章 · 小步舞曲", "第三乐章 · 活泼地"],
    9497: ["第一乐章 · 稍快的快板", "第二乐章 · 柔板", "第三乐章 · 活泼地"],
    86693: ["C 大调流浪者幻想曲"],
    3367: ["伊斯拉美 · 东方幻想曲"],
    3208: ["D 小调托卡塔"],
    8342: ["致野玫瑰", "鬼火", "旧日幽会之地", "秋日", "印第安小屋", "致睡莲", "雷穆斯大叔的故事",
           "荒废的农庄", "溪畔", "日落时的故事"],
    165508: [
        "第 1 首 · I. 快板", "第 1 首 · II. 中速行板与变奏",
        "第 2 首 · I. 中庸的快板", "第 2 首 · II. 回旋曲 · 中庸的快板",
        "第 3 首 · I. 小行板", "第 3 首 · II. 回旋曲 · 小快板",
        "第 4 首 · I. 快板", "第 4 首 · II. 回旋曲 · 快板",
        "第 5 首 · I. 中庸的快板", "第 5 首 · II. 回旋曲 · 快板",
        "第 6 首 · I. 快板", "第 6 首 · II. 小步舞曲与变奏",
    ],
    1380445: [
        "离别", "微风", "胡莉娅", "暴风雨之夜",
        "拉蒙", "罗莎", "孤女维希尼娅", "钢琴课",
        "回忆", "小西梅翁", "遗忘", "泪水",
        "女人", "拉克尔", "失望", "爱做梦的姑娘",
        "爱", "印象", "小溪", "孤独",
    ],
    1087323: ["清晨", "洗衣盆边的遐想", "欢乐时刻", "暮影"],
    2707: [
        "旋律", "士兵进行曲", "哼唱的小曲", "圣咏", "小曲",
        "可怜的孤儿", "猎歌", "勇敢的骑士", "民歌", "快乐的农夫",
        "西西里舞曲", "鲁普雷希特大叔", "五月，亲爱的五月", "小练习曲", "春之歌",
        "初次的失落", "清晨散步的小旅人", "收割者之歌", "小浪漫曲", "乡村之歌",
        "无题", "轮唱曲", "骑士曲", "收获之歌", "剧院的回声",
        "无题", "小卡农", "回忆 · 1847 年 11 月 4 日", "陌生人", "无题",
        "战歌", "舍赫拉查德", "葡萄采收时，欢乐时光！", "主题", "迷娘",
        "意大利水手之歌", "水手之歌", "冬日时光 I", "冬日时光 II", "小赋格",
        "北欧之歌 · 致敬 G.", "装饰圣咏", "除夕之歌",
    ],
    19418: [
        "晨祷", "冬日的早晨", "骑木马", "妈妈", "木偶兵进行曲",
        "生病的洋娃娃", "洋娃娃的葬礼", "圆舞曲", "新洋娃娃", "玛祖卡",
        "俄罗斯歌曲", "手风琴手", "卡玛林斯卡亚舞曲", "波尔卡", "意大利歌曲",
        "古老的法国歌曲", "德国歌曲", "那不勒斯歌曲", "保姆的故事", "老巫婆",
        "甜蜜的梦", "云雀之歌", "手摇风琴手的歌", "在教堂里",
    ],
    1081363: [NAMES[1081363]], 7743: [NAMES[7743]],
    607560: ["C 大调前奏曲", "降 A 大调前奏曲"],
    20227: ["升 C 小调左手前奏曲", "降 D 大调左手夜曲"],
    251292: ["前奏曲", "阿勒曼德", "库朗特 I", "库朗特 II", "复奏 I", "复奏 II", "萨拉班德", "布列舞曲 I", "布列舞曲 II", "吉格"],
    411511: ["前奏曲", "阿勒曼德", "库朗特", "萨拉班德", "布列舞曲 I", "布列舞曲 II", "吉格"],
    414618: ["前奏曲", "阿勒曼德", "库朗特", "萨拉班德", "加沃特舞曲 I", "加沃特舞曲 II（风笛舞曲）", "吉格"],
    587952: ["前奏曲", "阿勒曼德", "库朗特", "萨拉班德", "小步舞曲 I", "小步舞曲 II", "吉格"],
    414602: ["前奏曲", "阿勒曼德", "库朗特", "萨拉班德", "帕斯皮耶舞曲 I", "帕斯皮耶舞曲 II", "吉格"],
    587962: ["前奏曲", "阿勒曼德", "库朗特", "萨拉班德", "复奏", "加沃特舞曲 I", "加沃特舞曲 II", "吉格"],
    587994: ["阿勒曼德", "库朗特", "萨拉班德", "小步舞曲 I", "小步舞曲 II", "吉格"],
    593317: ["阿勒曼德", "库朗特", "萨拉班德", "咏叹调", "小步舞曲", "吉格"],
    772457: ["阿勒曼德", "库朗特", "萨拉班德", "加沃特舞曲（安格莱斯）", "小步舞曲", "三声中部", "吉格"],
    772456: ["阿勒曼德", "库朗特", "萨拉班德", "加沃特舞曲", "咏叹调", "小步舞曲", "吉格"],
    463781: ["阿勒曼德", "库朗特", "萨拉班德", "加沃特舞曲", "布列舞曲", "卢尔舞曲", "吉格"],
    587996: ["阿勒曼德", "库朗特", "萨拉班德", "加沃特舞曲", "波兰舞曲", "布列舞曲", "小步舞曲", "吉格"],
    667909: ["幻想曲", "阿勒曼德", "库朗特", "萨拉班德", "滑稽曲", "谐谑曲", "吉格"],
    7428: ["他的身材", "他的夹鼻眼镜", "他的双腿"],
    179288: ["半音阶幻想曲", "赋格"],
    44645: ["C 大调回旋曲", "G 大调回旋曲"],
    7373: ["升 C 小调练习曲", "B 大调前奏曲", "C 大调玛祖卡风格即兴曲"],
    20232: ["C 大调", "A 小调", "G 大调", "E 小调", "D 大调", "B 小调"],
    20234: ["A 大调 · 行板", "升 F 小调 · 活泼地", "E 大调 · 很快的快板", "E 大调 · 小行板",
            "升 C 小调 · 行板"],
    4554: ["B 大调 · 行板", "升 G 小调 · 快板", "降 G 大调 · 如歌的行板", "降 E 小调 · 慢板",
           "升 F 大调 · 小快板"],
    4654: ["D 小调随想曲", "A 小调间奏曲", "G 小调随想曲", "E 大调间奏曲",
           "E 小调间奏曲", "E 大调间奏曲", "D 小调随想曲"],
    1776: ["小咏叹调", "圆舞曲", "守夜人之歌", "精灵之舞", "民歌", "挪威曲", "纪念册的一页", "祖国之歌"],
    3340: ["优雅的行板", "谐谑曲 · 快板", "小快板", "行板", "不太快的快板", "近乎行板的小快板", "急板"],
    3338: ["小快板", "流动的行板", "德意志舞曲风格", "如歌的行板", "果断地", "行板转小快板",
           "C 大调小品", "如歌的中板", "中速的活板", "欢快地", "不太慢的行板"],
    3342: ["如歌而流动的行板", "快板", "富于表情的如歌行板", "急板", "近乎小快板", "急板与温和的行板"],
    3722: ["漫步 I", "侏儒", "漫步 II", "古堡", "漫步 III", "杜伊勒里花园", "牛车",
           "漫步 IV", "未出壳小鸡的芭蕾", "塞缪尔·戈登堡与施穆伊勒", "漫步 V", "利摩日的集市",
           "地下墓穴", "以死者的语言与死者交谈", "鸡脚上的小屋", "基辅大门"],
    6617: [f"第 {n} 首 · {roman}. {title}" for n, titles in enumerate((
        ("精神饱满地", "行板", "活泼地"), ("小快板", "小快板", "快板"),
        ("精神饱满地", "稍慢的柔板", "快板"), ("有精神地", "富于表情的行板", "回旋曲"),
        ("急板", "咏叹调", "回旋曲"), ("有精神的快板", "回旋曲"),
    ), 1) for roman, title in zip(("I", "II", "III"), titles)],
    2982: ["咏叹调"] + [f"第 {i} 变奏" for i in range(1, 31)],
    180600: [f"{key}小前奏曲 · BWV {i}" for i, key in enumerate(
        ("C 大调", "C 小调", "D 小调", "D 大调", "E 大调", "E 小调"), 933)],
    9363: [f"{key}前奏曲" for key in ("C 大调", "A 小调", "G 大调", "E 小调", "D 大调", "B 小调",
            "A 大调", "升 F 小调", "E 大调", "升 C 小调", "B 大调", "升 G 小调", "降 G 大调",
            "降 E 小调", "降 D 大调", "降 B 小调", "降 A 大调", "F 小调", "降 E 大调", "C 小调",
            "降 B 大调", "G 小调", "F 大调", "D 小调")],
    7375: [f"第 {i} 首 · {key}练习曲" for i, key in enumerate(("升 C 大调", "升 F 小调", "B 小调",
            "B 大调", "E 大调", "A 大调", "降 B 小调", "降 A 大调", "升 G 小调", "降 D 大调",
            "降 B 小调", "升 D 小调"), 1)],
    7388: [f"第 {i} 首 · {key}练习曲" for i, key in enumerate(("降 D 大调", "升 F 小调", "升 F 大调",
            "升 F 大调", "升 C 小调", "降 D 大调", "F 小调", "降 E 大调"), 1)],
    2592: [f"{version} · 第 {i} 首" for version in ("初稿 S. 171a", "定稿 S. 172") for i in range(1, 7)],
    2598: ["崇高的爱", "幸福的死亡", "哦，爱吧，趁你还能爱"],
    10294: ["森林的细语", "侏儒舞"],
    2187: [f"据帕格尼尼第 {i} 随想曲" for i in (5, 9, 11, 13, 19, 16)],
    2182: [f"据帕格尼尼第 {i} 随想曲" for i in (12, 6, 10, 4, 2, 3)],
    5510: ["第一乐章 · 激动的快板", "第二乐章 · 不快，转慢板", "第三乐章 · 原速，转甚快板"],
    4215: ["缓慢而痛苦地", "缓慢而忧伤地", "缓慢而庄重地"],
    7506: ["第一首 · 缓慢地", "第二首 · 惊讶地", "第三首 · 缓慢地", "第四首 · 缓慢地",
           "第五首 · 中速", "第六首 · 坚定而深切地悲伤着"],
    1830: ["快板", "行板", "快板"],
    1832: ["甚快板", "柔板", "急板"],
    1834: ["快板", "温柔的行板", "回旋曲 · 快板"],
    1836: ["柔板", "小步舞曲 I 与 II", "快板"],
    1837: ["快板", "行板", "急板"],
    1839: ["快板", "波兰舞曲风格的回旋曲 · 行板", "主题与变奏 · 行板"],
    1840: ["精神抖擞的快板", "稍慢的行板", "回旋曲 · 优雅的小快板"],
    1843: ["庄严的快板", "富有表情的如歌行板", "急板"],
    1842: ["精神抖擞的快板", "富有表情的行板", "回旋曲 · 快板"],
    1845: ["中庸的快板", "如歌的行板", "小快板"],
    1846: ["主题与六段变奏", "小步舞曲与三声中部", "土耳其进行曲"],
    1848: ["快板", "柔板", "甚快板"],
    1849: ["快板", "如歌的行板", "优雅的小快板"],
    1852: ["很快的快板", "柔板", "甚快板"],
    1854: ["快板", "行板", "回旋曲 · K. 494"],
    1855: ["快板", "行板", "回旋曲 · 小快板"],
    1857: ["快板", "柔板", "小快板"],
    1859: ["快板", "柔板", "小快板"],
    2062: ["C 小调 · 有节制的快板", "降 E 大调 · 快板", "降 G 大调 · 行板", "降 A 大调 · 小快板"],
    2063: ["F 小调 · 中庸的快板", "降 A 大调 · 小快板", "降 B 大调 · 主题与五段变奏", "F 小调 · 诙谐的快板"],
    5664: ["悲歌", "升 C 小调前奏曲", "旋律", "丑角", "小夜曲"],
    2671: ["E 大调 · 流畅的行板", "A 小调 · 富有表情的行板", "猎歌",
           "A 大调 · 中板", "升 F 小调 · 稍激动地", "第一威尼斯船歌"],
    2672: ["降 E 大调 · 富有表情的行板", "降 B 小调 · 甚快板", "E 大调 · 不太慢的柔板",
           "B 小调 · 激动而热烈地", "D 大调 · 优雅的行板", "第二威尼斯船歌"],
    2673: ["降 E 大调 · 流畅地", "C 小调 · 不太快的快板", "E 大调 · 十分活泼的急板",
           "A 大调 · 行板", "A 小调 · 激动地", "二重唱"],
    2674: ["降 A 大调 · 流畅的行板", "降 E 大调 · 不太快的快板", "G 小调 · 激动的急板",
           "F 大调 · 柔板", "民歌", "A 大调 · 活泼的甚快板"],
    2675: ["G 大调 · 富有表情的行板", "降 B 大调 · 热烈的快板", "葬礼进行曲",
           "G 大调 · 生气勃勃的快板", "第三威尼斯船歌", "春之歌"],
    2676: ["降 E 大调 · 行板", "升 F 小调 · 轻盈的快板", "降 B 大调 · 宁静的行板",
           "纺织歌", "B 小调 · 中板", "E 大调 · 不太快的小快板"],
    2677: ["F 大调 · 富有表情的行板", "A 小调 · 激动的快板", "降 E 大调 · 急板",
           "D 大调 · 绵延的行板", "A 大调 · 小快板", "降 B 大调 · 流畅的小快板"],
    2678: ["E 小调 · 稍带激动的行板", "D 大调 · 柔板", "C 大调 · 急板",
           "G 小调 · 稍激动，保持行板", "A 大调 · 活泼的快板", "C 大调 · 行板"],
    3410: ["B 小调狂想曲", "G 小调狂想曲"],
    2034: ["第一乐章 · 中庸的快板", "第二乐章 · 行板", "第三乐章 · 快板"],
    2697: ["降 B 小调浪漫曲", "升 F 大调浪漫曲", "B 大调浪漫曲"],
    2569: ["G 小调 · 前奏曲", "降 E 大调 · 行板", "钟", "E 大调 · 活泼地", "狩猎", "A 小调 · 近乎急板"],
    2716: ["一月 · 炉边", "二月 · 狂欢节", "三月 · 云雀之歌", "四月 · 松雪草", "五月 · 白夜",
           "六月 · 船歌", "七月 · 刈者之歌", "八月 · 收获", "九月 · 狩猎", "十月 · 秋之歌",
           "十一月 · 雪橇", "十二月 · 圣诞节"],
    2066: ["C 大调 · 中板", "降 A 大调 · 小行板", "F 小调 · 中庸的快板",
           "升 C 小调 · 中板", "F 小调 · 活泼的快板", "降 A 大调 · 小快板"],
    4652: ["A 小调间奏曲", "A 大调间奏曲", "G 小调叙事曲", "F 小调间奏曲", "F 大调浪漫曲", "降 E 小调间奏曲"],
    2017: ["升 F 小调 · 广板", "降 B 大调 · 庄严地", "D 小调 · 小步舞曲速度", "D 大调 · 如歌的行板",
           "G 小调 · 进行曲风格", "降 E 大调 · 行板", "C 小调 · 快板", "降 A 大调 · 活泼的快板",
           "降 E 小调 · 急板", "降 G 大调 · 广板"],
    2018: ["C 大调 · 活泼的快板", "降 B 小调 · 小快板", "E 大调 · 活泼的快板", "E 小调 · 有活力的快板",
           "G 大调 · 中板", "F 小调 · 热情的快板", "F 大调 · 中板", "A 小调 · 活泼地",
           "A 大调 · 中庸的快板", "B 小调 · 缓板", "B 大调 · 小快板", "升 G 小调 · 快板", "降 D 大调 · 庄板"],
    2010: ["降 B 小调 · 小行板", "降 E 小调 · 小快板", "B 小调 · 如歌的行板", "E 小调 · 急板",
           "降 D 大调 · 持续的柔板", "C 大调 · 庄严地"],
    4266: ["D 小调 · 爱德华", "D 大调 · 行板", "B 小调 · 间奏曲", "B 大调 · 流动的行板"],
    2567: ["前奏曲", "甚快板", "风景", "马捷帕", "鬼火", "幻影", "英雄", "狩猎", "回忆",
           "激动的快板", "黄昏的和谐", "扫雪"],
    9968: ["第一首 · 威廉·退尔教堂", "第二首 · 瓦伦施塔特湖畔", "第三首 · 田园曲", "第四首 · 泉边",
           "第五首 · 暴风雨", "第六首 · 奥伯曼山谷", "第七首 · 牧歌", "第八首 · 思乡", "第九首 · 日内瓦的钟声"],
    9970: ["第一首 · 婚礼", "第二首 · 沉思者", "第三首 · 萨尔瓦托·罗萨的小夜曲", "第四首 · 彼特拉克十四行诗第47首",
           "第五首 · 彼特拉克十四行诗第104首", "第六首 · 彼特拉克十四行诗第123首", "第七首 · 但丁读后感"],
    11334: ["第一首 · 贡多拉船歌", "第二首 · 船歌", "第三首 · 塔兰泰拉舞曲"],
    14018: ["B 小调钢琴奏鸣曲"],
    2602: ["梅菲斯特圆舞曲第一号"],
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
    667897: ["前奏曲", "阿勒曼德", "库朗特", "萨拉班德", "小步舞曲 I 与 II", "吉格"],
    667915: ["序曲", "阿勒曼德", "库朗特", "咏叹调", "萨拉班德", "小步舞曲", "吉格"],
    667918: ["前奏曲", "阿勒曼德", "库朗特", "萨拉班德", "小步舞曲速度", "帕斯皮耶舞曲", "吉格"],
    2954: ["第一乐章 · 快板", "第二乐章 · 行板", "第三乐章 · 急板"],
    180601: ["C 大调小前奏曲 · BWV 939", "D 小调小前奏曲 · BWV 940", "E 小调小前奏曲 · BWV 941", "A 小调小前奏曲 · BWV 942", "C 大调小前奏曲 · BWV 943"],
    3129: [f"第 {i} 首练习" for i in range(1, 21)],
    780817: ["第一乐章 · 快板", "第二乐章 · 行板", "第三乐章 · 回旋曲，快板"],
    149059: [f"第 {i} 首旋律练习曲" for i in range(1, 29)],
}
for volume, first, kind in ((3267, 772, "二部创意曲"), (3268, 787, "三部创意曲")):
    PART_NAMES[volume] = [f"第 {i} 首{kind} · BWV {first+i-1}" for i in range(1, 16)]
PART_NAMES[738107] = PART_NAMES[3267] + PART_NAMES[3268]
for volume, pages in VOLUME_PAGES.items():
    NAMES.update(zip(pages, PART_NAMES[volume][:len(pages)], strict=True))

# Individual identifications outside the audited series. Preserve missing positions.
MORE_PARTS = {
    192896: [None, None, None, "ellmenreich_op14_4", None, None],
    505972: [None, None, None, "oesten_op202_4", None, None],
    6766: ["rubinstein_op3_1", None],
    14377: ["beethoven_fur_elise"],
}
FEATURED = [1458, 2397, 2312, 786915, 2799, 14377, 2394, 7983, 2344, 533917, 1480, 2383]


def build():
    snapshot = json.loads((DIRECTORY / "sources.json").read_text())
    for table, expected in snapshot["sha256"].items():
        if hashlib.sha256((DIRECTORY / (table + ".csv.gz")).read_bytes()).hexdigest() != expected:
            raise ValueError(f"Snapshot mismatch in {table}")
    authors = mapping("composer-zh")
    groups = mapping("categories")
    rows = {s["id"]: s for s in load_scores()}
    if unknown := SCORE_TITLES.keys() - rows.keys():
        raise ValueError(f"Unknown scores with translated titles: {unknown}")
    local = defaultdict(list)
    for item in local_table("pianora"):
        # Never bind a name-only guess or a multi-match to the player.
        if item["basis"] in ("曲集对照", "编号关联", "逐条对照"):
            local[int(item["page_id"])].append(item["score_id"])
    cues = json.loads((DIRECTORY / "movement-cues.json").read_text())
    assignments = mapping("positions")
    extras = {sid for sid, position in assignments.items() if position in ("whole", "excerpt")}
    positions = defaultdict(dict)
    for row in local_table("coverage"):
        positions[int(row["page_id"])][int(row["position"])] = row["score_ids"].split(" | ") if row["score_ids"] else []
    for pid, ids in MORE_PARTS.items():
        positions[pid] = {i: [sid] if sid else [] for i, sid in enumerate(ids, 1)}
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
    supplements = {}
    for row in movements(supplements=supplements):
        sections[int(row["page_id"])].append(row["title"])
    for pid, scope in ALBUM_POSITIONS.items():
        selected = dict(zip(scope, (positions[pid][i] for i in range(1, len(scope)+1)), strict=True))
        positions[pid] = {i: selected.get(i, []) for i in range(1, len(sections[pid])+1)}
    for pid, pages in VOLUME_PAGES.items():
        for i, page in enumerate(pages, 1):
            if set(local[page]) != set(positions[pid][i]):
                raise ValueError(f"Check the individual page {page} and position {pid}:{i}")
            local[pid].extend(positions[pid][i])
    if sections[738107] != sections[3267] + sections[3268]:
        raise ValueError("Recheck the combined Inventions and Sinfonias")
    combined = [positions[pid][i] for pid in (3267, 3268) for i in range(1, 16)]
    positions[738107] = dict(enumerate(combined, 1))
    local[738107] = local[3267] + local[3268]
    works = []
    for w in read_table("works"):
        pid = int(w["page_id"])
        titles = sections.get(pid, [])
        zh = NAMES.get(pid, "")
        alias = ALIASES.get(pid)
        if pid in MOZART:
            number, opus = MOZART[pid]
            zh = f"第 {number} 钢琴奏鸣曲 · {opus}"
            alias = f"Piano Sonata No. {number} · {opus}"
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
                         set(local[pid]) - extras != {s for ids in part_ids.values() for s in ids}):
            raise ValueError(f"Recheck movement links on {pid}")
        extra = [sid for sid in local.get(pid, []) if sid in extras]
        if extra and (not part_ids or any(s in extra for ids in part_ids.values() for s in ids)):
            raise ValueError(f"Check separate editions on {pid}")
        scores = [edition_label(rows[sid]) for sid in local.get(pid, [])]
        # A single movement's title must never rename a multi-movement work.
        if len(scores) == 1 and not titles and (translation := SCORE_TITLES.get(scores[0][0])):
            zh = zh or translation["name"]
        categories = list(dict.fromkeys(groups[g] for g in w["categories"].split(" | ")))
        categories.sort(key=lambda group: '改编' in group)
        works.append(dict(id=pid, author=w["composer"], zh=authors.get(w["composer"], ""),
                          title=w["title"], cn=zh, opus=w["catalogue"], key=w["key"],
                          style=w["style"], year=w["composed"],
                          aliases=" · ".join(filter(None, (w["aliases"], alias))),
                          groups=categories, parts=titles, partNames=PART_NAMES.get(pid, []),
                          links=[part_ids[i] for i in sorted(part_ids)], scores=scores))
        # A complete file can have movement entry points without individual
        # editions. Pin cues to this score's exact repeat and tempo map.
        if cue := cues.pop(str(pid), None):
            sid, points = cue["id"], cue["movements"]
            starts = [point["at"] for point in points]
            if (part_ids or [s[0] for s in scores] != [sid] or rows[sid]["sha256"] != cue["sha256"]
                    or not starts or len(starts) != len(titles) or starts[0] != 0
                    or not all(math.isfinite(t) for t in starts)
                    or any(b <= a for a, b in zip(starts, starts[1:]))):
                raise ValueError(f"Recheck the complete score and movement timings on {pid}")
            works[-1]["cues"] = points
        if pid in supplements:
            works[-1]["supplement"] = supplements[pid]
        for sid in extra:
            works[-1].setdefault(assignments[sid], []).append(sid)
    if cues:
        raise ValueError(f"Unknown movement cue pages: {list(cues)}")
    if extras != {s for w in works for key in ("whole", "excerpt") for s in w.get(key, [])}:
        raise ValueError("Unlinked whole scores or excerpts")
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
    scores = len({s[0] for w in works for s in w["scores"]})
    print(f"Indexed {len(works)} work pages, {linked} pages with {scores} linked scores, {len(payload):,} bytes")


if __name__ == "__main__":
    build()
