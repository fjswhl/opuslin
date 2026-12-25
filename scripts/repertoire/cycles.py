"""Reviewed movement boundaries and cross-opus piano cycles."""
from beethoven import SONATAS
from snapshot import read_table

# The catalogue uses K.310 for No.8 and K.311 for No.9. K.494 is the finale
# of No.15. Keep the page IDs in sonata order, independent of source filenames.
MOZART = {
    page: (number, f"K. {k}")
    for number, (page, k) in enumerate((
        (1830, 279), (1832, 280), (1834, 281), (1836, 282), (1837, 283),
        (1839, 284), (1840, 309), (1843, 310), (1842, 311), (1845, 330),
        (1846, 331), (1848, 332), (1849, 333), (1852, 457), (1854, "533/494"),
        (1855, 545), (1857, 570), (1859, 576),
    ), 1)
}

# Subsets only constrain playback across albums. Work coverage counts each
# position once, including all five Morceaux de fantaisie on their own page.
# The last two Chopin volumes span several catalogue pages, so address
# them by the first edition. Only the first piece in Op. 72 is a nocturne.
SUBSETS = {5664: (2,), "mutopia_509": (1,)}
CYCLES = (
    ("medtner-skazki", "17 首童话（五套全集）", "17 Tales (Skazki · 5 Complete Sets)", (17052, 21270, 21477, 22005, 50842), 17),
    ("brahms-late-pieces", "晚期钢琴小品全集 · Op. 116–119", "Late Piano Pieces · Opp. 116–119", (4654, 4642, 4652, 4666), 20),
    ("burgmuller-etudes", "55 首经典练习曲（三套全集）", "55 Études · Complete Opp. 100, 109 & 105", (7983, 23569, 23567), 55),
    ("kuhlau-op20", "三首小奏鸣曲 · Op. 20", "3 Sonatinas · Op. 20", (780817, 780819, 780821), 9),
    ("kuhlau-op55", "六首小奏鸣曲 · Op. 55", "6 Sonatinas · Op. 55", (780827, 780830, 780832, 780834, 780842, 780849), 14),
    ("jc-bach-sonatas", "十二首键盘奏鸣曲 · Op. 5 与 Op. 17", "12 Keyboard Sonatas · Op. 5 & Op. 17", (9626, 9606), 29),
    ("bach-english-suites", "六首英国组曲", "6 English Suites", (251292, 411511, 414618, 587952, 414602, 587962), 46),
    ("bach-french-suites", "六首法国组曲", "6 French Suites", (587994, 593317, 772457, 772456, 463781, 587996), 41),
    ("bach-partitas", "六首帕蒂塔", "6 Partitas", (667897, 667905, 667909, 667915, 667918, 667919), 39),
    ("grieg-lyric-pieces", "66 首抒情小品", "66 Lyric Pieces", (1776, 1777, 1778, 1779, 1780, 1781, 1782, 1783, 1784, 1785), 66),
    ("mendelssohn-songs-without-words", "48 首无词歌", "48 Songs Without Words", tuple(range(2671, 2679)), 48),
    ("chopin-nocturnes", "21 首夜曲", "21 Nocturnes",
     (2312, 2311, 2305, 2306, 2307, 2308, 2309, 2310, "mutopia_509", "chopin_nocturne_b49"), 21),
    ("beethoven-sonatas", "32 首钢琴奏鸣曲", "32 Piano Sonatas", tuple(SONATAS), 102),
    ("mozart-sonatas", "18 首钢琴奏鸣曲", "18 Piano Sonatas", tuple(MOZART), 54),
    ("schubert-impromptus", "8 首即兴曲", "8 Impromptus", (2062, 2063), 8),
    ("rachmaninoff-preludes", "24 首前奏曲", "24 Preludes", (5664, 2017, 2018), 24),
)

# Individual pages can serve as references for the first few pieces or the entire
# volume. Reuse their editions in the collected works and count each score once.
VOLUME_PAGES = {
    1380445: (1110244, 1116025, 1125971, 1137740),
    3267: (738086, 738208, 738237, 807106, 807107, 807115, 807120, 807121,
           807126, 807128, 807133, 807134, 807140, 807145, 807146),
    3268: (808961, 808963, 808964, 808966, 808967, 808968, 808974, 808988,
           808989, 808990, 808991, 808993, 808995, 808996, 808999),
    180600: (1045415, 1045417, 1045419, 1045421, 1045423, 1045426),
    3275: (800785, 800787, 800788, 800791),
}
VOLUME_MEMBERS = {page: (volume, pos) for volume, pages in VOLUME_PAGES.items()
                for pos, page in enumerate(pages, 1)}

