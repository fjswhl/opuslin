# Pianora 钢琴作品目录

**2026-12-13 来源快照 · 2026-12-14 谱目对照** · [重点曲集与缺口](coverage.csv) · [可编辑谱候选](candidates.csv) · [现有谱目对照](pianora.csv) · [分类范围](categories.tsv) · [来源和校验值](sources.json)

这里可以查一部作品有哪些分曲、有哪些候选谱源，以及 Pianora 已有哪些相关谱目。参考目录与[公开曲谱馆](../README.md)分开维护。仅有附件线索的候选和未校订的识别稿不会出现在播放器中。

## 在 Pianora 里查找作品

打开「作品目录」或进入 `#works`。搜「月光」可以区分贝多芬的奏鸣曲和德彪西组曲中的第三曲，搜 `Chopin Op.9/2` 可以定位第二首夜曲，搜「肖邦第20夜曲」可以打开升 C 小调夜曲 B. 49。作品页地址使用 IMSLP 页面 ID，例如 `#works/2312`。发现页在首次搜索前不会下载目录索引。

当前应用索引含 73,877 页，991 页可打开 1,987 份相关谱本。仅靠同名或指向多个页面的匹配暂不接入播放。作品页的编制标签来自参考目录，包含该页的改编类型，具体版本以谱本来源为准。

| 状态 | 含义 |
| --- | --- |
| 分曲已齐 | 已建立逐曲对照，所有位置都有谱本。不同版本不重复计算位置 |
| 部分收录 | 已建立逐曲对照，列出哪些位置还缺谱 |
| 有谱可听 | 已有关联谱本，尚不能确认是否覆盖全部分曲 |
| 待补谱 | 暂无可靠关联，仍能查到作品信息、分曲和来源 |

下方的谱目对照表统计公开曲库。应用另外打包了[首批 5 份谱本](editions/manifest.json)，不改变远程曲库 API 的统计。新增版本会反映在[剩余缺口](review/gaps.csv)与[候选核查队列](review/queue.csv)中，具体流程见[校谱指南](review/README.md)。[浏览器与音乐核对记录](../../artifacts/repertoire/README.md)列出了已测范围和肖邦两首夜曲仍待复核的起音差异。

## 浏览作品集

在 `#albums` 浏览已有乐谱的作品集。从发现页搜索、曲谱馆选中的曲集、作品资料或跟谱页也可以打开对应的作品集。每集有独立地址，例如 `#albums/chopin-nocturnes-op-9`。

[生成脚本](../../scripts/repertoire/albums.py)按作曲家和曲集名称归类，将古典曲库的 2,851 份谱本归入 215 位作曲家的 838 个分组。其中 434 组目前只有一份谱本。作品集沿用谱源清单的分类，与商业录音专辑无关。

其中 66 集已有逐曲对照。这些作品集按分曲顺序列出缺谱位置，同一分曲的不同谱本可以切换，顺序播放只播放所选版本并跳过缺谱位置。其余分组按可识别的曲号和标题自然排序，仅显示现有谱本，不推断整集是否齐全。

贝多芬第 1 至 32 首钢琴奏鸣曲共列 102 个乐章。第 16、21、24、30、31 首另有「播放全曲谱本」入口，顺序播放只走分乐章队列。[位置表](positions.tsv)用整数表示分曲，用 `whole` 保留已核对的整谱。只有明确标记的整谱可以不出现在分曲列表里。第 24、32 首旧分组通过别名继续访问。[逐曲索引](../../artifacts/repertoire/beethoven-sonatas/catalogue.tsv)列出了原谱与新谱的对应关系。

### 作品集封面

每集取第一首有谱的曲目，使用它的首个版本。读谱引擎按起音时间排序，同时起音的音符取最高音，保留前 12 次起音的 MIDI 音高与到下一次起音的间隔。间隔用十六分音符计数，四舍五入后限制在 1 到 16 之间。因此封面反映的是开头的音高轮廓与疏密，不能用它还原旋律或判断主声部。

[封面数据](openings.json)以作品集 ID 为键。音高与起音间隔影响线条、叶片、几何图形的大小和位置。作品集 ID 决定进一步的变化，开头相同的曲集也各有自己的封面。第一批精选作品指定了题材和配色。其余作品在分配时避开已有组合，并保留已发布的构图、颜色和画幅。首页只内置[试听曲目对应的封面](sample-openings.json)，完整数据随作品集索引并行加载。新增作品集尚无数据或封面下载失败时，应用用固定编号生成备用图案。

普通构建直接使用已提交的数据。新增曲集或更换开头的谱本后，先运行 `npm run catalog:works`，再用 `npm run dev` 启动本地应用。在另一终端的项目根目录运行以下命令，需要 Chrome、uv 和本机缓存目录。

```sh
uv run --no-project --with playwright --with 'httpx[http2]' python scripts/index-album-openings.py \
  "${TMPDIR:-/tmp}/pianora-cover-scores" --dev-origin http://127.0.0.1:5173 --fetch
```

