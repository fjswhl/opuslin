# 免费曲库建设计划

让听众按曲名、作品号或作品集找齐一部古典钢琴作品，按顺序听到各乐章，播放时能跟谱并查看和声。优先补齐听众熟悉的整套作品。每批分别统计作品、分曲位置、谱本和已验收的作品集。

[项目补谱技能](../.agents/skills/pianora-repertoire/SKILL.md) · [产品计划](../PRODUCT.md) · [作品目录](works/README.md) · [剩余缺口](works/review/gaps.csv) · [候选队列](works/review/queue.csv) · [进度表](works/review/progress.tsv)

## 从下一批开始

在项目中说「使用 `$pianora-repertoire` 按计划继续补谱」即可。默认先续上次的工作，再取下一批，通常一次两个任务。点名的曲目或数量优先。只想预览时可运行以下离线命令。

```sh
npm run scores:next
npm run --silent scores:next -- --limit 12 --json
```

以下是 2026-12-14 仓库快照。公开清单有 **2,732 份古典谱本**，应用另带 5 份，合计 2,737 份，归入 822 个作品集。19 个重点系列已对照 265 个位置，253 个位置有谱目，12 个待核。作品集页面另有按曲序对照的分组，不能用所有分组作分母。IMSLP 的 73,877 个参考页面包含合集、编制和版本差异，无法据此计算独立作品总量。

贝多芬的三个缺口目前只表示没见到独立谱目，整谱里可能已有相应乐章。下表是启动顺序，执行时以命令读出的实际缺口与进度为准。

| 阶段 | 目标与任务键 | 具体动作和完成条件 |
| --- | --- | --- |
| 1A · 两套各差一首 | 舒曼《童年情景》Op. 15 第 12 首《Kind im Einschlummern》`2799:12`，布格缪勒 Op. 100 第 1 首《La candeur》`7983:1` | 先查完整套谱。当前页面的可编辑附件分别指向第 7、21 首改编。核对独奏底本，目标为 13/13、25/25，尤其检查前后曲和从第一首起播 |
| 1B · 三部奏鸣曲 | 贝多芬第 1 首 Op. 2 No. 1 的 II `1446:2`，第 5 首 Op. 10 No. 1 的 II `1407:2`，第 23 首《热情》Op. 57 的 I `1480:1` | 核查整谱是否包含缺章和可定位的起点。全曲已有时优先修复章节关联。目标依次为 4/4、3/3、3/3 |
| 1C · 德彪西《前奏曲》第一册 | CD 125，`2394:7`、`2394:9`、`2394:11` | 按法文曲名及作品编号查找，排除同页第 8 首的其他编制。目标从 9/12 到 12/12 |
| 1D · 德彪西《前奏曲》第二册 | CD 131，`2396:3`、`2396:8`、`2396:10`、`2396:11` | 核对别名、调号变化、跨谱表和多声部。目标从 8/12 到 12/12 |
| 2 · 扩大逐曲对照 | 贝多芬 32 首钢琴奏鸣曲、莫扎特钢琴奏鸣曲，依次按编号清点 | 每次可处理一段编号，在进度表记录已核范围与下一编号。核对页、整谱、章节、已收录版本，再将有可靠分母的系列加入分曲表。新发现的缺口回到优先队列 |
| 3 · 扩充其他作品 | 从[候选队列](works/review/queue.csv)查莫扎特 K.626b/16、舒伯特 D.915、德彪西 CD 150、克拉拉·舒曼的学生前奏曲，再按附件类型分批 | 219 页中 1 页已接入替代谱本。余下 86 页优先查 MXL，118 页查压缩包，14 页先查编制和范围。逐份排除重复、非目标编制、片段及权利不明的版本 |
| 4 · 继续向外查缺 | 对现有作品集逐步建立曲序，再按用户点名、缺少的乐章数和可用底本选下一组 | 未核实曲序的作品集只标已有谱本。数字附件用尽时，从目录原谱区检索可用的旧版 PDF。新系列要补对照表和缺口，再进入上述循环 |