# positions.tsv uses the numbering of the chosen edition. A work page also
# shows the six S.171a readings and the three later Gnossiennes, still unfilled.
ALBUM_POSITIONS = {2592: (7, 8, 9, 10, 11, 12), 7506: (1, 2, 3), 667919: (1, 2, 3, 5, 6, 7)}
ALBUM_TITLES = {
    2671: ("无词歌第一册 · Op. 19b", "Songs Without Words · Book 1, Op. 19b"),
    2672: ("无词歌第二册 · Op. 30", "Songs Without Words · Book 2, Op. 30"),
    2673: ("无词歌第三册 · Op. 38", "Songs Without Words · Book 3, Op. 38"),
    2674: ("无词歌第四册 · Op. 53", "Songs Without Words · Book 4, Op. 53"),
    2675: ("无词歌第五册 · Op. 62", "Songs Without Words · Book 5, Op. 62"),
    2676: ("无词歌第六册 · Op. 67", "Songs Without Words · Book 6, Op. 67"),
    2677: ("无词歌第七册 · Op. 85", "Songs Without Words · Book 7, Op. 85"),
    2678: ("无词歌第八册 · Op. 102", "Songs Without Words · Book 8, Op. 102"),
    1283540: ("D 大调键盘奏鸣曲 · H. 286", "Keyboard Sonata in D major, H. 286"),
    32360: ("三首钢琴小品", "Trois morceaux"),
    192896: ("音乐风俗画 · Op. 14", "Musikalische Genrebilder, Op. 14"),
    505972: ("童年情景 · Op. 202", "Kinderscenen, Op. 202"),
    6766: ("两首旋律 · Op. 3", "Two Melodies, Op. 3"),
    1777: ("抒情小品第二册 · Op. 38", "Lyric Pieces · Book II, Op. 38"),
    1778: ("抒情小品第三册 · Op. 43", "Lyric Pieces · Book III, Op. 43"),
    1779: ("抒情小品第四册 · Op. 47", "Lyric Pieces · Book IV, Op. 47"),
    1780: ("抒情小品第五册 · Op. 54", "Lyric Pieces · Book V, Op. 54"),
    1781: ("抒情小品第六册 · Op. 57", "Lyric Pieces · Book VI, Op. 57"),
    1782: ("抒情小品第七册 · Op. 62", "Lyric Pieces · Book VII, Op. 62"),
    1783: ("抒情小品第八册 · Op. 65", "Lyric Pieces · Book VIII, Op. 65"),
    1784: ("抒情小品第九册 · Op. 68", "Lyric Pieces · Book IX, Op. 68"),
    1785: ("抒情小品第十册 · Op. 71", "Lyric Pieces · Book X, Op. 71"),
    22823: ("剪影 · Op. 8", "Silhouettes, Op. 8"),
    1703: ("G 大调钢琴奏鸣曲 · Hob. XVI:27", "Keyboard Sonata in G major, Hob. XVI:27"),
    1704: ("降 E 大调钢琴奏鸣曲 · Hob. XVI:28", "Keyboard Sonata in E-flat major, Hob. XVI:28"),
    1714: ("E 小调钢琴奏鸣曲 · Hob. XVI:34", "Keyboard Sonata in E minor, Hob. XVI:34"),
    1719: ("G 大调钢琴奏鸣曲 · Hob. XVI:39", "Keyboard Sonata in G major, Hob. XVI:39"),
    1728: ("C 大调钢琴奏鸣曲 · Hob. XVI:48", "Keyboard Sonata in C major, Hob. XVI:48"),
    47749: ("巴西国歌大幻想曲 · Op. 69", "Grande fantaisie triomphale sur l'hymne national brésilien, Op. 69"),
    17052: ("四首童话 · Op. 26", "Four Tales (Skazki), Op. 26"),
    21270: ("四首童话 · Op. 34", "Four Tales (Skazki), Op. 34"),
    21477: ("四首童话 · Op. 35", "Four Tales (Skazki), Op. 35"),
    22005: ("三首童话 · Op. 42", "Three Tales (Skazki), Op. 42"),
    50842: ("两首童话 · Op. 48", "Two Tales (Skazki), Op. 48"),
    9626: ("六首键盘奏鸣曲 · Op. 5", "Six Keyboard Sonatas, Op. 5"),
    9606: ("六首键盘奏鸣曲 · Op. 17", "Six Keyboard Sonatas, Op. 17"),
    9506: ("C 大调键盘奏鸣曲 · F. 1", "Keyboard Sonata in C major, F. 1"),
    9497: ("D 大调键盘奏鸣曲 · F. 3", "Keyboard Sonata in D major, F. 3"),
    86693: ("流浪者幻想曲 · D. 760", "Wanderer Fantasy in C major, D. 760"),
    3367: ("伊斯拉美 · Op. 18", "Islamey · Oriental Fantasy, Op. 18"),
    3208: ("D 小调托卡塔 · Op. 11", "Toccata in D minor, Op. 11"),
    251292: ("英国组曲第 1 号 · BWV 806", "English Suite No. 1 in A major, BWV 806"),
    414618: ("英国组曲第 3 号 · BWV 808", "English Suite No. 3 in G minor, BWV 808"),
    587952: ("英国组曲第 4 号 · BWV 809", "English Suite No. 4 in F major, BWV 809"),
    414602: ("英国组曲第 5 号 · BWV 810", "English Suite No. 5 in E minor, BWV 810"),
    587962: ("英国组曲第 6 号 · BWV 811", "English Suite No. 6 in D minor, BWV 811"),
    587994: ("法国组曲第 1 号 · BWV 812", "French Suite No. 1 in D minor, BWV 812"),
    593317: ("法国组曲第 2 号 · BWV 813", "French Suite No. 2 in C minor, BWV 813"),
    772457: ("法国组曲第 3 号 · BWV 814", "French Suite No. 3 in B minor, BWV 814"),
    772456: ("法国组曲第 4 号 · BWV 815", "French Suite No. 4 in E-flat major, BWV 815"),
    463781: ("法国组曲第 5 号 · BWV 816", "French Suite No. 5 in G major, BWV 816"),
    587996: ("法国组曲第 6 号 · BWV 817", "French Suite No. 6 in E major, BWV 817"),
    667897: ("帕蒂塔第 1 号 · BWV 825", "Partita No. 1 in B-flat major, BWV 825"),
    667905: ("帕蒂塔第 2 号 · BWV 826", "Partita No. 2 in C minor, BWV 826"),
    667915: ("帕蒂塔第 4 号 · BWV 828", "Partita No. 4 in D major, BWV 828"),
    667918: ("帕蒂塔第 5 号 · BWV 829", "Partita No. 5 in G major, BWV 829"),
    667919: ("帕蒂塔第 6 号 · BWV 830（1725 六乐章版）", "Partita No. 6 in E minor, BWV 830 (1725 6-mvt Urtext)"),
    2955: ("法国风格序曲 · BWV 831", "Overture in the French Style, BWV 831"),
    3275: ("四首二重奏 · BWV 802–805", "Four Duettos, BWV 802–805"),
    5843: ("赋格的艺术 · BWV 1080", "The Art of Fugue, BWV 1080"),
    180464: ("D 小调前奏曲与小赋格 · BWV 899", "Prelude and Fughetta in D minor, BWV 899"),
    1657: ("F 小调第三钢琴奏鸣曲 · Op. 5", "Piano Sonata No. 3 in F minor, Op. 5"),
    105980: ("C 小调幻想曲 · K. 396", "Fantasia in C minor, K. 396"),
    100291: ("C 大调幻想曲与赋格 · K. 394", "Fantasia and Fugue in C major, K. 394"),
    2778: ("维也纳狂欢节 · Op. 26", "Faschingsschwank aus Wien, Op. 26"),
    2924: ("幻想曲集 · Fantasiestücke, Op. 12", "Fantasiestücke, Op. 12"),
    180465: ("E 小调前奏曲与小赋格 · BWV 900", "Prelude and Fughetta in E minor, BWV 900"),
    180467: ("F 大调前奏曲与小赋格 · BWV 901", "Prelude and Fughetta in F major, BWV 901"),
    180470: ("G 大调前奏曲与小赋格 · BWV 902", "Prelude and Fughetta in G major, BWV 902"),
    179286: ("A 小调幻想曲与赋格 · BWV 904", "Fantasia and Fugue in A minor, BWV 904"),
    180809: ("A 小调幻想曲与赋格 · BWV 944", "Fantasia and Fugue in A minor, BWV 944"),
    22385: ("九首前奏曲 · Op. 1", "Nine Preludes, Op. 1"),
    20907: ("匈牙利历史肖像 · S. 205", "Historische ungarische Bildnisse, S. 205"),
    17127: ("哀悼前奏曲与葬礼进行曲 · S. 206", "Trauervorspiel und Trauermarsch, S. 206"),
    181067: ("降 E 大调前奏曲、赋格与快板 · BWV 998", "Prelude, Fugue and Allegro in E-flat major, BWV 998"),
    197560: ("BACH 主题降 B 大调前奏曲与赋格 · BWV 898", "Prelude and Fugue on B-A-C-H in B-flat major, BWV 898"),
    48787: ("三首纪念册页 · BV 289", "3 Albumblätter, BV 289"),
    27304: ("C 大调第五键盘奏鸣曲 · T. 27", "Harpsichord Sonata No. 5 in C major, T. 27"),
    56314: ("半音幻想曲 · SwWV 258", "Fantasia cromatica, SwWV 258"),
    6627: ("C 小调视唱曲 · H. 220", "Solfeggio in C minor (“Solfeggietto”), H. 220"),
    26616: ("降 E 大调夜曲（1828）", "Nocturne in E-flat major (1828)"),
    4878: ("F 小调钢琴奏鸣曲 · Op. 27", "Piano Sonata in F minor, Op. 27"),
    25233: ("秋之歌 · Op. 26", "Chant d'automne, Op. 26"),
    29800: ("B 小调塔兰泰拉舞曲", "Tarantella in B minor"),
    1408142: ("杜鹃", "Le Coucou"),
    698335: ("《平安夜》之梦 · CNW 85", "Dream About 'Silent Night', CNW 85"),
    2954: ("意大利协奏曲 · BWV 971", "Italian Concerto in F major, BWV 971"),
    180601: ("五首小前奏曲 · BWV 939–943", "Five Little Preludes, BWV 939–943"),
    478949: ("艾尔斯福德键盘曲集（全 20 首）", "Aylesford Pieces (20 Keyboard Pieces)"),
    481322: ("降 B 大调小奏鸣曲 · HWV 585", "Keyboard Sonatina in B-flat major, HWV 585"),
    116974: ("G 大调吉格舞曲 · K. 574", "Gigue in G major, K. 574"),
    55775: ("《小星星》主题十二变奏曲 · K. 265", "12 Variations on “Ah, vous dirai-je, Maman”, K. 265"),
    1869: ("D 小调幻想曲 · K. 397", "Fantasia in D minor, K. 397"),
    5670: ("随想回旋曲《丢了一分钱的愤怒》· Op. 129", "Rondo a capriccio (“Rage Over a Lost Penny”), Op. 129"),
    12377: ("G 小调幻想曲 · Op. 77", "Fantasia in G minor, Op. 77"),
    4426: ("迪亚贝利主题三十三首变奏曲 · Op. 120", "33 Variations on a Waltz by Diabelli, Op. 120"),
    12224: ("D 大调六首变奏曲 · Op. 76", "Six Variations in D major, Op. 76"),
    5873: ("《天佑吾王》主题七首变奏曲 · WoO 78", "Seven Variations on “God Save the King”, WoO 78"),
    563072: ("四首波兰舞曲 · Op. 1", "Four Polonaises, Op. 1"),
    982866: ("A 小调浪漫曲 · WoO 28", "Romanze in A minor, WoO 28"),
    3129: ("哈农钢琴练指法 · 全 60 首", "The Virtuoso Pianist · Complete (Nos. 1–60)"),
    8821: ("初步教程 · Op. 599（全 100 首）", "Practical Method for Beginners, Op. 599"),
    780817: ("C 大调小奏鸣曲 · Op. 20 No. 1", "Piano Sonatina in C major, Op. 20 No. 1"),
    780819: ("G 大调小奏鸣曲 · Op. 20 No. 2", "Piano Sonatina in G major, Op. 20 No. 2"),
    780821: ("F 大调小奏鸣曲 · Op. 20 No. 3", "Piano Sonatina in F major, Op. 20 No. 3"),
    780827: ("C 大调小奏鸣曲 · Op. 55 No. 1", "Piano Sonatina in C major, Op. 55 No. 1"),
    780830: ("G 大调小奏鸣曲 · Op. 55 No. 2", "Piano Sonatina in G major, Op. 55 No. 2"),
    780832: ("C 大调小奏鸣曲 · Op. 55 No. 3", "Piano Sonatina in C major, Op. 55 No. 3"),
    780834: ("F 大调小奏鸣曲 · Op. 55 No. 4", "Piano Sonatina in F major, Op. 55 No. 4"),
    780842: ("D 大调小奏鸣曲 · Op. 55 No. 5", "Piano Sonatina in D major, Op. 55 No. 5"),
    780849: ("C 大调小奏鸣曲 · Op. 55 No. 6", "Piano Sonatina in C major, Op. 55 No. 6"),
    149059: ("28 首旋律练习曲 · Op. 149（四手联弹）", "28 Melodic Studies, Op. 149 (Piano Four Hands)"),
    96125: ("两首小奏鸣曲 · Anh. 5（G 大调与 F 大调）", "Two Sonatinas in G & F major, Anh. 5"),
    176677: ("30 首流畅练习曲 · Op. 849", "30 Studies in Mechanism, Op. 849"),
    3452: ("速度练习曲 · Op. 299（全 40 首）", "The School of Velocity, Op. 299 (Complete)"),
    9953: ("手指灵巧练习曲 · Op. 740（全 50 首）", "The Art of Finger Dexterity, Op. 740 (Complete)"),
    31149: ("拜厄钢琴基本教程 · Op. 101（全 109 首）", "Elementary Method for the Piano, Op. 101 (Complete)"),
    40483: ("莱蒙儿童钢琴练习曲 · Op. 37（全 50 首）", "50 Études enfantines, Op. 37 (Complete)"),
    227024: ("杜维诺伊钢琴初级练习曲 · Op. 176（全 25 首）", "25 Elementary Studies (École primaire), Op. 176"),
    8342: ("林地素描 · Op. 51", "Woodland Sketches, Op. 51"),
    22848: ("八首幽默曲 · Op. 101", "Eight Humoresques, Op. 101"),
    165508: ("六首简易奏鸣曲 · Op. 46", "Six Easy Sonatas, Op. 46"),
    1380445: ("20 首库埃卡舞曲", "20 Cuecas para piano"),
    1087323: ("洗衣妇的一天 · 四首小品（早期版）", "Thumbnail Sketches of a Day in the Life of a Washerwoman · Early version"),
    2707: ("少年曲集 · Op. 68", "Album for the Young · Op. 68"),
    19418: ("儿童曲集 · Op. 39", "Children’s Album · Op. 39"),
    7428: ("三首高雅圆舞曲", "Trois valses distinguées du précieux dégoûté"),
    1776: ("抒情小品第一册 · Op. 12", "Lyric Pieces · Book I, Op. 12"),
    4654: ("七首幻想曲 · Op. 116", "Seven Fantasies · Op. 116"),
    4642: ("三首间奏曲 · Op. 117", "Three Intermezzi, Op. 117"),
    4666: ("四首钢琴小品 · Op. 119", "Four Piano Pieces (Klavierstücke), Op. 119"),
    6512: ("八首钢琴小品 · Op. 76", "Eight Piano Pieces (Klavierstücke), Op. 76"),
    3793: ("西班牙组曲 · Op. 47", "Suite española No. 1, Op. 47"),
    23569: ("十八首练习曲 · Op. 109", "18 Études de genre, Op. 109"),
    23567: ("十二首辉煌旋律练习曲 · Op. 105", "12 Études brillantes et mélodiques, Op. 105"),
    2930: ("森林情景 · Op. 82", "Forest Scenes (Waldszenen), Op. 82"),
    2829: ("蝴蝶 · Op. 2", "Papillons, Op. 2"),
    14563: ("三首钢琴前奏曲", "Three Preludes for Piano"),
    22724: ("六首儿童小品 · Op. 72", "Six Pieces for Children (Sechs Kinderstücke), Op. 72"),
    2766: ("C 大调阿拉伯风格曲 · Op. 18", "Arabeske in C major, Op. 18"),
    2592: ("安慰曲 · S. 172（定稿）", "Consolations, S. 172 (final version)"),
    5510: ("第二钢琴奏鸣曲 · Op. 36（1931 年版）", "Piano Sonata No. 2, Op. 36 (1931 version)"),
    7506: ("玄秘曲 · 第 1–3 首", "Gnossiennes Nos. 1–3"),
}