`--fetch` 仅从 Pianora 获取缺少的公开谱本，并按清单校验 SHA-256。已有还原好的乐谱时，用对应的文件根目录替换缓存目录并去掉 `--fetch`。读取失败不会覆盖现有封面数据。缓存按文件摘要复用，读谱算法改变后可使用空缓存目录重算。提交两个更新后的 JSON 文件前，请运行[封面浏览器验收](../../artifacts/album-art/README.md)。

## 先看哪些数据

| 要回答的问题 | 查哪张表 | 本次结果 |
| --- | --- | ---: |
| 我想找的作品在哪里 | [作品页](works.csv.gz)，按作者、标题、别名、作品号、调性或编制筛选 | 73,877 页 |
| 曲集里有哪些分曲 | [分曲和章节](sections.csv.gz)，按页面 ID 和出现顺序查看 | 103,064 条 |
| 哪些版本值得核查 | [附件](files.csv.gz)，按页面 ID、谱件组号、组内序号定位 | 277,818 条 |
| 能否先用现成的 MusicXML 或 LilyPond | [独奏候选](candidates.csv)，先看关联数为 0 的行 | 296 页，304 个附件 |
| 可以优先补齐哪些系列 | [分曲对照](coverage.csv)，筛选「未见单独谱目」 | 57 个系列，411 个位置中公开清单缺 3 个，计入内置谱后[缺口为 0](review/gaps.csv) |
| 库里哪些谱目可能已有对应作品 | [谱目对照](pianora.csv)，按谱目 ID、匹配依据或页面 ID 查 | 2,846 条中 2,055 条有单一候选页 |

分曲表保留来源中的有序条目，可能是乐章、组曲里的单曲、作品集条目、版本或子章节。没有明确条目的页面保留分曲说明，未推测标题。附件只取谱件区，不含录音区。一个文件在不同位置出现时会分别保留。

### 范围与去重