**不重复补谱。** 肖邦夜曲已有 21/21，含 Op. 72 No. 1 和[两首遗作](../artifacts/repertoire/chopin/README.md)，巴赫《平均律》上下册均为 48/48。BWV 893 前奏曲有两个版本，只占一个位置。肖邦前奏曲 Op. 28 及练习曲 Op. 10、25 已有全套曲号，可用来检查排序和连播。搜索无结果时先检查中文别名、作品号、合集与分曲归属。

## 如何续接进度

[progress.tsv](works/review/progress.tsv) 是手工维护的追加记录。每行按制表符填写日期（YYYY-MM-DD）、任务键、状态、证据、下一步。相同键以最后一行为准，日期相同也按行序。证据写清稳定的谱本 ID、具体附件、许可链接、校验报告或提交，避免写私有路径。完成后下一步可填「无」。不要手改生成的 `gaps.csv`、`queue.csv` 或 `coverage.csv` 来销项。

- 任务键为分曲 `页面ID:位置`、候选页 `page:页面ID` 或清点任务 `series:beethoven-sonatas`、`series:chopin-nocturnes`、`series:mozart-sonatas`。候选页若有多首，记录具体组号、附件号及剩余范围。系列清点完成仅代表建好了逐曲对照。
- 进行中、校订中、待发布、待验收的任务优先续接。即使生成的缺口已消失，仍要保留未做完的线上验证。修改映射或清单以前先登记任务。
- 暂缓时写明缺少的证据、已排查来源、何时可重启。遇到新的合格版本时追加「进行中」。已排除用于明确重复或不适用的候选页。退回某个版本不会消除作品缺口。
- 已验收须有可复查的结果。分曲必须实际可检索、打开、播放并跟谱，补齐整套还要验证顺序、接续和版本切换。若只修映射，记为补齐位置，新增谱本数为零。未核对到独立谱本时不得把整谱 ID 机械填入每一章。

## 去哪里找免费谱源

