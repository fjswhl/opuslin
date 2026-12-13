# 免费曲库建设计划

目标是让听众搜得到、听得全、看得懂。优先补齐一套作品的最后几个缺口，让已有的谱本也变得好找、好听。收录进度要能回答「这部作品现在哪几个乐章可以听」。

[产品计划](../PRODUCT.md) · [钢琴作品目录](works/README.md) · [现有曲集清单](collections/) · [恢复、验证与发布](README.md)

第一版目录按 IMSLP 页面 ID 归并，保留所有编制标签。现在优先查[剩余分曲缺口](works/review/gaps.csv)和[逐页校谱队列](works/review/queue.csv)，按[校谱指南](works/review/README.md)确认编制和乐章。下表保留原始公开曲库的基线，应用内新增的 5 份谱本已补上肖邦 Op.9 的前两首、BWV 893 的前奏曲（两个版本）以及乔普林《贝蒂娜》。重点曲集 222 个分曲位置中，缺少独立谱目的位置由 15 个降至 12 个。

## 从哪些作品开始

2026-12-13 对照[线上目录](https://opuslin.uk/api/catalog/scores?limit=64)与仓库 `9aee3cc` 的 [种子清单](seed/manifest.json) 和 22 份追加清单。逐页读到 `next` 为空，2,707 个曲谱 ID 的作曲家、曲名、作品集和文件路径均相符。按 [现有校验脚本](../scripts/verify-collections.py) 排除「原创钢琴小品」与「流行钢琴改编」，有 **2,696 条古典谱目**，包括 1,030 份 LilyPond 与 1,666 份 MusicXML（含 MXL）。

这些是目录记录，可能分别代表一个乐章、整部作品、改编或不同版本。下表按指定曲集的编号核对目录，尚未逐份听审。数字随新批次更新。

| 先后 | 曲集 | 目录覆盖 | 下一步 |
| --- | --- | --- | --- |
| 1 | 肖邦[夜曲 Op. 9](https://imslp.org/wiki/Nocturnes%2C_Op.9_%28Chopin%2C_Fr%C3%A9d%C3%A9ric%29) | 1 / 3 | 已有 No. 3。补 No. 1 和 No. 2，同时验证「肖邦第二夜曲」「降 E 大调夜曲」「Chopin Op.9/2」 |
| 1 | 巴赫《平均律钢琴曲集》[上册](https://github.com/ksnortum/bach-well-tempered-1)与[下册](https://github.com/ksnortum/bach-well-tempered-2) | 48 / 48、47 / 48 | 按 BWV 846–893 各一首前奏曲和一首赋格清点。仅缺 BWV 893 前奏曲，赋格已在库 |
| 1 | 舒曼《童年情景》Op. 15、布格缪勒《25 首练习曲》Op. 100 | 12 / 13、24 / 25 | 分别核对第 12 首《Kind im Einschlummern》和第 1 首《La candeur》。同页现有排谱附件对应其他曲目改编 |
| 2 | 德彪西《前奏曲》[第一册](https://imslp.org/wiki/Pr%C3%A9ludes%2C_Livre_1_%28Debussy%2C_Claude%29)与[第二册](https://imslp.org/wiki/Pr%C3%A9ludes%2C_Livre_2_%28Debussy%2C_Claude%29) | 9 / 12、8 / 12 | 第一册查缺 7、9、11，第二册查缺 3、8、10、11。先核对法文曲名及别名，再找缺谱 |
| 2 | 贝多芬的 [32 首钢琴奏鸣曲](https://github.com/DCMLab/beethoven_piano_sonatas#overview) | 先补三部各缺一个乐章的作品 | 第 1 首 Op. 2 No. 1 缺 II，第 5 首 Op. 10 No. 1 缺 II，第 23 首《热情》缺 I。其余逐部检查整谱内含的乐章 |
| 并行整理 | 肖邦前奏曲 Op. 28、练习曲 Op. 10 与 Op. 25 | 24 / 24、12 / 12、12 / 12 | 编号已齐，先做曲序、别名与完整连播验收。用这些现成曲集检验搜索体验 |

**区分搜不到和没收录。** 同日线上[搜「肖邦夜曲」](https://opuslin.uk/api/catalog/scores?q=肖邦夜曲)返回 0 条，[搜「肖邦 夜曲」](https://opuslin.uk/api/catalog/scores?q=肖邦%20夜曲)返回 19 条。这 19 条中还包含 Op. 72 的葬礼进行曲和舞曲，因为合集名含「夜曲」。缺口要用作品编号、乐章和实际谱面复核。

## 首批候选谱试验

以下三首作品都有免费数字谱。四个版本只在本地试过，未写入公开目录。制谱者、版本、修改说明与许可应随对应谱本保存。

| 作品 | 来源与谱本许可 | Chrome 本地试验 |
| --- | --- | --- |
| 肖邦 Op. 9 No. 1 | [Mutopia 582](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=582)，Benjamin D. Esham，[CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/) | 旧语法适配后 5 页，1,718 个演奏音符 |
| 肖邦 Op. 9 No. 2 | [Mutopia 1590](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1590)，Renato Biolcati Rinaldi，[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | 旧语法适配后 3 页，1,243 个演奏音符 |
| 巴赫 BWV 893 前奏曲 | Knute Snortum 的 [Altnikol 抄本版](https://github.com/ksnortum/bach-well-tempered-2/blob/27f5de11ef2458d93238217b10f2e98a1782aa7e/prelude-24a-bwv-893-individual.ly)和[手稿版](https://github.com/ksnortum/bach-well-tempered-2/blob/27f5de11ef2458d93238217b10f2e98a1782aa7e/prelude-24b-bwv-893-individual.ly)，[CC BY-SA 4.0](https://github.com/ksnortum/bach-well-tempered-2#license) | 合并依赖并移除可选的 MIDI 后处理后，各 3 页，分别 873、876 个演奏音符。计一个缺口 |

两份肖邦原文件直接编译都失败。试验副本处理了旧版踏板、移高八度、连桁、断奏及文字标记语法。四份谱均在本机完成导入、谱面显示、起播及演奏室自动和声高亮切换。该检查只覆盖开头，不能据此判断整曲演奏或和声准确。

**入库前要解决的细节。** 肖邦 Op. 9 No. 1 的跟谱页和演奏室页头分别显示 86、85 小节，No. 2 分别显示 36、37 小节。先复核弱起、自由节拍段和两个视图的计数规则。巴赫两版分别显示 33 和 66 小节，切换时不能直接沿用小节号。对照底本核对节拍、反复和乐句位置，再决定默认版本。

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

## 维护公开版本

1. **建缺口表。** 记录作曲家、作品编号、乐章顺序、常用名、编制、已有谱本 ID 与缺口。先解决别名、错分、重复和已收录整谱未分章的问题，再找新谱。按「用户点名」「只缺少量乐章」「已有可靠谱源」排先后。
2. **逐版本看授权。** 默认选公有领域状态已核实的版本、[CC0](https://creativecommons.org/publicdomain/zero/1.0/)、[CC BY](https://creativecommons.org/licenses/by/4.0/) 和可履行[相同方式共享](https://creativecommons.org/licenses/by-sa/4.0/)条件的谱本。保留原作者、制谱者、来源、授权版本、修改说明与文件 SHA-256。改编版按适用条款共享。原作、现代排谱、分析标注、采样和录音分别核验。
3. **让他人能再发布。** 项目免费使用，默认公开包也希望允许他人自由改编和再分发。带非商业限制的材料（如 [DCML 的贝多芬钢琴奏鸣曲集](https://github.com/DCMLab/beethoven_piano_sonatas#license)）、禁止改编、仅个人使用或权属不明的谱本，不自动并入。可另寻开放版本或取得明确授权。项目代码许可与资产许可分开记录。
4. **校谱和试听。** SHA-256 查相同文件，音高与节奏指纹查相似演奏，人工判断版本关系。比对底本首尾、段落、小节、反复、装饰音、延音和双手声部。检查有谱有声、音符定位、和声同步与自然结束。保留截图和逐谱报告。分别记录技术检查和音乐校订结果。
5. **按曲集发布。** 在 [collections/](collections/) 留可恢复的清单。用 [LilyPond 浏览器校验](../scripts/audit-lilypond.py) 或 [MusicXML 导入与排版校验](../scripts/audit-catalog-files.py) 逐谱验证，依照[导入流程](README.md)先回读校验存储对象，再更新目录。用 [线上验证脚本](../scripts/verify-collections.py) 和真实播放器检查搜索、打开、连播及跟谱。复验后再标为已补齐。

每批公布新增的唯一作品数、补齐的乐章、完成的整套作品、尚缺曲目和退回原因。保留退回记录，便于下次升级编译器或找到新底本时重新检查。免费渠道能降低授权采购成本，仍需为校谱、计算、存储和流量安排预算。优先保存小体积的谱本与播放数据，复用本地钢琴音色，按需获取文件。
