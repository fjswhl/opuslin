# 肖邦《降 E 大调夜曲》Op. 9 No. 2 全曲视觉读谱实验

[导入 Pianora 的 MusicXML 压缩谱](Nocturne.mxl) · [三页打印谱](Nocturne.pdf) · [出处和文件摘要](draft.json) · [浏览器排版记录](browser.json) · [逐音差异](comparison.json)

本次使用 [Mutopia 1590 的 A4 谱](https://www.mutopiaproject.org/ftp/ChopinFF/O9/chopin_nocturne_op9_n2/chopin_nocturne_op9_n2-a4.pdf) 的三页图像。逐行记录两手音符、和弦、时值和谱面记号，再生成 MusicXML。包括弱起和第 1–34 小节。第 32 小节为自由华彩，打印时跨两行。Pianora 自行排成四页。

首稿使用了先前已和 MIDI 核对过的开头三小节。余下部分按图录入后保存首稿，随后才逐项比对[同版 MIDI](https://www.mutopiaproject.org/ftp/ChopinFF/O9/chopin_nocturne_op9_n2/chopin_nocturne_op9_n2.mid)。未以 LilyPond 源文件或 Audiveris 结果生成谱子。这是已知作品的一次校谱实验，不能据此估算其他版本或扫描件的识别率。

## 首稿与校订

首稿共 1,241 次起音。按原始拍位逐个核对，其中 1,156 次音高和起拍匹配，1,144 次连时值也匹配。华彩入口提前一个四分音符，使整段及结尾的匹配数偏低。以图像和参考 MIDI 交叉核对后，主要修改如下。

- 第 6 小节右手两个高音改为 D♭6、C6。第 24 小节左手和弦补上 D4。
- 第 30、32 小节各有一个 C 仍受之前降号影响。第 31、33 小节拆出需要保持的内声部。
- 第 32 小节按图保留左手八个八分音符。右手第一组附点二分音符结束后留出一个四分音符的空隙，双手在延长记号处汇合。

校订稿通过 MusicXML 4.0 XSD 校验。谱面共 1,251 个带音高的音头，扣除 9 个延音线终点后有 1,242 次起音，含 15 个倚音。使用 Chrome 本地连续播放到结尾，进度到达 201.8 秒，最后一个和弦高亮，结束后回到开头。测试版本为 `c6f1c4f`。

## 结果和限制

| 在 Pianora 导入后与同版 MIDI 逐项比较 | 匹配次数 |
| --- | ---: |
| 各音高出现次数相符，不考虑时间 | 1,242 / 1,242 |
| 音高和起拍都相同 | 1,227 / 1,242 |
| 音高、起拍和时值都相同 | 1,217 / 1,242 |

匹配按四分音符的分数计算，同一时刻的和弦逐音计数。25 项差异包含 15 个倚音及 10 个前音。例如第 13、21 小节开头的 G、降 B、降 E 在 MIDI 中依次出现，当时的播放器将同组倚音安排在同一拍位。当时导出的 MIDI 还把降 E 大调的调号字段从 −3 写成 11，直接使用 MXL 可保留原调号。跟谱窗口中部分踏板标记会被裁切。

后续的[演奏回归](../virtuoso/README.md)保留原谱本，更新了倚音排时与原谱演奏的 MIDI 调号写入。上表是旧版本的核对记录。

MIDI 无法验证指法、分句、装饰音实际弹法和排版细节。该样本保留在校谱区，待独立复核。已有同版数字谱，未更改曲库或覆盖现有版本。

## 复查

在项目根目录启动 Vite，将端口换成实际值。使用本机 Chrome 和 Python Playwright，下载参考文件后，脚本先校验两个文件的 SHA-256，再调用浏览器中的 Pianora 导入器。

```sh
sample=artifacts/repertoire/vision
origin=http://127.0.0.1:5173
work="$(mktemp -d)"
curl -fsS https://www.mutopiaproject.org/ftp/ChopinFF/O9/chopin_nocturne_op9_n2/chopin_nocturne_op9_n2.mid -o "$work/chopin.mid"
uv run --no-project --with playwright python "$sample/compare.py" "$origin" "$work/chopin.mid" > "$work/comparison.json"
diff -u "$sample/comparison.json" "$work/comparison.json"
uv run --no-project --with playwright python scripts/audit-catalog-files.py "$sample/draft.json" "$sample" --dev-origin "$origin" --engrave --output "$work/browser.json"
diff -u "$sample/browser.json" "$work/browser.json"
```

原曲为 Frédéric Chopin 作品。底本为 G. Schirmer, New York, 1881，由 Renato Biolcati Rinaldi 于 2014 年制谱并发布在 [Mutopia Project](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1590)。本次视觉转写、校订及重新排版的乐谱沿用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。