| 场景 | 路径 | 收录前的检查 |
| --- | --- | --- |
| 已有数字谱 | [Mutopia](https://www.mutopiaproject.org/legal.html)、[Knute Snortum 的排谱项目](https://github.com/ksnortum) | 先查已知缺曲和以往编译失败的版本。取具体作品页上的署名与许可，锁定源文件或提交，修复旧版语法并保留修改记录 |
| 有可转换的研究机构数字谱 | [肖邦研究所的波兰数字乐谱](https://github.com/pl-wnifc/humdrum-polish-scores)及其[授权说明](https://github.com/pl-wnifc/humdrum-polish-scores/blob/main/LICENSE.txt)、[TROMPA 排谱项目](https://github.com/trompamusic-encodings) | 选钢琴谱，将 Humdrum 或 MEI 转为 MusicXML。按版本核对原出版信息、署名、连线、装饰音、反复和左右手。研究所要求的来源声明随文件保留 |
| 搜寻零散缺口 | [PDMX 修订版](https://zenodo.org/records/15571083) | 只从 `no_license_conflict` 与 `all_valid` 交集筛候选，再看上传来源、文件内声明、编制、是否残谱及重复。数据集标签只用于初筛 |
| 补练习曲等系列 | [RANOTE 谱源与许可](https://ranote.zzxxccvv.com/en/about/sources) | 逐项核对自录与改编谱的不同条款。若按演奏顺序展开了反复，须对照底本恢复记谱结构再验收 |
| 只找到老版纸谱 | [IMSLP 的版权与版本说明](https://imslp.org/wiki/IMSLP:Copyright_Made_Simple)、[Audiveris](https://github.com/Audiveris/audiveris) | 确认具体底本、扫描件和目标地区允许使用。用本地开源识谱工具生成 MusicXML 草稿，逐页对照录入。复杂声部、跨谱表、踏板和反复优先人工校订 |
| 仍无合适谱本 | 公开缺谱清单，邀请社区认领 | 允许只贡献来源、纠正别名或校一页。新制谱要提供底本、贡献者、许可和校对依据。个人上传默认不公开 |

**第一阶段优先古典钢琴独奏。** 钢琴改编、四手联弹和其他编制单列，不能填入独奏原作的缺口。新增公开谱本统一保存为 MusicXML（含 MXL）或 LilyPond（`.ly`）。扫描件可作底本，音频与 MIDI 可辅助对照，均不单独计入可跟谱作品。

- **逐版本看授权。** 默认选公有领域状态已核实的版本、[CC0](https://creativecommons.org/publicdomain/zero/1.0/)、[CC BY](https://creativecommons.org/licenses/by/4.0/) 和可履行[相同方式共享](https://creativecommons.org/licenses/by-sa/4.0/)条件的谱本。保留原作者、制谱者、来源、授权版本、修改说明与文件 SHA-256。改编版按适用条款共享。原作、现代排谱、分析标注、采样和录音分别核验。
- **让他人能再发布。** 项目免费使用，默认公开包也希望允许他人自由改编和再分发。带非商业限制的材料（如 [DCML 的贝多芬钢琴奏鸣曲集](https://github.com/DCMLab/beethoven_piano_sonatas#license)）、禁止改编、仅个人使用或权属不明的谱本，不自动并入。可另寻开放版本或取得明确授权。项目代码许可与资产许可分开记录。

## 本地校谱

使用 Node.js 24 和 Python 3.10 以上，在仓库根目录运行 `npm ci` 安装依赖。首条命令可离线复现[六份样谱的校验记录](../artifacts/repertoire/local-check.jsonl)。其余命令演示如何对照同一底本发布的 MIDI。先按[底本记录](../artifacts/repertoire/vision/draft.json)核对参考文件的 SHA-256，重复校对时复用本地文件。

```sh
npm run --silent scores:check -- --strict-ornaments artifacts/repertoire/vision/Nocturne.mxl catalog/works/editions/*.ly
work="$(mktemp -d)"
curl -fsS https://www.mutopiaproject.org/ftp/ChopinFF/O9/chopin_nocturne_op9_n2/chopin_nocturne_op9_n2.mid -o "$work/chopin.mid"
echo "e202d3941ce5f26397f57f59f0e2e4e3ad9e19061fa3c4dc596c5ee6a6a2548e  $work/chopin.mid" | shasum -a 256 -c - &&
npm run --silent scores:check -- --expect-ornaments 11 artifacts/repertoire/vision/Nocturne.mxl --reference "$work/chopin.mid" > "$work/comparison.jsonl"
```

[本地命令](../scripts/repertoire/check.mjs)在一个 Node 进程里调用项目的 MusicXML 导入器和 LilyPond WASM 编译器，不启动开发服务器，也不用等待播放。输出每文件一行 JSON。批量中某份导入失败会标出错误并继续，最终退出码非零。对照模式先输出参考文件摘要，再输出谱本结果。核验来源和摘要后再解释差异。

- `sha256` 核对文件本身，`pitchHash` 核对起音的音高序列，`eventHash` 同时包含拍位和时值。不同包装可能是同一份音乐。同指纹先查重，不同指纹仍需检查反复、移调、别名及版本差异。
- `ornaments` 是按演奏顺序关联的记号数。`ornamentCheck.printed` 统计由 LilyPond 排版图形识别的记号，`extraAttacks` 是原速下增加的起音数，`issues` 提示未关联、未支持或未展开的记号。`--strict-ornaments` 会在发现问题时返回非零退出码。对已逐项核对的单曲可用 `--expect-ornaments N` 同时检查数量。实际写成小音符的倚音单独核对。未知的自定义图形仍需看谱，空报告不代表所有符号都已识别。
- `pitchOnset`、`pitchOnsetDuration` 分别逐音精确匹配起拍与含时值的结果，和弦逐音计数。数组依次为 MIDI 音高、以四分音符为单位的起拍及可选的持续拍数。差异示例最多列十个，计数覆盖全曲。成功退出仅说明文件可解析。时序差异要回查，未展开的装饰音、自由华彩、反复和不同版次都会影响统计。
- 每份成稿核对首尾、调拍、段落、手别、内声部、延音、踏板与装饰。无同版 MIDI 时检查各声部每小节实际时值，注明弱起、跨小节和自由节拍的例外。用本地排版工具逐行对照，必要时用项目音色离线合成难段。MIDI 不能替代谱面复核。
- 只有 PDF 时优先按谱表直接视觉转写，可辅以 [Audiveris 流程](works/review/README.md)。保留底本哈希、页码到小节的对应、首稿、改动和存疑点。先存首稿再开参考谱。评估识谱能力时另选未见过的清晰印刷谱、旧扫描和复杂复调样本，分开报告初读和校订结果。

### 已验证样本

[肖邦钢琴曲校订与浏览器验收](../artifacts/repertoire/chopin-solo/README.md)覆盖 12 份首版数字谱和 4 份据公版扫描件录制的新谱。三部奏鸣曲、Op. 7 和 B. 16 两套玛祖卡、三首苏格兰舞曲均有分曲对照。[逐行读谱记录](../artifacts/repertoire/chopin-visual/README.md)收录最后 13 份谱，含 Op. 71 第 2、3 首。肖邦独奏清单已有 209/209，另有 Op. 22 钢琴版。

[肖邦 Op. 9 No. 2](../artifacts/repertoire/vision/README.md) 的视觉校订稿共有 1,242 次起音。与上面同版 MIDI 对照，1,234 次音高、起拍一致，1,221 次连时值也一致。第 13 和 21 小节的连续倚音已按顺序起音，仍有 21 项起拍或时值差异。两份谱本各有 11 处装饰记号，见[演奏与缓存回归](../artifacts/repertoire/virtuoso/README.md)。这个样本开头已见过参考，不能外推为其他乐谱的准确率。同曲的应用内 LilyPond 版本有 1,243 次起音，不能混用两版报告。

[应用内五份谱本的浏览器记录](../artifacts/repertoire/compilation.jsonl)和[同版演奏核对](../artifacts/repertoire/publisher-midi.json)用于回归。两首肖邦夜曲仍有起音差异，巴赫 BWV 893 的版本也要按乐句而非相同小节号对齐。曲序已齐和演奏校订是两个维度。

## 发布检查

1. **保留出处。** 记录稳定的作品页、分曲位置、谱本 ID、编制、版本、出版与制谱信息、源链接和哈希、许可版本和链接、改动、成品哈希。新制谱记录贡献者。无公开授权的私人材料不上传、不进入公开证据包。未过校验的谱本留在本地待审目录。
2. **按路径接入。** 修复已有谱目的对应关系时维护 [identifications.tsv](works/identifications.tsv)、[collections.tsv](works/collections.tsv) 或 [positions.tsv](works/positions.tsv)。扩充分曲对照时检查 [coverage.py](../scripts/repertoire/coverage.py) 中的系列定义与章节数。少量自包含 LilyPond 可按[应用内清单](works/editions/manifest.json)保留 `pageId` 和已确认的 `position`。MusicXML 和批量曲集走[公开曲谱馆](README.md)的可恢复清单。先用 `node scripts/import-catalog.mjs --plan --manifest "$manifest" --files "$files"` 检查公开批次。
3. **重建关联。** 修改公共清单、映射或分曲范围后依次执行下方命令。只变更应用内谱本时可直接运行最后一条。检查新增谱本能从作品页与作品集打开，必要时按[作品集说明](works/README.md#作品集封面)更新开头数据和封面。确认索引、曲序和版本选择没有回退。
4. **成批验收。** 用[浏览器导入与排版检查](../scripts/audit-catalog-files.py)的 `--engrave` 或 [LilyPond 编译检查](../scripts/audit-lilypond.py)批量复验成稿。对新曲集、结构复杂和发现过问题的谱本，在真实播放器抽查搜索、曲序、起播、定位、难段和结尾、和声跟随、跨曲连播。记录样本与截图，未实际检查的项目要注明。无需在每次校音时打开页面或等全曲结束。
5. **区分发布与验证。** 在已有权限和任务范围内发布。公开批次先核实免费容量，上传并回读 R2 对象，哈希相符后再应用 D1 目录。失败时保留批次证据，检查已有对象和记录再续做。应用内版本检查对应部署。按[线上验证脚本](../scripts/verify-collections.py)的 `--manifest` 和 `--play` 或实际作品页复查。提交代码、部署成功和曲目上线分别报告。

```sh
python3 scripts/repertoire/match.py
python3 scripts/repertoire/coverage.py
python3 scripts/repertoire/database.py
npm run catalog:works
```

每批在进度表追加已核范围、来源、未解决项和下一动作。保留本地校谱报告与浏览器证据，公布可再分发的部分。最后执行 `npm run scores:next` 确认后续任务。