从 [IMSLP 钢琴独奏](https://imslp.org/wiki/Category:For_piano) 和 [独奏改编](https://imslp.org/wiki/Category:For_piano_(arr)) 等 65 个分类读取公开页面，包含单手、联弹、双钢琴、多钢琴、踏板钢琴、玩具钢琴。另列早期键盘、羽管键琴、古钢琴及部分钢琴与乐队编制。详细边界以 [categories.tsv](categories.tsv) 为准。未穷举含钢琴的室内乐、声乐伴奏、未标编制的曲目和 IMSLP 尚未收录的作品。保留当代作品、教材、合集和署名不详条目，便于复核。

| IMSLP 分类 | 取回页数 |
| --- | ---: |
| For piano | 54,906 |
| For piano (arr) | 8,723 |
| For piano 4 hands / For piano 4 hands (arr) | 2,045 / 2,831 |
| For 2 pianos / For 2 pianos (arr) | 516 / 1,486 |
| For keyboard / For harpsichord / For clavichord | 3,830 / 3,295 / 541 |
| For piano, orchestra / For piano, strings | 1,080 / 169 |

64 个分类与 API 独立计数相符。非常规分类 `For pianos (3), orchestra` 计数为 1，列表与生成器都返回空。保留差异，未补造页面。常规 `For 3 pianos, orchestra` 的 2 页已采集。IMSLP 网页缓存与 API 数据可能有时间差。

共取回 80,478 条分类关系，5,324 页同时属于多个分类。按 `page_id` 归并，同页取本次读到的最新 `revision_id`，所有编制都保留。仅独奏和独奏改编就有 320 个重叠页面。目录有 12,467 种署名，含匿名、多人和别名。每个页面可表示单曲、一整套作品或合集，同一部作品也可能有多个页面。**目前无法从页数推算独立作品总量或曲库覆盖率。**

### 可编辑谱与许可

- 全部页面共发现 2,331 个 MusicXML 或 LilyPond 附件线索，覆盖 2,042 页，包含其他乐器的改编。依据扩展名、压缩包名、附件说明及单一压缩包的备注识别。XML 标记和文件名都是初筛依据，尚未解包。无明确标记的压缩包留在附件表。
- 限定 `For piano` 页的原谱区，有 MusicXML 线索的 248 页，有 LilyPond 线索的 70 页，两者重叠 1 页。合并后 317 页，其中 296 页的相应附件带有公有领域、CC0、CC BY 或 CC BY-SA 标记。218 页暂无 Pianora 谱目关联，78 页有至少一个候选关联。另有 49,494 页含通过同样许可初筛的原谱区 PDF，可能与数字谱重叠。
- 按每个文件组的许可判断，PDF 的许可不会自动授予其他组的排谱文件。仅限非商业、禁止演绎、许可缺失等均未进入优先表。核查地区、版本、作者、制谱者、具体编制、覆盖乐章以及再发布条款后，才能进入[补谱流程](../REPERTOIRE.md)。
- 例如[肖邦《夜曲》Op.9](https://imslp.org/wiki/Nocturnes,_Op.9_(Chopin,_Fr%C3%A9d%C3%A9ric)) 的完整谱组列有 LilyPond 附件，第 1、2 首已有内置谱。[巴赫 BWV 893](https://imslp.org/wiki/Prelude_and_Fugue_in_B_minor,_BWV_893_(Bach,_Johann_Sebastian)) 的 LilyPond 附件对应赋格，前奏曲另有两个内置版本，只补一个位置。[贝多芬《热情》](https://imslp.org/wiki/Piano_Sonata_No.23,_Op.57_(Beethoven,_Ludwig_van)) 的相关压缩包对应第二乐章，并标有非商业限制。

### Pianora 对照

基于[种子清单](../seed/manifest.json)和[追加清单](../collections/)排除「原创钢琴小品」「流行钢琴改编」。下表按仓库清单的 ID、作曲家、曲名、曲集和文件路径统计，线上可用性另行验收。

| 对照方式 | 谱目数 | 如何理解 |
| --- | ---: | --- |
| 编号关联 | 1,575 | 先对照[作曲家](composers.tsv)，再用 Op.、BWV、K.、S.、D. 等编号匹配。有的指向整组作品 |
| 曲集对照 | 289 | [曲集与页面](collections.tsv)的对应关系，需再查分曲 |
| 逐条对照 | 48 | [按具体谱目指定](identifications.tsv)了来源作品页 |
| 同名待核 | 73 | 作者相同，规范化标题一致，仍可能是不同作品 |
| 多页待核 | 5 | 存在多个候选，保留候选 ID |
| 待查 | 786 | 缺乏可靠编号、作者映射或对应页面 |

前四类合计指向 1,014 个不同页面。源作品页的关联只解释作品归属，不保证库内版本是原作、独奏或全曲。例如交响曲的钢琴改编仍可关联原作页。重点系列另外使用[分曲顺序](positions.tsv)、BWV 编号、标题和作品子编号核对。即便没有单独谱目，整谱内仍可能含有该乐章。出现「未见单独谱目」时先核对曲名和整谱。

## 离线查询与更新

仓库保留压缩 CSV 和映射，Excel 与 SQLite 在本地生成。使用 Python 3.10 以上、带 FTS5 的 SQLite 和 uv。在项目根目录执行以下命令，仅需首次安装 Excel 依赖时联网。

```sh
python3 scripts/repertoire/match.py
python3 scripts/repertoire/coverage.py
python3 scripts/repertoire/database.py
uv run scripts/repertoire/workbook.py
uv run scripts/repertoire/verify.py
npm run catalog:works
```

按[集中发布流程](../REPERTOIRE.md#发布检查)在批末统一重建。改了 `positions.tsv` 时先重算 `coverage.csv`，不要直接改生成表。若只改了浏览器用的中文作品名、`web.py` 中的分曲映射或内置谱本清单，单独运行 `npm run catalog:works` 即可。此命令检查快照和谱本 SHA-256、分曲顺序与归属，再生成作品目录 `index.json.gz`、作品集索引 `albums.json` 和两张核查表。构建时请同时保留索引和源表。

输出在 `catalog/works/exports/`，包括 `Pianora.xlsx`、`pianora.sqlite`、`verification.json`。Excel 将独奏页优先放入「钢琴独奏」，「扩展目录」列其余页面。查跨编制作品需检索两张表的「全部分类」列，或在 SQLite 里用 `membership` 精确筛选。SQL 示例使用 `sqlite3 -readonly catalog/works/exports/pianora.sqlite`。

```sql
SELECT w.page_id, w.title, w.local_count, w.url
FROM search JOIN catalog w ON search.rowid = w.page_id
WHERE search MATCH '肖邦 AND nocturnes AND 9';

SELECT m.name, c.title, c.composer, c.url
FROM membership m JOIN catalog c USING(page_id)
WHERE m.name = 'For piano 4 hands' AND c.zh = '舒伯特';

SELECT composer, title, format_hint, license, url
FROM candidates WHERE local_count = 0 ORDER BY composer, title;

SELECT series, catalogue, position, section, note
FROM coverage LEFT JOIN review USING(page_id) WHERE score_ids = '';
```

更新来源时为每次快照新建缓存目录，中断时复用同一目录。按 [IMSLP 访问规则](https://imslp.org/robots.txt)串行读取分类元数据，间隔至少 2 秒。脚本不会请求乐谱或录音文件。原始页面缓存保存在仓库外。

```sh
cache="$(mktemp -d)"
python3 scripts/repertoire/fetch.py "$cache"
python3 scripts/repertoire/snapshot.py "$cache"
```

再运行上面的离线命令，检查差异及未匹配项。核验时可向 `verify.py` 额外传入 `--public <公开谱目数组.json>`，逐项比对公开目录。CSV 压缩文件保存原字段，导入表格软件时按文本读取，防止作品名等被当成公式。

## 署名

本目录采用 [IMSLP contributors](https://imslp.org/) 的公开页面数据，由 Pianora 提取、清洗、翻译部分作者名并关联公开谱目。整理后的 IMSLP 目录数据按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 共享。页面来源可由 `title (composer)` 重建，修订号和采集时间分别见作品表及 [sources.json](sources.json)。原始乐谱、录音和演奏的权利另计，详见 [IMSLP 免责声明](https://imslp.org/wiki/IMSLP:Disclaimer)。
