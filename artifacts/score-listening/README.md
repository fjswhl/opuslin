# 播放与跟谱检查

## 金色播放线

对照[调整前](cursor/before/cursor.json)和[调整后](cursor/cursor.json)的测量。Chrome 在每次屏幕刷新时读取播放时间和金线的屏幕坐标。各场景的 JSON 依次记录秒数、水平位置（CSS 像素）和谱行号。同行内检查停顿、消失、倒退和突跳。换行时允许回到下一行开头。另用键盘和触屏定位到音符，对比播放经过该音符的实际位置。

[手机上的肖邦夜曲](cursor/nocturne.png)使用 MusicXML 谱源、VirtuosoNet 演奏和系统减动设置。原谱测试使用固定速度的 LilyPond 乐谱，覆盖长音、休止、跨小节和换行。

## 演奏和谱面

[默认演奏](automatic/listening.png)可在谱面上方切换 VirtuosoNet 和原谱。手机上可以[跳过首次下载](automatic/pending.png)，也可在[模型不可用时重试](automatic/unavailable.png)。

[自动播放检查](automatic/listening.json)对比《月光小品》的自动版、原谱、再次打开和手动生成的 MIDI 摘要，并检查切歌、回退、重试、键盘与触屏操作。readyMs 从打开页面或操作曲谱选择器开始，到演奏版本和播放按钮可用为止。本次本机预览使用本地模型资源和线上曲库接口，耗时随网络和设备变化。[夜曲检查](performance/results.json)的 automaticMatchesManual 分别比对 LilyPond 与 MusicXML 版在相同设置下的自动和手动演奏。

[改动前的极端音域](before.png)同时出现了上方署名和相邻谱行的残片。[同一份谱子修复后](keyboard/extremes.png)可以看到独立的两行谱、八度线和同时按下的 A0 与 C8。

- [巴赫前奏曲](keyboard/bach.png)和[肖邦夜曲](keyboard/xml.png)展示所选版本里实际按下的琴键。[手机截图](keyboard/phone.png)使用 390 × 844 视口。
- [逐行测量结果](keyboard/keyboard.json)中的上、下余量以谱线间距为单位。浏览器取出跟谱窗口使用的 SVG，分开测量每行图形与可见范围。负数代表有图形被截断。整曲统计只计入 prelude、nocturne-ly 和 nocturne-mxl，其他项目复查指定片段或设备。
- [播放与保存](listening.json)记录键盘跳转、下载 MIDI、本机保存和再次导出的结果。[手机布局](mobile/walkthrough.json)记录各视口的页面宽度、钢琴键盘底部、播放栏顶部和越界元素。
- [演奏室](performance/keyboard-1366.png)在 1366 × 768 视口中展示两行谱与完整键盘。[VirtuosoNet 实测](performance/results.json)对照导出 MIDI 的按键与松键事件，核对回音、颤音及延音踏板下的按键状态。

在仓库根目录启动带曲库和音色资源的预览服务，运行以下命令。复查其他服务时调整 PIANORA_URL。

~~~sh
export PIANORA_URL=http://127.0.0.1:4899
export PIANORA_BROWSER=chrome
export PIANORA_ARTIFACTS=artifacts/score-listening
uv run --no-project --with playwright python scripts/verify-score-listening.py
uv run --no-project --with playwright python scripts/verify-score-cursor.py "$PIANORA_URL" "$PIANORA_ARTIFACTS/cursor"
uv run --no-project --with playwright --with mido python scripts/verify-auto-performance.py "$PIANORA_URL" "$PIANORA_ARTIFACTS/automatic"
uv run --no-project --with playwright python scripts/verify-keyboard.py "$PIANORA_URL" "$PIANORA_ARTIFACTS/keyboard"
uv run --no-project --with playwright python scripts/verify-mobile-listening.py "$PIANORA_URL" "$PIANORA_ARTIFACTS/mobile"
uv run --no-project --with playwright --with mido python scripts/verify-virtuoso-style.py "$PIANORA_URL" "$PIANORA_ARTIFACTS/performance"
~~~