# Use the movement boundaries of the playable solo editions. In particular,
# the returning Aria is a performance instruction, not a 31st variation.
SECTIONS = {
    21270: ["No. 1 in B minor · The Magic Violin", "No. 2 in E minor · Allegro cantabile e leggiero",
            "No. 3 in A minor · Wood Spirit", "No. 4 in D minor · Molto sostenuto e semplice"],
    21477: ["No. 1 in C major · Andante maestoso", "No. 2 in G major · Capriccioso, con grazia",
            "No. 3 in A minor · Cantabile, narrante", "No. 4 in C-sharp minor · Allegro appassionato e tempestoso"],
    22005: ["No. 1 in F minor · Russian Tale", "No. 2 in C minor · Phrygian Mode", "No. 3 in G-sharp minor · Moderato, narrante"],
    9626: [
        "No. 1 in B-flat major · I. Allegretto", "No. 1 in B-flat major · II. Tempo di Minuetto",
        "No. 2 in D major · I. Allegro di molto", "No. 2 in D major · II. Andante di molto",
        "No. 2 in D major · III. Minuetto", "No. 2 in D major · IV. Minore",
        "No. 3 in G major · I. Allegro", "No. 3 in G major · II. Allegretto",
        "No. 4 in E-flat major · I. Allegro", "No. 4 in E-flat major · II. Rondeaux",
        "No. 5 in E major · I. Allegro assai", "No. 5 in E major · II. Adagio", "No. 5 in E major · III. Prestissimo",
        "No. 6 in C minor · I. Grave", "No. 6 in C minor · II. Allegro moderato", "No. 6 in C minor · III. Allegretto",
    ],
    9606: [
        "No. 1 in G major · Minuetto con variazioni",
        "No. 2 in C minor · I. Allegro", "No. 2 in C minor · II. Andante", "No. 2 in C minor · III. Prestissimo",
        "No. 3 in E-flat major · I. Allegro assai", "No. 3 in E-flat major · II. Allegro",
        "No. 4 in G major · I. Allegro", "No. 4 in G major · II. Presto assai",
        "No. 5 in A major · I. Allegro", "No. 5 in A major · II. Presto",
        "No. 6 in B-flat major · I. Allegro", "No. 6 in B-flat major · II. Andante", "No. 6 in B-flat major · III. Prestissimo",
    ],
    9506: ["I. Allegro", "II. Minuetto", "III. Vivace"],
    667897: ["Praeludium", "Allemande", "Corrente", "Sarabande", "Menuet I & II", "Gigue"],
    2955: ["Ouverture", "Courante", "Gavotte I", "Gavotte II", "Passepied I", "Passepied II",
           "Sarabande", "Bourrée I", "Bourrée II", "Gigue", "Echo"],
    5843: [
        "Contrapunctus I", "Contrapunctus II", "Contrapunctus III", "Contrapunctus IV",
        "Contrapunctus V", "Contrapunctus VI", "Contrapunctus VII", "Contrapunctus VIII",
        "Contrapunctus IX", "Contrapunctus X", "Contrapunctus XI",
        "Contrapunctus XII (Rectus)", "Contrapunctus XII (Inversus)",
        "Contrapunctus XIII (Rectus)", "Contrapunctus XIII (Inversus)",
        "Contrapunctus XIV (Unfinished)",
        "Canon alla Ottava", "Canon alla Decima", "Canon alla Duodecima",
        "Canon per Augmentationem in Contrario Motu",
    ],
    17127: ["Trauervorspiel", "Trauermarsch"],
    181067: ["Prelude", "Fuga", "Allegro"],
    197560: ["Præludium", "Fuga"],
    48787: ["Erstes Blatt", "Zweites Blatt", "Drittes Blatt (In der Art eines Choralvorspiels)"],
    27304: ["Andante", "Allegro", "Allegro assai"],
    3129: [
        *[f"Exercise No. {i} (Part I)" for i in range(1, 21)],
        *[f"Exercise No. {i} (Part II)" for i in range(21, 32)],
        "No. 32 · Turning the Thumb under the 2nd Finger",
        "No. 33 · Turning the Thumb under the 3rd Finger",
        "No. 34 · Turning the Thumb under the 4th Finger",
        "No. 35 · Turning the Thumb under the 5th Finger",
        "No. 36 · Further Example of Turning the Thumb Under",
        "No. 37 · Special Exercise for Turning the Thumb Under",
        "No. 38 · Preparatory Exercise for the Study of Scales",
        "No. 39 · Major and Minor Scales (All 24 Keys)",
        "No. 40 · Chromatic Scales",
        "No. 41 · Arpeggios on the Triads (All 24 Keys)",
        "No. 42 · Extension of the Fingers in Chords of the Diminished 7th",
        "No. 43 · Extension of the Fingers in Chords of the Dominant 7th",
        "No. 44 · Notes Repeated in Groups of Three",
        "No. 45 · Notes Repeated in Groups of Two",
        "No. 46 · The Trill for All Five Fingers",
        "No. 47 · Notes Repeated in Groups of Four",
        "No. 48 · Wrist-Exercise: Detached Thirds and Sixths",
        "No. 49 · Extensions from the 1st to 4th and 2nd to 5th Fingers",
        "No. 50 · Legato Thirds",
        "No. 51 · Preparatory Exercise for Scales in Octaves",
        "No. 52 · Scales in Thirds in the Most Used Keys",
        "No. 53 · Scales in Octaves in the 24 Keys",
        "No. 54 · The Fourfold Trill in Thirds",
        "No. 55 · The Threefold Trill",
        "No. 56 · Scales in Broken Octaves in the 24 Keys",
        "No. 57 · Broken Arpeggios in Octaves in the 24 Keys",
        "No. 58 · Sustained Octaves Accompanied by Detached Notes",
        "No. 59 · Fourfold Trill in Sixths",
        "No. 60 · The Tremolo",
    ],
    8821: [f"Study No. {i}" for i in range(1, 101)],
    9953: [
        "No. 1 in C major · Action of the Fingers, the Hand quiet",
        "No. 2 in G major · The Passing under of the Thumb",
        "No. 3 in D major · Clearness in Rapidity",
        "No. 4 in B-flat major · Light Motion in quiet Staccato",
        "No. 5 in E-flat major · Evenness in double Passages",
        "No. 6 in A-flat major · Clearness in broken Chords",
        "No. 7 in C major · Changing the Fingers on one and the same Key",
        "No. 8 in A minor · Agility of the Left Hand",
        "No. 9 in E major · Delicate Skips and Detached Notes",
        "No. 10 in C major · Exercise in Thirds",
        "No. 11 in F major · Readiness in changing the Fingers",
        "No. 12 in D minor · Flexibility of the Left Hand",
        "No. 13 in B-flat major · The utmost Velocity",
        "No. 14 in G minor · Chord-Passages",
        "No. 15 in E-flat major · Extension, with great Strength",
        "No. 16 in C major · Changing the Fingers in rapid Playing",
        "No. 17 in A minor · Minor-scales in rapid tempo",
        "No. 18 in A-flat major · Crossing the Hands quietly and with delicate Touch",
        "No. 19 in B-flat major · Extension, the Hand quiet",
        "No. 20 in G major · Double Octaves",
        "No. 21 in D major · The same Movement in each Hand",
        "No. 22 in B major · Trill-Study",
        "No. 23 in E major · Light Touch in the Fingers of the Left Hand",
        "No. 24 in A-flat major · The Thumb on the Black Keys",
        "No. 25 in D-flat major · Clearness in running Passages",
        "No. 26 in A major · The utmost Velocity in Chord-Passages",
        "No. 27 in D major · Independence of the Fingers",
        "No. 28 in B minor · A quiet Hand, the Fingers active to the utmost",
        "No. 29 in D major · Mordent-Exercise",
        "No. 30 in F major · To acquire a firm Touch",
        "No. 31 in A minor · Practice in the Passing under of the Thumb",
        "No. 32 in C major · Uniformity in raising the Fingers",
        "No. 33 in A-flat major · Octave Skips, the Hand light",
        "No. 34 in C major · Trills in Thirds",
        "No. 35 in F major · Changing the Fingers on one and the same Key",
        "No. 36 in A major · Light Arm, the Fingers flexible",
        "No. 37 in D minor · Clearness in great Strength",
        "No. 38 in B-flat major · Uniformity in raising the Hands",
        "No. 39 in G major · Exercise in Thirds",
        "No. 40 in C major · Light Breaking off or Detaching of Chords",
        "No. 41 in A minor · Action of the Fingers of the Left Hand",
        "No. 42 in F major · Double-Mordent-Exercise",
        "No. 43 in D major · Skill in the Passing under of the Thumb",
        "No. 44 in G major · The lightest Touch, the Fingers exerted to the utmost",
        "No. 45 in A-flat major · Legato Melody with broken Chords",
        "No. 46 in F major · Bravura in Touch and Action",
        "No. 47 in G-flat major · Delicate and distinct Touch in broken Chords",
        "No. 48 in A-flat major · Trill-Exercise",
        "No. 49 in G major · Octaves Bravura",
        "No. 50 in G minor · Bravura in Touch and Tempo",
    ],
    31149: [
        "No. 1 · Right-Hand Touch Exercise (Four Hands)",
        "No. 2 · Left-Hand Touch Exercise (Four Hands)",
        *[
            f"Exercise No. {i} (Four Hands)"
            if i in {3, 4, 5, 6, 7, 8, 9, 10, 11, 32, 33, 34, 41, 42, 43, 44, 63, 64, 86, 87}
            else f"Exercise No. {i}"
            for i in range(3, 110)
        ],
    ],
    96125: [
        "No. 1 in G major · I. Moderato",
        "No. 1 in G major · II. Romanze",
        "No. 2 in F major · I. Allegro assai",
        "No. 2 in F major · II. Rondo. Allegro",
    ],
    251292: ["Prélude", "Allemande", "Courante I", "Courante II", "Double I", "Double II",
             "Sarabande", "Bourrée I", "Bourrée II", "Gigue"],
    587962: ["Prélude", "Allemande", "Courante", "Sarabande", "Double", "Gavotte I", "Gavotte II", "Gigue"],
    593317: ["Allemande", "Courante", "Sarabande", "Air", "Menuet", "Gigue"],
    772457: ["Allemande", "Courante", "Sarabande", "Anglaise (Gavotte)", "Menuet", "Trio", "Gigue"],
    772456: ["Allemande", "Courante", "Sarabande", "Gavotte", "Air", "Menuet", "Gigue"],
    587996: ["Allemande", "Courante", "Sarabande", "Gavotte", "Polonaise", "Bourrée", "Menuet", "Gigue"],
    86693: ["Fantasie in C major, D. 760 (Wanderer Fantasy)"],
    780834: ["I. Allegro non tanto", "II. Andantino con espressione", "III. Alla Polacca"],
    180532: ["Toccata in F-sharp minor, BWV 910"],
    180548: ["Toccata in E minor, BWV 914"],
    478949: [
        "01. Ouvertüre", "02. Entrée", "03. Gavotte", "04. Toccata", "05. Fuga",
        "06. Impertinence", "07. Concerto", "08. Preludio", "09. Menuet I", "10. Menuet II (Trio)",
        "11. Allegro", "12. Menuet", "13. Air", "14. Menuet I", "15. Menuet II (Trio)",
        "16. Air", "17. Allemande", "18. Passepied (et Menuet)", "19. Menuet (Trio)", "20. Sonatina",
    ],
    563072: [
        "Polonaise in E-flat major, Op. 1 No. 1",
        "Polonaise in C major, Op. 1 No. 2",
        "Polonaise in D major, Op. 1 No. 3",
        "Polonaise in C major, Op. 1 No. 4",
    ],
    40483: [f"Étude No. {i}" for i in range(1, 51)],
    227024: [f"Study No. {i}" for i in range(1, 26)],
    1283540: ["Allegro di molto", "Allegretto", "Presto di molto"],
    # Richault, plate 663.R. Each sonata has two movements. Variations stay with their theme.
    165508: [
        "Sonata No. 1 in C major, Op. 46 · I. Allegro", "Sonata No. 1 in C major, Op. 46 · II. Andante moderato con variazioni",
        "Sonata No. 2 in F major, Op. 46 · I. Allegro moderato", "Sonata No. 2 in F major, Op. 46 · II. Rondo · Allegro moderato",
        "Sonata No. 3 in B-flat major, Op. 46 · I. Andantino", "Sonata No. 3 in B-flat major, Op. 46 · II. Rondo · Allegretto",
        "Sonata No. 4 in C major, Op. 46 · I. Allegro", "Sonata No. 4 in C major, Op. 46 · II. Rondo · Allegro",
        "Sonata No. 5 in D major, Op. 46 · I. Allegro moderato", "Sonata No. 5 in D major, Op. 46 · II. Rondo · Allegro",
        "Sonata No. 6 in G major, Op. 46 · I. Allegro", "Sonata No. 6 in G major, Op. 46 · II. Tempo di minuetto con variazioni",
    ],
    # First edition of Música Nacional Boliviana, IMSLP #877406, index on PDF page 44.
    1380445: [
        "La Ausencia", "La Brisa", "Julia", "Noche Tempestuosa",
        "Ramón", "Rosa", "La Huérfana Virginia", "Lección de Piano",
        "Recuerdo", "Pequeño Simeón", "El Olvido", "Lágrimas",
        "La Mujer", "Raquel", "Decepción", "La Soñadora",
        "Amor", "Impresiones", "El Arroyo", "Soledad",
    ],
    607560: ["Prelude in C major", "Prelude in A-flat major"],
    20232: [f"Prelude in {key}" for key in
            ("C major", "A minor", "G major", "E minor", "D major", "B minor")],
    1776: ["Arietta", "Waltz", "Watchman’s Song", "Elves’ Dance", "Folk Song",
           "Norwegian Melody", "Album Leaf", "National Song"],
    4654: ["Capriccio in D minor", "Intermezzo in A minor", "Capriccio in G minor",
           "Intermezzo in E major", "Intermezzo in E minor", "Intermezzo in E major",
           "Capriccio in D minor"],
    2982: ["Aria"] + [f"Variation {i}" for i in range(1, 31)],
    3722: ["Promenade I", "Gnomus", "Promenade II", "The Old Castle", "Promenade III",
           "Tuileries", "Bydło", "Promenade IV", "Ballet of the Unhatched Chicks",
           "Samuel Goldenberg and Schmuÿle", "Promenade V", "Limoges, the Market",
           "Catacombae (Sepulcrum romanum)", "Cum mortuis in lingua mortua",
           "The Hut on Hen’s Legs (Baba Yaga)", "The Great Gate of Kyiv"],
    6617: [f"No. {n} · {roman}. {title}"
           for n, titles in enumerate((
               ("Spiritoso", "Andante", "Vivace"),
               ("Allegretto", "Allegretto", "Allegro"),
               ("Spiritoso", "Un poco adagio", "Allegro"),
               ("Con spirito", "Andante con espressione", "Rondo. Allegro vivace"),
               ("Presto", "Air. Allegretto moderato", "Rondo. Allegro di molto"),
               ("Allegro con spirito", "Rondo. Allegro spiritoso"),
           ), 1) for roman, title in zip(("I", "II", "III"), titles)],
}

