# 参与 Pianora 校谱

按[免费曲库建设计划](../../REPERTOIRE.md)继续时，先在项目根目录运行 `npm run scores:next`。上次进度保存在 [progress.tsv](progress.tsv)，不会随索引重建而覆盖。整套补谱时先[集中整理谱源](../../REPERTOIRE.md#批量补谱流程)，按曲[增量校谱](../../REPERTOIRE.md#增量校谱)，成稿合并后再做浏览器验收。

从[剩余分曲缺口](gaps.csv)挑一首，或者在[候选队列](queue.csv)找感兴趣的作曲家。也欢迎只提供出处、纠正作品名，或指出某一小节的错音。

在 Pianora 的作品页点「参与校谱 · GitHub」，会打开带有作品编号、来源和已知缺口的草稿。先用编号在[公开问题列表](https://github.com/fjswhl/pianora/issues)查重。提交时写明乐章、页码或小节、底本链接、作者或制谱人、许可，以及准备核对的范围。点击入口不会自动发帖。请勿上传私人文件、个人信息或未确认可分享的谱件。

## 如何读两张表

- [gaps.csv](gaps.csv) 从公开目录的 [411 个分曲位置](../coverage.csv)减去已补上的位置。肖邦 Op.9 第 1、2 首各补一个位置，巴赫 BWV 893 前奏曲的两个版本只补一个位置。这 411 个位置已全部有谱。贝多芬 32 首奏鸣曲按 102 个乐章计算，另存的 5 份整谱不重复计数。见[逐份对照](../../../artifacts/repertoire/beethoven-sonatas/README.md)。德彪西独奏在分曲表的 81 个位置已齐，另有 1 首独立收录，见[逐曲清单](../../../artifacts/repertoire/debussy-dcml/README.md)。肖邦 Op. 71 的三首波洛奈兹已齐，见[逐曲核对记录](../../../artifacts/repertoire/chopin-visual/README.md)。先检查整谱、别名和改编，再判断是否缺谱。
- [queue.csv](queue.csv) 汇总原始候选中没有关联谱目的 218 个页面和 226 个附件。90 页有 MXL 文件名，另 128 页只有压缩包线索。按优先动作分为 86 页核验 MXL、117 页检查压缩包、14 页核对编制或选段、1 页已有替代谱本。乔普林《贝蒂娜》使用独立的 [Mutopia 版本](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=463)，没有下载或审核该页的 IMSLP 附件。
- 用 `page_id` 和 `groups` 的「组号.组内序号」回查[逐附件记录](../candidates.csv)。`labels` 是页面标签。逐一确认文件内声明、底本、制谱人、授权范围和署名方式。仅凭扩展名、同组 PDF 或作曲家年代无法确认具体文件可用。
- 运行 `npm run catalog:works` 会重建这两张表。把认领和校订记录留在对应的 GitHub 讨论中，避免在生成的 CSV 里手工改状态。

## 如何交一份谱

1. 优先找原生 MusicXML（含 MXL）或 LilyPond 源文件，核对编制和首尾。独奏原作、改编、四手联弹要分开。演奏录音和 MIDI 可辅助听审，不能单独填补谱面缺口。
2. 保留可追溯的原始链接、文件 SHA-256 或固定提交、版本、作者、制谱者、许可链接、改动说明和新文件 SHA-256。参考[新增版本清单](../editions/manifest.json)。同一乐章的多个版本使用相同的页面 ID 和分曲位置。
3. 用 Pianora 的导入功能在本机检查每一页。对照原版核对谱号、双手和内声部、节拍、反复、连线、装饰音、踏板、开头和结尾。试听并检查跟谱位置。标注仍有分歧的小节，附浏览器验证报告和校对说明。
4. 提交修改时引用认领记录。由维护者核对权利、音乐内容、重复版本与浏览器表现。首批应用内谱本使用自包含的 `.ly`。MusicXML 和后续曲库批次走[曲库导入流程](../../README.md)。待审文件不要放进应用、公开资源目录或发行清单。

## 只有 PDF 时怎样试做

### 逐行读谱

1. **分好页面。** 确认具体底本、使用条件和文件哈希。同一册只渲染一次，按谱本 ID 记录页码、谱行与小节范围。可按曲并行处理。若一曲跨页，交接处带上前后谱行，核对延音、谱号、调拍、八度线与跨页连音。
2. **先定节拍和段落。** 标弱起、变拍、反复、不同结尾和返始。先写出按印本顺序排列的小节，再分别录入左右手及内声部。把书写小节和展开后的演奏顺序分开核对。
3. **复用经核对的音型。** 伴奏或节奏相同时可复用录入逻辑，逐次回看低音、和弦转位、临时记号、声部交叉和句尾差异。改了共用写法就重生成受影响的小节。不要用相似段落补猜模糊音符。
4. **保留可复核的首稿。** 记录已见过的参考材料，保存首稿和摘要后再与同版 MIDI 或其他版本对照。逐小节检查每个声部时值，重排后对照原图，标出修订、取舍和仍不确定的地方。用[肖邦逐曲记录](../../../artifacts/repertoire/chopin-visual/proof.json)查看页码、小节、哈希与排版结果的对应方式。

### 可选的自动识谱

用户指定直接读谱时跳过这一步。其他情况下可先选一页有代表性的难段试识别，比较谱表、声部、小节边界和时值。若反复错分声部、漏音或超拍，保留问题页与原因，转为读图录入。已有失败记录时，只有底本质量或识别条件改善才值得重试。

下面的例子使用 [Mutopia 1590](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1590) 的 [A4 版](https://www.mutopiaproject.org/ftp/ChopinFF/O9/chopin_nocturne_op9_n2/chopin_nocturne_op9_n2-a4.pdf)，由 Renato Biolcati Rinaldi 制谱，按 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) 提供。已知有数字原谱，适合作为对照。

准备好 [Audiveris 命令行](https://audiveris.github.io/audiveris/_pages/guides/advanced/cli/)，在项目根目录运行。下例假定本机已有 PDF，开发服务运行在 5173 端口。处理其他作品请复制 [op9-2.json](op9-2.json) 并填写本次实际使用的版本。工具只检查字段、许可标签和文件哈希，仍需维护者审查。

```sh
work="$(mktemp -d)"
python3 scripts/repertoire/omr.py /path/to/op9-2.pdf catalog/works/review/op9-2.json "$work/draft" --audiveris /path/to/Audiveris
uv run --no-project --with playwright python scripts/audit-catalog-files.py "$work/draft/draft.json" "$work/draft" --dev-origin http://127.0.0.1:5173 --engrave --output "$work/browser.json"
```

`raw/` 下保留 Audiveris 工程和原始导出，供逐页修订。日志和工程可能含本机路径，留在本地。校订后可以将最后一项 `--audiveris /path/to/Audiveris` 改成 `--from-export "$work/draft/raw"`，另选新输出目录重新检查。脚本只生成待审 MXL 和 `draft.json`，不会发布或改变收录状态。

本次 Audiveris 5.11.0 的[识别稿与验证报告](../../../artifacts/repertoire/omr/)显示三个声部的小节数分别为 35、36 和 26。Pianora 能排版并解析出 430 个演奏音符，发布者 MIDI 有 1,242 个。该稿仅作失败样本。反复、连音和演奏版本也可能改变音符数，不能用二者之比估算识别准确率。

同一底本的[全曲视觉转写实验](../../../artifacts/repertoire/vision/README.md)记录了首稿和校订结果。可下载压缩 MusicXML、三页打印谱，并复查倚音与前音的 25 项时序差异。
