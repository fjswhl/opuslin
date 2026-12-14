# 作品目录与补谱验收

- [开发版](browser/walkthrough.json)与[构建预览](preview/walkthrough.json)的 Chrome 验收覆盖中文、英文、组合搜索、触屏尺寸、键盘、筛选、分页、缺谱和重试。逐首记录跟谱页可见后观察到的音频指令数和播放位置。截图在对应报告旁。测试验证开始播放，未自动听审全曲。
- [原发现页](discovery/report.json)包含曲库筛选、片段试听、不同演绎和移动端检查。
- [编译记录](compilation.jsonl)对应[五份应用内谱本](../../catalog/works/editions/manifest.json)，每一行包括源码校验值、音符数、时长和页数。
- [发布者 MIDI 对照](publisher-midi.json)按音高和最近未使用的起音位置匹配，容差是 0.3 个四分音符。肖邦 Op.9 第 1、2 首分别多出 4 次和 1 次起音，保留了位置供核对。乔普林《贝蒂娜》的 2,739 个音高和起音位置全部对应。此检查不评估时值、力度与踏板。巴赫两个版本只做了编译、排版和播放验证。
- [Audiveris 识别样本](omr/draft.json)及其[浏览器报告](omr/browser.json)保留校订前状态。样本 MXL 源自 Renato Biolcati Rinaldi 在 [Mutopia 1590](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1590) 发布的肖邦夜曲，Pianora 使用 Audiveris 5.11.0 转谱并将本机路径替换为底本链接。改编稿沿用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)，有明显错漏，未进曲库。复现方法见[校谱指南](../../catalog/works/review/README.md)。
- [肖邦 Op. 9 No. 2 视觉校谱实验](vision/README.md)用同一底本转写全曲，保留校订版 MXL、打印谱及可复查的浏览器对比结果。未重复上架。

- [VirtuosoNet 与装饰音](virtuoso/README.md)涵盖曲库首播、缓存、导入、实时调节与导出。

## 本地批量校谱

[本地校谱记录](local-check.jsonl)来自一份 MXL 和五份应用内 LilyPond。安装依赖后从根目录运行以下命令即可复查，无需 Chrome、开发服务器或网络。对照同版 MIDI 和解释差异的方法见[本地校谱](../../catalog/REPERTOIRE.md#本地校谱)。

```sh
report="$(mktemp)"
npm run --silent scores:check -- --strict-ornaments artifacts/repertoire/vision/Nocturne.mxl \
  catalog/works/editions/bethena.ly catalog/works/editions/chopin_op9_1.ly \
  catalog/works/editions/chopin_op9_2.ly catalog/works/editions/wtc_prelude_893a.ly \
  catalog/works/editions/wtc_prelude_893b.ly > "$report"
diff -u artifacts/repertoire/local-check.jsonl "$report"
```

## 从项目根目录复现浏览器验收

准备好项目运行资源、本机 Chrome 和 uv。开发服务器与预览服务器需要能访问曲库 API。先运行 `npm run catalog:works`、`npm run typecheck` 和 `npm run build`。另开终端分别执行 `npm run dev -- --port 5187 --strictPort` 和 `node_modules/.bin/vite preview --port 4188 --strictPort`。

```sh
out="$(mktemp -d)"
dev=http://127.0.0.1:5187
uv run --no-project --with playwright python scripts/verify-repertoire.py "$dev" "$out/browser"
uv run --no-project --with playwright python scripts/verify-repertoire.py http://127.0.0.1:4188 "$out/preview"
uv run --no-project --with playwright python scripts/verify-discovery.py "$dev" "$out/discovery"
uv run --no-project --with playwright python scripts/audit-lilypond.py catalog/works/editions catalog/works/editions/manifest.json --dev-origin "$dev" --output "$out/compilation.jsonl" --workers 1
uv run --no-project --with playwright python scripts/verify-edition-midi.py "$dev" "$out/publisher-midi.json"
uv run --no-project --with playwright python scripts/audit-catalog-files.py artifacts/repertoire/omr/draft.json artifacts/repertoire/omr --dev-origin "$dev" --engrave --output "$out/omr-browser.json"
```

MIDI 对照命令默认从 Mutopia 读取三个参考文件并核对哈希。可用 `--references DIR` 指向相同文件的本地目录。所有对照均在本机执行。

- [德彪西独奏清单与主站验收](debussy-solo/README.md)记录两册前奏曲的 24 个位置、9 份新增谱与其余独奏作品的公开收录进度。
