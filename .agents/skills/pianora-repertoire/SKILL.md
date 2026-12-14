---
name: pianora-repertoire
description: 在 Opuslin 仓库查钢琴曲库缺口、续补单曲或整套作品、从开放数字谱或印刷谱制作 MusicXML、校对 LilyPond。用于按计划补谱、视觉识谱、核实收录进度与批量验收。
---

# Opuslin 曲库补谱

在仓库根目录读[补谱计划](../../../catalog/REPERTOIRE.md)和[进度表](../../../catalog/works/review/progress.tsv)。只问缺口或进度时只读查询。先用现有快照，按需扩大预览范围。

```sh
npm run scores:next
npm run --silent scores:next -- --limit 12 --json
```

## 确定本次范围

- 泛指「按计划继续补」时默认续做两个任务，优先在办项。用户点名曲目、数量、作曲家或整套时按指定范围推进到底。`--limit` 只控制预览条数。整套先核定曲序和分母，查全谱、别名、其他版本与已有定位，能修关联就不重复制谱。
- 按[批量补谱流程](../../../catalog/REPERTOIRE.md#批量补谱流程)一次列出任务键、位置和版本。分曲用 `2799:12`，候选页用 `page:7743`，系列清点用 `series:beethoven-sonatas`。先读各键最后一行，修改目录前登记。中断后核对本地成稿、已发布对象与现有报告，从未完成的步骤续做。
- 默认收古典钢琴独奏原作，交付 MusicXML（含 MXL）或自包含的 `.ly`。不拿改编、片段、其他编制或私人文件填数。受阻时记录查过的具体版本、原因、重启条件，继续其他曲目。

## 集中找谱，按曲校订

1. 先查[候选附件](../../../catalog/works/README.md#可编辑谱与许可)，再找[开放谱源](../../../catalog/REPERTOIRE.md#去哪里找免费谱源)。按底本归并下载和页面渲染，复用已核实的文件。逐版本留存编制、完整性、制谱者、署名、许可链接、源文件与成品 SHA-256、改动。
2. 独立曲目可并行取材、转写和检查，每首使用独立工作目录，最后统一合并映射与进度。按用户指定的识谱方式处理。仅有 PDF 时按[视觉转写步骤](../../../catalog/works/review/README.md#逐行读谱)读双谱表。保留首稿再对照其他版本或同版 MIDI，注明已见材料。自动识谱反复错分声部或超拍时直接读图。
3. 迭代时调用[增量校谱脚本](scripts/check_batch.py)，一次传入多份文件。仅首次创建工作目录，后续沿用同一缓存。下例只读仓库样谱，实际换成本批路径。

```sh
work="$(mktemp -d)"
python3 .agents/skills/pianora-repertoire/scripts/check_batch.py --cache "$work/checks" \
  catalog/editions/chopin-solo/*.mxl > "$work/review.jsonl"
```

4. 按[本地校谱](../../../catalog/REPERTOIRE.md#本地校谱)逐首核对声部时值、弱起、反复、延音与装饰音。检查退出码和 `ornamentCheck.issues`，回听疑点。已知次数或有同版 MIDI 时单曲用 `npm run scores:check -- 文件` 加 `--expect-ornaments 次数` 或 `--reference 同版.mid`。重新排版逐行核对，指纹或能播放都不能证明音符正确。

## 合并验收与交接

- 本地可以分组保存进度。默认合并做一次[发布检查](../../../catalog/REPERTOIRE.md#发布检查)，批末用 `npm run --silent scores:check -- --strict-ornaments 乐谱文件...` 完整检查本批，统一重建受影响的索引、验收真实播放器。用定位检查难段与结尾，仅在验证长时漂移等需要时等全曲播放。用户要求分阶段、容量受限或部分曲目长期受阻时可拆分交付，未通过的谱留在本地。
- 按已有授权发布。公开谱先回读 R2 核对哈希，再写 D1。核对实际部署与主站。检查失败先定位受影响范围，复用未受影响的证据。技能不授予生产写权限。
- 保留可复跑的命令、报告和关键截图。向进度表追加各键的证据与下一步，重跑 `npm run scores:next`。分别报告新增作品与谱本、补齐的位置与作品集、仅修关联、待核和受阻项，区分本地、已推送与线上可听。
