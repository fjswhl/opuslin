# 德彪西钢琴独奏 · 82 首

按 [DCML 独奏曲目表](https://github.com/DCMLab/debussy_piano/tree/611d43cb0969086e0330ffbfd1379589b16ae729)清点，[逐曲清单](catalogue.tsv)中 82 首均有独立谱本。保留[此前的 47 首](../debussy-solo/README.md)，新增 35 份非商业版。29 个参考页有序对应 81 首，《重新发现的练习曲》独立列在[钢琴独奏小品](https://opuslin.uk/#albums/debussy-dcml-pieces)中，没有独立参考页，未挂到《十二首练习曲》名下。另有 5 份其他编制或改编版，未计入 82 首。

仅[本批 35 份数字谱](../../../catalog/collections/debussy-dcml.json)按 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 单列。请保留[来源、署名和改动](../../../catalog/editions/debussy-dcml/README.md)。在[作品集](https://opuslin.uk/#albums)中搜索 `DCML`，可以看到涉及的 8 集。谱本按原曲序混排时，许可随所选谱本显示。

| 作品集 | 本批收录 | 合计可听 |
| --- | --- | ---: |
| [十二首练习曲](https://opuslin.uk/#albums/debussy-etudes) | 1–12 | 12 |
| [版画集](https://opuslin.uk/#albums/debussy-estampes) | 1–3 | 3 |
| [被遗忘的意象](https://opuslin.uk/#albums/debussy-images-oubliees) | 1–3 | 3 |
| [意象集 II](https://opuslin.uk/#albums/debussy-images-2) | 1–3 | 3 |
| [意象集 I](https://opuslin.uk/#albums/debussy-0b60e7977aa1) | 1 | 3 |
| [为钢琴而作](https://opuslin.uk/#albums/debussy-c27722d3e8f3) | 1、3 | 3 |
| [儿童园地](https://opuslin.uk/#albums/debussy-9652de8287ce) | 3、4、6 | 6 |
| [钢琴独奏小品](https://opuslin.uk/#albums/debussy-dcml-pieces) | 8 首独立作品 | 8 |

## 校订与验收

- [源谱记录](sources.json)指向 6 个子库的具体提交。核对了源谱与 MXL 的 SHA-256、内嵌署名、许可和改动。保留原有 9 份开放版，剔除对应的重复版本。
- 4,080 个谱面小节。源谱共 79,026 个音符头，《雨中庭院》《欢乐岛》展开 13 组震音后共 79,426 个。《复合琶音》按书写时值重建连音组。《格拉纳达之夜》第 96–109 小节保留独立低音谱表的 27 个音，参照 [IMSLP #410846 手稿](https://imslp.org/wiki/Estampes,_CD_108_(Debussy,_Claude))。
- [离线检查](offline.jsonl)与[浏览器排谱](engrave.json)逐份核对音高指纹和起音数，共 76,328 次起音、271 页。装饰音检查无报错。自动校验不能排除底本中的错音。
- [本地浏览器记录](local.json)使用生产构建和回环地址的谱库。检索 35 个标题、29 个参考页及 8 个作品集。按顺序播放 41 首，检查 33 次接续和末曲停止。检查许可、下载内容、播放事件、跟谱小节及 Web Audio 输出。定位至约 78% 后采样，《格拉纳达之夜》定位至约 73% 检查第三行。定位到末尾复查换曲，未逐首从头听到尾。

在与线上曲库一致的仓库根目录运行以下命令。排谱检查另需 `npm run dev -- --port 5198 --strictPort`。

```sh
out="$(mktemp -d)"
batch=artifacts/repertoire/debussy-dcml
python3 scripts/restore-collection.py catalog/collections/debussy-dcml.json "$out"
npm run --silent scores:check -- --strict-ornaments "$out"/debussy-dcml/*.mxl > "$out/offline.jsonl"
uv run --no-project --with playwright python scripts/audit-catalog-files.py catalog/collections/debussy-dcml.json "$out" --engrave --dev-origin http://127.0.0.1:5198 --output "$out/engrave.json"
for check in "$batch"/browse.py "$batch"/verify.py artifacts/repertoire/debussy-solo/deployed.py; do
  uv run --no-project --with playwright python "$check" https://opuslin.uk "$out"
done
```
