# 肖邦遗作三首

2026-12-13 · [可恢复清单](../../../catalog/collections/chopin-posthumous.json) · [小节与声部核对](rhythm.json) · [音符指纹](events.jsonl) · [浏览器排版](engraved.json) · [本地试听](local.json)

三份独奏 MXL 均取自 Noctave，按编辑页和文件中的 CC0 1.0 声明保留原档。对照同页 PDF 的双谱表、换行、弱起、变拍、连音、首尾和终止。按声部累加 MusicXML 时值，计入回退、前移、和弦与延音。下表的小节数包含弱起，起音计数不重复计入延音续音。

| 版本与来源 | 作品页 | 小节 | 上下谱表起音 | 检查重点 |
| --- | --- | ---: | ---: | --- |
| [升 C 小调夜曲](https://noctavepiano.com/en/sheet-music/chopin-nocturne-b49/) | [B. 49](https://opuslin.uk/#works/3848) | 64 | 381 + 449 | 32、33、44 小节拍号变化，57–60 小节连音组，末段踏板。11、13、42、46、61–63 小节有中途进入或结束的内声部 |
| [C 小调夜曲](https://noctavepiano.com/en/sheet-music/chopin-nocturne-b108/) | [B. 108](https://opuslin.uk/#works/41792) | 45 | 404 + 424 | 第 0 小节弱起一拍，另有 44 个完整小节。末小节 11 对 7 连音及左手琶音 |
| [A 小调圆舞曲](https://noctavepiano.com/en/sheet-music/chopin-valse-b150/) | [B. 150](https://opuslin.uk/#works/113759) | 81 | 392 + 528 | 第 0 小节弱起一拍，另有 80 个完整小节。曲段按谱写出，未加反复。与摩根图书馆短稿分列 |

本批没有使用同版 MIDI。排版检查覆盖 7 页，播放器抽查起播、跳转、终止、两首夜曲接续和圆舞曲的和声跟随。未逐音比对演奏效果。播放器只在标题或版权行过宽时缩小文字，见[升 C 小调首页](title.png)。若末个音符的位置到达或越过终止线，会加宽排谱区域重排一次，跟谱沿用重排后的坐标。

[夜曲对照表](../../../catalog/works/coverage.csv)按 Op. 9、15、27、32、37、48、55、62、72 No. 1、B. 49、B. 108 排列。公开曲库占 19 个位置，应用内的 Op. 9 第 1、2 首补足 21 个位置。Op. 27 第 2 首按 mutopia_486 的谱头确认。这批只新增第 20、21 首夜曲和圆舞曲。

## 复查

在项目根目录启动开发服务器。下列命令还原三份文件、校验哈希和起音、在 Chrome 中排版，并从正式作品目录验收搜索、连播、手机触控、和声和曲谱下载。

```sh
work="$(mktemp -d)"
manifest=catalog/collections/chopin-posthumous.json
python3 scripts/restore-collection.py "$manifest" "$work"
npm run --silent scores:check -- "$work"/noctave/*.mxl > "$work/events.jsonl"
diff artifacts/repertoire/chopin/events.jsonl "$work/events.jsonl"
uv run --no-project --with playwright python scripts/audit-catalog-files.py "$manifest" "$work" --engrave --output "$work/engraved.json"
uv run --no-project --with playwright python scripts/verify-chopin.py https://opuslin.uk "$work/browser"
```
