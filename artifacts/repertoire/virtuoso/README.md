# VirtuosoNet 与乐谱装饰音回归

[桌面键盘调节](library-controls.png) · [触屏调节](xml-controls.png) · [浏览器导出摘要](results.json) · [六组装饰音样本](note-ons.json) · [同版 MIDI 对照](reference.jsonl)

在本地构建预览用 Chrome 验证。桌面宽度为 1280 像素，手机采用 390 像素宽的触屏模拟。按弱起后第一个完整小节起算。

- 肖邦《降 E 大调夜曲》Op. 9 No. 2 的[曲库版](../../../catalog/works/editions/chopin_op9_2.ly)有 1,243 次书写起音。使用附在音符上的图形记号后，识别到的装饰记号从 9 处增加到 11 处。VirtuosoNet 种子 42 的第 2 小节由单个 C 变为降 D、C、B、C，第 15 小节由单个 F 变为 F、G 交替 12 次。全曲导出由 1,279 次变为 1,293 次起音。起音次数随速度、种子和风格设置而变。
- 在作品目录打开同曲，原谱首播和刷新后的缓存播放均有 1,306 次起音，保留降 E 大调，导出摘要一致。巴赫 BWV 988 咏叹调用预编译谱本核查，两条羽管键琴音轨保留，起音从 418 次增至 482 次。
- 以[校谱实验的 MusicXML](../vision/README.md)独立核对第 13、21 小节。原谱演奏中的 G、降 B、降 E 各自依次起音。按[同版对照方法](../../../catalog/REPERTOIRE.md#本地校谱)检查展开装饰之前的 1,242 次起音，其中 1,234 次音高和起拍一致，1,221 次连时值也一致。仍有 21 项时值或起拍差异。
- 浏览器测试分别调节七个参数并导出，检查播放位置继续前进。选择「明晰」后，生成前设置与演奏室调节的 MIDI 一致。恢复原演奏后与原始文件逐字节相同。保存后刷新，重开的调整版与保存前文件也相同。
- 另用 LilyPond、MusicXML、指定拍数的颤音、巴赫 BWV 772 与 BWV 988、莫扎特 K.545 第一乐章验收。每份谱分别导出原谱、AI 演绎和琶音还原版。

## 复查

在仓库根目录准备项目运行资源和 Chrome。执行 `npm run typecheck && npm run build`，另开终端运行 `npm run preview -- --port 4898 --strictPort`。作品目录需要访问曲库 API。

```sh
out="$(mktemp -d)"
uv run --no-project --with playwright --with mido python scripts/verify-virtuoso-style.py http://127.0.0.1:4898 "$out"
uv run --no-project --with playwright --with mido python scripts/verify-ornaments.py --url http://127.0.0.1:4898 --output "$out/regression" --model virtuosonet
npm run --silent scores:check -- --expect-ornaments 11 catalog/works/editions/chopin_op9_2.ly
```

MIDI 摘要用于对比同次运行内的几种操作。其他浏览器或计算后端可能产生数值差异。装饰音的时代风格和旋律位置采用规则估计，谱面明示的参数优先。自定义排版图形、极短的主音及多声部交叉仍需看谱试听。
