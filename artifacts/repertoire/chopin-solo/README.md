# 肖邦钢琴曲校订记录

本页保留 2026-12-13 的阶段记录。后续 13 首已完成[逐行转写与验收](../chopin-visual/README.md)，其中包括 Op. 71 的第 2、3 首。

在原有 177 份可播放谱上分四批增加 20 份，含一份单列的钢琴版。以独立作品或乐章计，Op. 1–72 的 178 个钢琴独奏位置从 166 增至 176。当时还缺 Op. 71 第 2、3 首。原列 20 个未编号缺口补入九首，余 11 首。完整作品、异名、遗稿和其他编制分开统计。

## 数字谱

[肖邦研究所初版档案](https://github.com/pl-wnifc/humdrum-chopin-first-editions/tree/95dfb105c1669c72d10b04088566154f12d3dc1c/kern)的 12 份数字谱采用 CC BY 4.0。每份的首版出版者、制谱人、机构署名、授权及版本哈希见[清单](../../../catalog/collections/chopin-solo.json)。[成稿](../../../catalog/editions/chopin-solo)保留反复、倚音、调拍和声部。播放以当前 MusicXML 导入器为准，未展开反复与返始记号，原谱的文字速度与踏板不保证全部在播放中执行。

- converter21 4.0.2 与 music21 10.5.2 按记谱转换。每四分音符默认 10,080 格，遇到不能整除的连音会产生极小的声部空隙，OSMD 无法排版。Op. 4、36、46 加乘 11，Op. 44 加乘 13，B. 14 加乘 17。Op. 22 取所需分母的最小公倍数 85,645,560。清除数字底本的校对警示，用普通文字标出速度单位。
- Op. 4 第 27 小节的 8va 快速音型与前一小节相隔八度。Op. 7 第三首第 32 小节的左手降 A 对照 Kistner、Schlesinger、Wessel 三版。修复 Op. 36、44、22 的中间延音，Op. 46 第 216、218 小节的倚音和弦补回连向本音的 12 个起点。B. 14 按底本各变奏的节拍单位恢复速度。区别印本与编辑播放速度的说明见清单。
- Op. 22 选 Schlesinger 版 022-1-Sm，开头行板、华丽大波洛奈兹与各次齐奏缩谱同在两行钢琴谱内。参见[亨乐版前言](https://www.henle.de/media/05/39/32/1690886061/0631-1690886061-sync.pdf)。独奏版单列，不占 178 个原作位置。
- [逐小节复查](notes.json)涵盖 1,977 个书写小节的 41,547 个有音高的音头。读取 Humdrum 原谱的时间位置，按小节分别核对起拍、时值、音高、谱表和延音方向，包括和弦、同音叠置及装饰音。音头与播放器合并延音后的起音数口径不同。

## 印本

| 作品 | 底本及检查 |
| --- | --- |
| 侯爵加洛普舞曲 WN 59 | IMSLP #54986，第 1 页。识别器在划分声部时出错。按五行谱重新录入 28 小节，核对第 12、28 小节反复和中段降 G。 |
| 如歌的小品 B. 84 | IMSLP #6555，第 47 页及 1834 年签名手稿 #339380。以印本为主，按四行双谱表录入 14 小节，检查第 3 小节两组三连音、第 6 小节临时记号和结尾低音。 |
| G 大调与降 B 大调玛祖卡 B. 16 | IMSLP #136263，Breitkopf & Härtel 第十三卷第 2、3 页。按该版次序列 G 大调 WN 8、降 B 大调 WN 7。Audiveris 草稿有错谱表和缺音，重新录入并逐行对读。核对弱起、三连音、转调、Trio、两个结尾与返始。 |
| E 大调圆舞曲 B. 44 | IMSLP #138636，Breitkopf & Härtel 十三卷第 22 号，第 2–3 页。识别器输出 119 小节，逐行重录为 125 小节，含弱起和写出的再现部。按 #975554 复查重升记号。左手同时起音的四分与二分同音取长音。 |
| 《六人集》第六变奏 B. 113 | IMSLP #02553，米库利编，Kistner 版第 970–971 页。识别稿有 50 条超拍警告。按印本重录 18 小节。以 24 分度区分三连音、附点及复附点。跨谱表的伴奏按实际谱表拆分，不含其他作者的变奏。 |
| 降 G 大调对舞曲 B. 17 | IMSLP #06595，第 44–46 页。按[国家版](https://www.chopin-nationaledition.com/wp-content/uploads/2022/06/comment.-various-compositions_2022.pdf)标 WN 27，曾有归属争议。56 小节，弱起与结束互补，第 24、32 小节在换调处拆开，共 59 个谱面小节单元。校对 Trio 的七降号与第 29 小节伴奏，省去踏板。 |
| 降 A 大调圆舞曲 B. 21 | IMSLP #140313，Breitkopf & Härtel 1902 版，版号 23183 II。第 2–3 页为乐曲，第 4 页是出版目录。按谱重录 76 个小节单元，核对第 14–17 小节半音进行、写出的再现部、Trio 的换调与两个结尾。 |

以上八份按公版音符重新制谱，省略指法，添加播放速度，Pianora 录入部分以 CC0 1.0 提供。未使用私人谱库文件。

## 验收与复跑

[浏览器导入排版](engraved.json)共 138 页。[本地 Chrome](local.json)逐一验证文件哈希、起播、后段定位、音频消息与结尾，另测 390 像素触控、作品搜索、第一奏鸣曲连续播放与三处和声。检查未覆盖每小节试听。

```sh
work=$(mktemp -d)
git clone https://github.com/pl-wnifc/humdrum-chopin-first-editions "$work/upstream"
git -C "$work/upstream" checkout 95dfb105c1669c72d10b04088566154f12d3dc1c
uv run --python 3.12 --with converter21==4.0.2 --with music21==10.5.2 python artifacts/repertoire/chopin-solo/compare.py "$work/upstream/kern" > "$work/notes.json"
diff artifacts/repertoire/chopin-solo/notes.json "$work/notes.json"
python3 scripts/restore-collection.py catalog/collections/chopin-solo.json "$work/files"
npm run --silent scores:check -- "$work"/files/chopin-solo/*.mxl
# 启动开发服务后
uv run --with playwright python scripts/audit-catalog-files.py catalog/collections/chopin-solo.json "$work/files" --dev-origin http://localhost:5173 --engrave --output "$work/engraved.json"
# 发布后
uv run --with playwright python scripts/verify-chopin-solo.py https://opuslin.uk "$work/browser"
```

[当时的缺曲清单](https://github.com/fjswhl/pianora/blob/ac25ee858579f008dbdcff67feb16bce5a32683b/catalog/works/review/chopin-solo.tsv)逐首记录调性、作品页、核对依据和下次校订步骤。Op. 71 第 2、3 首按 Breitkopf 第十三卷 #136262 第 8–13、14–19 页分开处理。两轮识谱均发现跨谱表音符归属和超拍问题。重制为每页宽 1,880 像素后，前三页已有超过 100 条超拍日志，不能把草稿直接收录。日志条数包括识别器的多次尝试，不能据此推算错音率。

## 正式站核对

[正式环境的浏览器抽查记录](production.json)覆盖本轮全部 20 份新谱，包含 5 组作品搜索、20 组实际播放和定位、第一奏鸣曲连续切换及三处和声检查。见[奏鸣曲曲序](chopin_op4_4-album.png)、[触控宽度跟谱](chopin_op72_4.png)与[降 A 大调圆舞曲](chopin_waltz_b21.png)。保留[前两批记录](production-18.json)以便对照。

最终检查的 [主域名](https://opuslin.uk/) 与 [Worker 源站](https://origin.opuslin.uk/) 提供相同的两份目录文件。部署 34c09b0 时，Cloudflare 成功上传 Worker 和静态文件，随后更新自定义域名遇到已有 DNS 记录（100117）。本机 Chrome 一度报告主域名证书名不匹配。先通过 [HTTPS 源站](production-origin.json) 验收，随后主域名恢复，同一批 20 份谱在主域名的浏览器复验也通过。两次均保留证书校验。

[正式站目录快照](deployed-index.json)记录作品索引、曲集与文件校验。四批合计 20 份，按 12 份研究所授权数字谱与 8 份录入谱计，共 2,366 个 MusicXML 小节单元、45,751 个解析起音。正式站曲库含 195 份在线目录谱和 2 份应用自带谱，共 197 份，归入 77 个曲集。所有文件分批从正式站取回，逐个核对 SHA-256 与解析结果。复用已核验的文件时，重新比较最新目录的摘要。197 份的文件、音高序列及播放事件摘要各自无重复。第二、第三奏鸣曲核对线上曲序，不计作新增。

本轮核定清单按 178 个作品号内独奏位置与 31 个未编号位置统计，分别收录 176 和 20 个，合计 196/209。第 197 份为单列的 Op. 22 钢琴版。该范围不涵盖所有编制、改编、残篇和归属存疑的曲目。待校 13 首没有发布识谱草稿。

[Op. 71 逐页识谱记录](op71.json)保留两份草稿的来源、文件摘要和每页节奏问题示例。第 2 首被拆成三个乐器声部，分别为 155、155、134 小节。第 3 首有 93 条节奏无法确定的记录，第 3 小节仅输出五个带音高的音头，印本在该小节可见两条同时进行的声部和多次和弦。播放器分别能读到 2,255 与 2,783 个起音，均未通过底本校对。
