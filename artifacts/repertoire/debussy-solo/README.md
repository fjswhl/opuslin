# 德彪西钢琴独奏曲目核对

以下为首批 9 份开放谱的发布记录。后续 35 份按非商业用途单列，见[最新 82 首清单和验收](../debussy-dcml/README.md)。

本次按 [DCML 的独奏曲目表](https://github.com/DCMLab/debussy_piano/tree/611d43cb0969086e0330ffbfd1379589b16ae729) 清点 82 个位置。按每首可单独演奏的分曲计数。原有 38 首，新增 9 首，公开清单共 47 首。两册《前奏曲》从 9/12、8/12 补至各 12/12。另有 5 份其他编制或改编谱未计入，分别为《六首古代墓志铭》中的三份、《小组曲》和罗克改编的《春》。

[逐曲清单](catalogue.tsv)记录每个位置的页号、CD 编号、标题、公开版本和哈希。[分曲对照](../../../catalog/works/coverage.csv)收录能对应参考页的 81 个位置，其中 34 个仍缺开放谱。《重新发现的练习曲》另列，未计入《十二首练习曲》。6 份已存在的谱重新定位到《儿童园地》1、2、5，《意象集 I》2、3，《为钢琴而作》2。另将《贝加马斯克组曲》和《两首阿拉伯风格曲》6 个原有位置移入统一对照表。

## 底本与读谱

[清单](../../../catalog/collections/debussy-solo.json)含版本、页码、下载地址、许可、改动和校验值。[9 份 MXL](../../../catalog/editions/debussy-solo)可独立恢复。下列页码采用印刷页码。共 713 小节，12,387 个音符头，解析后 11,834 次起音。延音线、倚音和展开的装饰奏法会改变起音统计。

| 曲目 | 底本 | 小节 | 校对说明 |
| --- | --- | ---: | --- |
| [第一册](https://opuslin.uk/#albums/debussy-preludes-1) 7 西风所见 | Durand 1910 #521885，第 24–30 页 | 70 | 合回跨行拆开的 7 个小节。第 10、13 小节保留多出的半拍，震音按时值展开 |
| 第一册 9 中断的小夜曲 | 同上，第 33–37 页 | 137 | 核对拨弦式短音、停顿和变拍 |
| 第一册 11 帕克之舞 | 同上，第 43–48 页 | 96 | 第 24–29、67–68 小节的震音写成实音，按印本保留末小节高八度 |
| [第二册](https://opuslin.uk/#albums/debussy-preludes-2) 3 葡萄酒之门 | Durand 1913 #252535，第 11–15 页 | 90 | 扫弦用倚音和延音衔接。分解时值与其他版本不同，注意第 32、49、59 小节的临时记号 |
| 第二册 8 水妖 | 同上，第 42–49 页 | 74 | 三行谱合并到两行。第 22、72 小节按底本分配重叠声部，尾声保留低音延音 |
| 第二册 10 古瓮 | 同上，第 55–57 页 | 33 | 核对第 24 小节的升 C 及第 26–28 小节跨谱表共用的音符头 |
| 第二册 11 交替三度 | 同上，第 58–65 页 | 165 | 第 109–110 小节核对倚音、保持和弦与左手起拍 |
| [竞赛小品](https://opuslin.uk/#works/7052) | Durand #04564，第 1 页 | 27 | 第 2 小节末的倚音随第 3 小节主音起奏 |
| [悲歌](https://opuslin.uk/#works/424981) | 手稿影印 #436639，第 1–2 页 | 21 | 参校 Louis Sauter 2012 #262046，核对第 10–11 小节延音和 3/4 变拍 |

Pianora 从印本和手稿逐行录入。前八份新录谱采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。最后一份保留 Louis Sauter 署名和 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。手工合并谱表，采用试听速度，部分指法、演奏记号及原版布局从简。[校对记录](proof.json)保留首稿摘要、成品摘要和各小节音符头计数。

制谱前已见过 DCML 版本的导出与分析结果，另存视觉首稿后用跨版本差异定位回读原谱，存在共同参考的影响。对照结果无法给出独立准确率。其余 35 个位置有 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 研究版，未并入公开清单。另查过 Mutopia、PDMX 及 IMSLP 的备选版本，逐曲线索见[进度表](../../../catalog/works/review/progress.tsv)。

## 复查

在仓库根目录执行。浏览器验收需要 Chrome，本地排版使用另一个终端启动的开发服务。

```sh
out="$(mktemp -d)"
manifest=catalog/collections/debussy-solo.json
python3 scripts/restore-collection.py "$manifest" "$out/scores"
node scripts/import-catalog.mjs --plan --manifest "$manifest" --files "$out/scores"
npm run --silent scores:check -- --strict-ornaments "$out"/scores/debussy-solo/*.mxl > "$out/offline.jsonl"
uv run --no-project --with playwright python scripts/audit-catalog-files.py "$manifest" "$out/scores" --engrave --dev-origin http://127.0.0.1:5198 --output "$out/engrave.json"
uv run --no-project --with playwright python artifacts/repertoire/debussy-solo/verify.py https://opuslin.uk "$out/live"
```

[离线解析](offline.jsonl)与[浏览器排版](engrave.json)逐首核对文件、起音数和音高指纹。9 份新谱共排出 41 页。已有的第二册第 4、9、12 首仍触发震音兼容性提示，未变更这三个旧文件。

[播放器检查](verify.py)核对两册、两份独立作品和 6 份补关联谱的 32 个文件。逐一检查 9 份新谱和 6 份补关联谱的起播、跳转、跟谱与曲终，含手机尺寸触屏和桌面键盘。两册各从第一首启动顺序播放，定位到每首最后一秒检查自然接续。起播依据为发给音频引擎的音符事件和播放进度，未逐首从头听到尾，也未测量长时间漂移。

## 发布结果和演奏室复核

[曲库提交](https://github.com/fjswhl/pianora/commit/69431c53e9b1d91a013dbbc9ea91ab80d193d434)的 [R2 文件校验](https://github.com/fjswhl/pianora/actions/runs/49306717622)和[前端部署](https://github.com/fjswhl/pianora/actions/runs/49306663801)均已通过。回读 9 个对象后，校对发布 SQL 与本地生成结果一致，再写入 D1。主站德彪西谱本从 43 份增至 52 份，原 43 份逐份保留原哈希。

- [主站两份索引和 52 个文件](deployed-index.json) · [第一册作品页](work-bk1.png) · [第二册曲目列表](debussy-preludes-2.png)
- [本地构建](local.json)与[正式站播放器](production.json)均通过。两册分别完成 11 次接续，最后一首结束后停止。[手机尺寸的《水妖》](debussy_l123_08.png)定位到第 62 小节。
- [音频检查](audio.json)在 9 个独立页面的最终输出节点读取波形。每份谱起播及跳至约 52% 后的峰值都大于 0.0001。报告记录跳转后的采样，未检测物理扬声器。
- 《古瓮》最后一次起音在第 32 小节，和弦延续到第 33 小节。演奏室此前用末次起音估算，只显示 32。修正后，当前 MusicXML 的标题栏按书写小节计数，生成和选段仍按演奏时间线计算。用[本地构建回归](studio-local.json)检查了换曲、重新打开、LilyPond 回退、三个和声提示和[第 33 小节的实际定位](ending.png)。重新解析全部九份谱，起音与时值摘要均未改变。

复查上述项目时，在仓库根目录运行下列命令。部署索引检查需要与线上一致的曲库快照。

```sh
out="$(mktemp -d)"
for check in deployed audio studio; do
  uv run --no-project --with playwright python "artifacts/repertoire/debussy-solo/$check.py" https://opuslin.uk "$out"
done
```