# Match the edition at each position, including Mutopia 356/358 for K.457.
# In the snapshot K.282 has two separate minuets and K.331 lacks tempo marks.
MOVEMENT_TITLES = {
    # The Leipzig MWV concordance identifies Op. 85/1 as U 189 and
    # distinguishes two D major songs reversed in the imported work list.
    (2677, 1): "Andante espressivo, U 189 (F major, 50 bars)",
    (2677, 4): "Andante sostenuto, U 190 (D major, 37 bars)",
    (2678, 2): "Adagio, U 192 (D major, 30 bars)",
    (2672, 6): "Venetianisches Gondellied, Allegretto tranquillo, U 110 (F♯ minor, 55 bars)",
    (2707, 16): "Erster Verlust",
    (19418, 1): "Morning Prayer (Утренняя молитва) Andante (G major, 24 bars)",
    (19418, 22): "Lark Song (Песня жаворонка) Moderato (G major, 32 bars)",
    (2182, 1): "Etude after Caprice No.12 in A♭ major",
    (2592, 3): "Lento, quasi recitativo (E major)",
    (7388, 5): "Affannato 84 (C♯ minor)",
    (1778, 2): "Ensom vandrer · Allegretto semplice (B minor) · Solitary Traveller",
    (1834, 3): "Rondeau. Allegro",
    (1836, 2): "Menuetto I & II",
    (1839, 2): "Rondeau en polonaise. Andante",
    (1839, 3): "Tema con variazioni. Andante",
    (1840, 3): "Rondeau. Allegretto grazioso",
    (1842, 3): "Rondeau. Allegro",
    (1846, 1): "Andante grazioso con variazioni",
    (1846, 2): "Menuetto & Trio",
    (1846, 3): "Alla turca. Allegretto",
    (1852, 1): "Molto allegro",
    (1852, 3): "Allegro assai",
    (1854, 3): "Rondo. Allegretto (K. 494)",
}


def movements(*, supplements=None):
    """Use performed movements for both coverage and display, preserving the snapshot."""
    for row in read_table("sections"):
        if int(row["page_id"]) in SECTIONS:
            continue
        if row["page_id"] == "2707":
            # Op. 68 has 18 pieces in the first part and 25 in the second.
            # The source lists two headings and then an unnumbered appendix.
            pos = int(row["position"])
            if pos in (1, 20):
                continue
            if pos > 45:
                if supplements is not None:
                    supplements.setdefault(2707, []).append(row["title"])
                continue
            row["position"] = str(pos - (1 if pos < 20 else 2))
        if row["page_id"] == "1836":
            if row["position"] == "3":
                continue
            if row["position"] == "4":
                row["position"] = "3"
        key = (int(row["page_id"]), int(row["position"]))
        if key in MOVEMENT_TITLES:
            row["title"] = MOVEMENT_TITLES[key]
        if key[0] == 2592:
            version = "S.171a" if key[1] <= 6 else "S.172"
            row["title"] = f"{version} No. {(key[1] - 1) % 6 + 1} · " + row["title"]
        yield row
    for pid, titles in SECTIONS.items():
        for i, title in enumerate(titles, 1):
            yield dict(page_id=str(pid), position=str(i), title=title)
