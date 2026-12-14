# 贝多芬钢琴奏鸣曲、舒曼《童年情景》与布格缪勒 Op. 100

[逐谱清单](catalogue.tsv)按作品、乐章、作品集地址、谱本和 SHA-256 对照。贝多芬沿用常见编号的 32 首钢琴奏鸣曲，计入《华尔斯坦》的引子和 Op. 101 的慢乐章，合计 102 个乐章。选目不含早期选帝侯奏鸣曲、改编或未完成作品。

| 范围 | 以前已有独立谱 | 新增独立谱 | 顺序播放 | 另存整谱 |
| --- | ---: | ---: | ---: | ---: |
| 贝多芬 32 首奏鸣曲 | 34 | 68 | 102 | 5 |
| 舒曼《童年情景》 | 12 | 1 | 13 | 0 |
| 布格缪勒 25 首简易进阶练习曲 | 24 | 1 | 25 | 0 |

原有贝多芬分乐章谱中 10 份已定位，另 24 份补定位。第 16、21、24、30、31 首的原整谱由独立按钮打开。第 24 首已有分乐章谱，其他四份各拆为三个乐章。新谱使 13 个此前无谱的贝多芬作品页可播放。其余新增谱对应已有关联的作品页。

## 来源与校订

- [非商业展示版](../../../catalog/editions/beethoven-nc/README.md)含 50 份 DCML 和 4 份 ASAP。按 CC BY-NC-SA 4.0 单列，下载和分享时保留署名、许可和改动。第 1、5 首的第二乐章和第 23 首第一乐章在这批补齐。
- [其他独奏谱](../../../catalog/editions/piano-completions/README.md)含 12 份分谱、2 份印本重排和 Noctave 的 2 份原文件。舒曼《孩子入睡》为 CC BY 4.0，其他 15 份为 CC0 1.0。
- [来源对照](source-review.json)记录制作时的核查。DCML 的 124,861 个音头在初次导出的 MusicXML 与上游音符表之间按小节、音级和装饰音类别比较，未计后加的回奏和震音展开。时值差异包括后倚音挂接位置和成对震音，音区差异集中于八度移记和同音级配对。来源对照和最终播放检查分开保留。
- 第 28 首第三、四乐章先识读 Durand 版印本，再用 Craig Stuart Sapp 参考数据校核音高、时值与延音，按图重建谱面。第三乐章 28 小节，重点为第 20 小节华彩、6/8 拍回忆段与末尾颤音。第四乐章 334 小节，核对第 5 小节反复起点、85–86 小节两种结尾、96 小节起的赋格及末页低八度。书面小节数与按反复展开的播放位置不同。
- 保留已有版本的编辑选择。速度缺省处加入演奏速度，重排版没有逐项复刻原指法、踏板、表情和页面布局。此批验收确认版本、曲序、导入、排版与抽段发声，不能代替逐音人工审校或全曲听审。

## 颤音与声部

播放器只在配对的同声部波线之间延续颤音。缺少终点或终点落到另一声部时，起音和延音仍保留。按实际谱面移除重复的隐藏演奏音，将部分印在休止符上的颤音移给对应声部，合并同一延音中的重复符号。第 16 首第二乐章从误触发的 2,549 次恢复为 29 次，第 21 首第三乐章从 2,589 次恢复为 27 次。两处均列入复验。其余已收录的乐章与整谱不更换文件。

## 重跑

在仓库根目录执行。使用 Chrome 和 uv，先运行 `npm ci`。排版报告需要另开终端运行 `npm run dev`。以下操作不写远程曲库。

```sh
A=artifacts/repertoire/beethoven-sonatas
npm run --silent scores:check -- --strict-ornaments catalog/editions/beethoven-nc/*.mxl catalog/editions/piano-completions/*.mxl > "$A/offline.jsonl"
for group in beethoven-nc piano-completions; do
  uv run --no-project --with playwright python scripts/audit-catalog-files.py "catalog/collections/$group.json" catalog/editions --engrave --dev-origin http://127.0.0.1:5173 --output "$A/$group-browser.json"
done
python3 "$A/check.py"
out=$(mktemp -d)
uv run --no-project --with playwright python "$A/browse.py" https://opuslin.uk "$out"
uv run --no-project --with playwright python "$A/verify.py" https://opuslin.uk "$out"
python3 "$A/check.py" "$out" "$out/playback.json"
```

[严格校谱](offline.jsonl)、[非商业版排版](beethoven-nc-browser.json)与[其他版本排版](piano-completions-browser.json)覆盖 70 份新谱，共 514 页。校验文件摘要、音符数量、演奏音高序列和装饰音。浏览器按每套作品的实际队列起播，在约 78% 处检查音频输出、音符触发和高亮小节，再定位到末尾检查自动接续或停止。整谱逐份单独起播。34 个作品页及对应作品集分别走搜索入口，另外检查两个旧地址。
