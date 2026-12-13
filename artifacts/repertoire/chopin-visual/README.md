# 肖邦独奏谱 · 逐行读谱

从 197 份公开谱开始。按[缺谱表](../../../catalog/works/review/chopin-solo.tsv)逐一校订。用原始图像阅读音符、附点、反复、装饰、跨行谱号和内声部，按声部独立累计时值，重新编写双谱表 MusicXML。识别器的草稿未用作发行谱。公版作品的音符由 Pianora 重录，录入部分按 CC0 1.0 提供。版本、链接、改动、原始与成品摘要见[清单](../../../catalog/collections/chopin-solo.json)。

[逐曲记录](proof.json)含底本页码、小节对应、初稿和定稿摘要、各小节音头数、排版页数和播放解析摘要。音头数包括和弦与倚音，延音合并后的实际起音数可较少。转写以音高、节奏、声部和段落为主。省略指法，力度、踏板、装饰音和连线依录入谱解释。播放速度经过编辑，播放器顺读谱面，不自动展开反复与返始。逐行读谱仍可能有误，浏览器用例验证播放行为，不代表逐音试听。

## 第一批

[7 份本地播放报告](local-27.json)覆盖分曲检索、曲集、真实发音消息、后段定位、跟谱和最终停止。B.85 另用 390 像素触屏宽度。版本交叉复核用 B.151 的 #925237、B.73 的 #925221、B.133 的手稿 #546254 和 B.86 的手稿 #11523。先前识谱尝试与上述资料在首稿前已可见。

- B.151 留一拍弱起，旋律下的长音独立成声部。B.133 按第二个弱起换段，左手接过旋律。
- B.73 保留两次不同的节奏和两组结尾。B.85 的 21、23、25 小节左手写成三声部，44 小节有变奏。
- B.86 按印本完整写出 41 小节，核对 11、12、32 小节内声部与还原、重降。B.3 核对高音谱号的 Trio。B.5 第 3 和 29 小节按八度标示的实际音高录入，保留左右手交叉换谱号。

## 复验

从仓库根目录，在开发服务启动后运行。末尾参数是从零开始的清单起点，20 跳过本次视觉录谱之前的版本。

```sh
work=$(mktemp -d)
python3 scripts/restore-collection.py catalog/collections/chopin-solo.json "$work/files"
npm run --silent scores:check -- --strict-ornaments "$work"/files/chopin-solo/*.mxl
uv run --with playwright python scripts/audit-catalog-files.py catalog/collections/chopin-solo.json "$work/files" --dev-origin http://127.0.0.1:5173 --engrave --output "$work/engraved.json"
uv run --with playwright python artifacts/repertoire/chopin-visual/verify.py https://opuslin.uk "$work/browser" 20
```
