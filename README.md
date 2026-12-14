# Opuslin 谱林

<a href="https://opuslin.uk/"><img src="public/icons/opuslin-signature.svg" width="210" alt="Opuslin"></a>

> **[Opuslin · 看见音乐](https://opuslin.uk/)**
> Listen to classical piano and follow the score in real time.
>
> 为古典钢琴音乐爱好者而做。找到想听的作品，播放全曲，跟着乐谱聆听和声的变化。制谱、演奏与钢琴音色渲染在浏览器本地完成。

[产品计划](PRODUCT.md) · [钢琴作品目录](catalog/works/README.md) · [曲库缺口与免费补谱计划](catalog/REPERTOIRE.md) · [项目补谱技能](.agents/skills/pianora-repertoire/SKILL.md) · [曲库架构与导入](catalog/README.md)

在「发现」输入「月光」「肖邦夜曲」或 `Chopin Op.9/2`，也可以从「作品目录」按编制和收录状态筛选。作品页列出已知分曲、可播放版本和来源。缺谱时可通过「参与校谱」[提供线索或认领校订](catalog/works/review/README.md)。

在「作曲家」搜索中外文姓名，或点播放页、作品页和作品集上的作曲家姓名，打开个人主页。例如，`#composers/Bach` 可浏览巴赫的作品集，按曲名或 BWV 编号找曲目，也能查看包含待补谱作品的目录。

在「作品集」按作曲家浏览，也可以用曲名和作品号搜索。打开肖邦《夜曲》`#albums/chopin-nocturnes-op-9` 或巴赫《平均律钢琴曲集》第二册 `#albums/bach-wtc-2`，可以单独播放一首，也可以选「顺序播放」。播放页点曲序可直接选曲，上一首和下一首会跳过缺谱曲目，并沿用在作品集选好的版本。手机横屏时，控制区与谱面并排显示。[作品集归类规则](catalog/works/README.md#浏览作品集) · [浏览器验收记录](artifacts/album-browser/README.md)

---

## 公开曲谱馆

作品目录保存在 Cloudflare D1，乐谱和附件保存在 R2。浏览器按作曲家分页浏览，打开作品时再获取谱面。后续曲集可以独立导入。[曲库架构、免费容量与导入步骤](catalog/README.md)

## 练琴与演奏用的谱架

[打开巴赫《C 大调前奏曲》](https://opuslin.uk/#stand/score/bach_wtc1_prelude1)，也可以在曲目旁点谱架图标。从播放页进入会暂停并标记当前小节。直接退出会保留进度、版本和连播队列。需要听一段时，点「选小节试听」，再点要起奏的小节。

点谱面左右两侧或按方向键、Page Up、Page Down 翻谱。半页模式先翻上半页或左页，正在弹的另一半保持原位。点中间或按 F 切换全屏。谱架会在本机按曲谱记住读到的小节，并在浏览器支持且允许时保持屏幕常亮。

用装有 Playwright、Chromium 和 WebKit 的 Python 环境运行 `python3 scripts/verify-stand.py http://127.0.0.1:4199 artifacts/stand`，可在能访问曲库的生产构建预览上重放操作，保存截图和检查结果。

## 播放作品与跟谱听

打开钢琴曲谱，浏览器会自动用 VirtuosoNet 准备全曲演奏。作品集连播和导入的钢琴谱也走同一流程。首次下载模型约 45 MiB，可点「先听原谱」跳过。模型不可用或连续 20 秒没有进展时，播放器会切回原谱并提供重试。单纯打开曲谱不会自动出声，点播放或从作品集发起连播后才会播放。

首页每日换一张唱片，按本机日期轮换。最近听过的曲库作品按谱面位置续听。「乐谱与来源」可切换版本、导入乐谱、查看署名并下载原文件。

- **跟谱听**　竖线标出当前位置，下方的钢琴键盘按所选演奏版本同步亮键。琥珀色和朱红色区分左右手，声部信息缺失时按音高估算。点击音符或使用上一小节、下一小节跳转。也可以按方向键移动焦点，再用 Enter 或空格定位。演奏室的「音色与导出」和「查看谱面」提供和声分析。
- **跟着弹**　直接点按琴键，或按住鼠标、手指左右滑奏。沿白键前端滑动只弹白键，靠上滑动可以弹到黑键，触屏支持多指和弦。手弹和首页录音共用默认的 Abbey Steinway D 音色。手弹的琴键显示为青绿色，松开后恢复跟谱提示。用 Tab 聚焦键盘，左右方向键选音，空格或回车弹奏。手弹不会改变原曲进度或写入导出的 MIDI。
- **演奏版本**　用谱面上方的菜单切换 VirtuosoNet 和原谱演奏。自动演奏不会占用生成记录。可以在演奏室边听边调，也可以在「高级演奏设置」选择模型与参数，再点「生成新版本」。PianoFlow 演奏支持在谱面选中小节重新生成。
- **演奏速度**　在「演奏室 → 调整演绎」把速度设为 50% 至 150%。调速保持音高、触键和乐句里的速度起伏，踏板与装饰音同步变化。切换风格预设保留速度，点「恢复原演奏」回到 100%。下载 MIDI 和导出 WAV 都使用当前速度。
- **速度起伏**　新版 VirtuosoNet 默认选「自然」，平滑相邻拍的快慢变化，保留句尾呼吸、谱面变速和延长记号。在「调整演绎」中向左拉到「平稳」可贴近谱面节拍，向右拉到「模型原始起伏」可听到模型更大的局部变化。三种设置保持相同的整体速度，播放中可以随时调整。
- **读谱与速度校准**　VirtuosoNet 按谱表和声部读取力度、渐强渐弱、速度术语、奏法、连线、倚音和休止。数字速度优先，只有速度词时会估算。模型在乐句内自由处理快慢，校准把首末拍之间的累计时长偏差限制在谱面基准的 5% 以内。起奏留白、单音提前或延后、收尾延音和手动调速另计。
- **延音踏板**　VirtuosoNet 优先按谱面标记换踏板，随演奏速度调整时机。长段缺少标记时，会结合低音、和声变化和休止自动判断。打开「演奏室 → 调整演绎 → 延音踏板」可在「干净」和「丰润」之间微调。内置钢琴和 WAV 导出模拟半踏板衰减，MIDI 保留连续的 CC64 深度，外部播放器的效果取决于音源。
- **延音线与长音**　四个引擎都按实际演奏速度保持 LilyPond 和 MusicXML 中用延音线连接的音，换踏板时仍按住琴键。普通长音从二分音符起，至少保留对应时值的 80%，跳音和倚音除外。遇到同键再奏会预留松键时间。暂停后继续或跳进长音时，只播放剩余部分。Yamaha C5 从采样的相应位置接续，钢琴 SoundFont 用柔和的起音模拟接续。
- **逐小节校对**　完成扒谱后，可对照原声和识别版，按拍选音、调整音高、增删音符或撤销。修改会更新试听和导出。原始录音不会随本机唱片保存。
- **我的音乐**　按作品归集收藏、手动保存版本和最近生成。手动保存的演奏在谱面可用时会附带谱面和时间映射，旧版仅含 MIDI 的唱片仍可播放。清除站点数据会删除本机版本。

更新内置 LilyPond 谱源后，在项目根目录运行 `node scripts/prepare-score-playback.mjs` 重建基础演奏。浏览器校验谱源摘要，匹配时一起读取 MIDI 和对应的演奏标记。其他曲库版本首次在浏览器编译，之后可复用本机缓存。用户直接上传的乐谱不写入这个缓存。

在已导入 `catalog/seed` 且具备音色与模型资源的本地 Worker 上，可以用 Python Playwright、mido 和 Chrome 复验。按本地服务地址修改端口，最后一个脚本的 `--transcribe` 需要可用的 WebGPU 和 Small Q4 模型。

```sh
export PIANORA_URL=http://127.0.0.1:8797
export PIANORA_ARTIFACTS=artifacts/score-listening
export PIANORA_BROWSER=chrome
python scripts/verify-score-listening.py
python scripts/verify-auto-performance.py "$PIANORA_URL" "$PIANORA_ARTIFACTS/automatic"
python scripts/verify-held-notes.py "$PIANORA_URL" "$PIANORA_ARTIFACTS/holds" --models virtuosonet pianist dexter pianoflow
python scripts/verify-keyboard.py "$PIANORA_URL" "$PIANORA_ARTIFACTS/keyboard"
python scripts/verify-playable-keys.py "$PIANORA_URL" "$PIANORA_ARTIFACTS/playable-keys"
python scripts/verify-score-images.py "$PIANORA_URL" "$PIANORA_ARTIFACTS/images" --fault
python scripts/verify-mobile-listening.py "$PIANORA_URL" "$PIANORA_ARTIFACTS/mobile"
python scripts/verify-record-library.py "$PIANORA_URL" --output "$PIANORA_ARTIFACTS/library" --transcribe
```

检查 `listening.json` 和 `library/checks.json`。同目录保留跟谱、跳转、保存唱片与重新打开的截图和 MIDI 导出结果。`holds/report.json` 记录肖邦《幻想即兴曲》开头的按键、松键、暂停续播和跳转事件，以及四个引擎在测试谱上的演奏结果。`keyboard/keyboard.json` 记录完整曲目每行的符头数量和谱面上下留白，`mobile/walkthrough.json` 记录手机布局和溢出检查。

`verify-score-images.py` 需要能读取曲库里的肖邦《练习曲》Op. 10 No. 1，也可以加 `--scores <曲谱根目录>` 指向含有 `nifc/61bba5a378fc38.mxl` 的本地目录。脚本会逐张解码全谱、分行谱和高亮图，复查电脑与手机的点谱定位，并在 `images/report.json` 保存结果。`--fault` 会额外模拟一张损坏的分行图，检查能否从整页恢复。

## Core Architecture (5-Stage Pure-Browser Pipeline)

1. **Stage 1 · In-Browser Sheet Music Compilation (`@sightread/lilypond-wasm`)**
   Opening a score prepares playback and starts engraving. When Generate is clicked, the browser Worker compiles the selected LilyPond source if its annotations are not already in memory. MIDI and MusicXML imports use their own browser parsers. For MIDI, opening the sheet or enabling the follow score loads PlanetScore locally and converts the original file to MusicXML. Both views reuse the same OSMD engraving. Playback uses the original performance timing. MIDI and symbolic ornaments are prepared for playback first. The listening view loads the engraving independently and shares it with the full sheet view. Both paths use the same Mutopia/2.18 sanitization and Scheme hook.
2. **Stage 2 · Symbolic Ornament Extraction (Scheme Engraver)**
   Injects a custom LilyPond Scheme Engraver (`Demo_arpeggio_collector_engraver`) to extract exact symbolic moments (such as `\arpeggio`) that standard MIDI drops.
3. **Stage 3 · On-device expressive performance**
   Generate a performance with VirtuosoNet by default. Choose another model under Advanced performance settings on the piece page. PianoFlow and DExter can use WebGPU or WASM. Pianist Transformer and VirtuosoNet use WASM in a Web Worker. Score parsing, sampling and MIDI generation run on the visitor’s device.
4. **Stage 4 · Symbolic Precision Restoration**
   Restores rolled arpeggios bottom-to-top while preserving 100% of the AI pianist's rubato, dynamics, and voicing — with real-time slider retuning (< 1 ms).
5. **Stage 5 · Studio Acoustic Grand Piano Engine (Pure Web Audio + AudioWorklet)**
   - **5-Velocity-Layer Yamaha C5 (Salamander)** fast-start engine + **SpessaSynth AudioWorklet** SoundFont2 engine (`Abbey Steinway D`, `Nice Steinway v3.8`, `Dore Mark Fazioli F308`, plus local `.sf2/.sf3/.dls` import)
   - **Custom AudioWorklet Sympathetic String & Soundboard Resonance** (`public/audio/sympathetic_resonance.js`): 28-mode damped harmonic resonator bank with realistic string inharmonicity + 4-line diffused spruce soundboard body halo
   - **Real Concert Hall Convolution Reverb (`ConvolverNode`)**: Vienna Musikverein, 18th-Century French Salon, La Scala Opera Hall, St. Nicolaes Church
   - **Sample-Accurate Offline WAV Export**: renders through the exact same sympathetic resonance + hall convolution chain via `OfflineAudioContext`.

---

## Performance models

| Model | Compressed download | Browser rendering |
| --- | ---: | --- |
| VirtuosoNet (default) | 45 MiB | HAN + GRU note, voice, beat and measure encoders with autoregressive tempo, velocity, articulation and pedal prediction |
| PianoFlow | Existing PianoFlow pack | Flow matching with seven interactive editing modes |
| Pianist Transformer | 97 MiB | Int8 linear projections, cached autoregressive decoding, 512-note windows. Beat-level rubato carries across barlines, with gradual correction of sustained tempo drift |
| DExter | 204 MiB | 200-note segments with a 10-note overlap. Choose 32-step DDIM for speed or the original 999-step DDPM sampler in generation settings |

Public LilyPond editions with a matching source digest can load the default VirtuosoNet take and the current sheet layout directly. The release build prepares these files using the same local engines and seed as the player. Edited scores, private imports and editions without these files still run locally in the browser. Switch to the original score above the staff, or use the original while the model downloads. The automatic take stays out of generation history. Saved performances keep their recorded timing.

New take uses the model and parameters selected in advanced settings. With VirtuosoNet you can choose a preset or change overall speed, expressive freedom, rubato, touch, voice balance, legato, sustain and ornaments before generation or in the studio. New takes use Natural rubato by default. This smooths neighboring beats while allowing more room for written tempo directions and fermatas. Move the slider toward Even for a steadier pulse or Model rubato for the model's full local variation at the same overall pace. Changes use the stored beat timings and require no new inference. Reset restores the default interpretation. Saving the current interpretation adds it to this browser’s generation history.

Written ornament instructions take precedence. Where a score leaves the realization open, the player estimates phrasing from the composer, voice, available time and seed. Voice balance uses staff or track assignments and the upper note of a chord as a melody estimate. See the [MIDI and browser checks](artifacts/repertoire/virtuoso/README.md).

The four models share the piece page’s MIDI, MusicXML and LilyPond import paths. MusicXML and LilyPond preserve timed expression marks and individual voices. MIDI uses track, meter and velocity information. VirtuosoNet corrects tempo drift against the written beat clock while retaining local rubato. Text-only tempo estimates are approximate. The 50–150% speed control scales the result, including ornaments and pedals, without changing pitch or dynamics. MIDI exports carry the predicted pedal controls. Playback and WAV rendering extend note lengths using the sustain pedal. Quantization, sampling and score feature extraction can produce a different take from the upstream Python demos. Checkpoint sources and notices are in [model credits](public/notices/performance-models/SOURCES.txt).

## 7 Interactive PianoFlow Modes

- **① Batch Blind-Box Gacha (`批量盲盒抽卡`)**: Generate 2–8 distinct takes with tunable `cfmSteps`, `cfmStepFactor`, and seeds into an A/B Takes Pool.
- **② Prefix-Lock Continuation (`锁前半段续弹`)**: Freeze bars `1..K` verbatim as conditioning context and regenerate fresh continuations for the rest.
- **③ Bidirectional Local Inpainting (`局部挖空重弹`)**: Lock both opening and ending, repaint only bars `A..B` with a centered bidirectional Flow Matching window.
- **④ Per-Dimension Selective Resampling (`拆维度精修`)**: Independently resample **Velocity**, **Timing/Rubato**, **Touch Duration**, or **Sustain Pedal** while locking all other dimensions.
- **⑤ Conductor Timeline (`分段指挥家`)**: Set bar-by-bar tempo & dynamics cues applied via Guided Flow Matching ODE endpoint steering.
- **⑥ Real-Time Live Sliding-Window Conductor (`边放边拖实时指挥`)**: 0.25s lookahead engine on WebGPU — drag Tempo/Dynamics sliders mid-playback to drop unplayed cache and steer expression within ~60–150 ms.
- **⑦ Master Style Relay (`大师风格接力`)**: Align any human pianist's `.mid` recording onto the opening `K` bars via pure-TS Dynamic Programming, lock their touch/rubato/pedaling, and let PianoFlow continue the entire piece in their style.

---

## Quick Start

已有 Pianora 工作副本可以运行 `git remote set-url origin https://github.com/fjswhl/opuslin.git`。线上地址仍为 [opuslin.uk](https://opuslin.uk/)，已安装的应用会在联网打开后自动更新。离线资源下载完成前，断网打开可能仍会看到旧版。请保留站点数据，以免丢失本机录音、演奏和收藏。

仓库保留了原有的 Cloudflare 资源名、`PIANORA_*` 环境变量、浏览器存储键和曲库内部编号，便于旧版本继续访问同一份数据。品牌验收使用 `python3 scripts/verify-opuslin.py https://opuslin.uk artifacts/opuslin-production`，需要 Playwright 和 Chromium。脚本会保存中英文截图及布局检查结果。

```bash
# 1. Install dependencies & copy browser WASM/AudioWorklet runtimes
npm install
npm run setup:runtime

# 2. (Optional) Download curated studio concert grand SF2 soundfonts (~1.1 GB total)
#    The default timbre (Abbey Steinway D, 38 MB) needs at least: npm run setup:soundfonts abbey
npm run setup:soundfonts

# 3. Export SyMuPe/PianoFlow-base to public/models/pianoflow_score_context_fp32.onnx
#    (requires Python + symupe + onnxruntime, see scripts/export_pianoflow_onnx.py)
python scripts/export_pianoflow_onnx.py

# 4. Optional: compress installed release binaries for the browser download cache
npm run setup:packs

# 5. Install the three additional models from the pinned GitHub release (uses curl and tar)
npm run setup:performance-models

# 6. Optionally verify the bundled sheets and prepare the default performances
npm run setup:listening

# 7. Run dev server or production build
npm run dev
# or
npm run build && npm run preview
```

Vite caches a stack-optimized copy of LilyPond under `node_modules/.cache/pianora`. The first build or the first LilyPond request in development runs Binaryen once. The browser can still engrave scores locally in a worker.

### Discover recordings

Discover plays six complete pieces from the public editions in [the selection](src/store/featured.ts).
The MP3 files are ready to stream on a fresh checkout. Opening the score fetches that recording’s
note timing, original score MIDI and layout. The downloadable performance MIDI keeps the pedal events.
See [recording credits](src/assets/records/CREDITS.md).

The playable keyboard uses the [same piano and effects](scripts/record-piano.mjs) as the recordings.
The keyboard module includes short stereo attacks, so the first key plays with the default timbre
even while the longer samples load. Both banks use a medium strike (MIDI velocity 72) for each of
the Steinway’s 11 sample zones. New presses use the longer bank when available.
To rebuild both files, install FFmpeg with libmp3lame and run `npm run setup:soundfonts abbey`
followed by `npm run setup:keyboard`. Commit `src/assets/abbey-attacks.bin` and `src/assets/abbey-keys.bin` together.

To change the recordings, install FFmpeg with libmp3lame, restore the Abbey Steinway D soundfont,
run `npm run setup:listening` and then `npm run setup:records`. Commit the resulting
`src/assets/records/full/` files together. Keep the cover entries in
`catalog/works/sample-openings.json` in sync with the featured score IDs.
For selections from `keyboard-editions.json` such as Chopin Op. 25 No. 1, keep the exact catalog file
under `catalog/editions/keyboard-editions/` using its manifest path. Run
`node scripts/prepare-score-playback.mjs` followed by `npm run setup:sheets -- --score ks_chopin_etude_op25_no1`
to prepare that score without re-engraving the others. The catalog ID and album stay the same.

Run the browser check on a built preview with a populated catalogue and Chrome installed.
The `--compare-editor` option checks every downloaded MIDI against the standard VirtuosoNet export.
Add `--through` to play every recording to its natural end at 8× speed. The default checks the last
two seconds after seeking. Both modes save screenshots and a JSON report.

```sh
uv run --with playwright python scripts/verify-record-library.py http://127.0.0.1:4173 --output artifacts/full-records --featured-only --compare-editor
```

### Listening performance

The player fetches only the requested piece and layout. Public LilyPond editions include compressed desktop and phone sheets under `src/assets/listening/`. The deployment job verifies the score digest, engraver version, injected annotations and layout settings before it generates the default VirtuosoNet performances. Imported scores and missing assets use the browser engines.

After a public LilyPond source changes, regenerate MIDI and expression data with `node scripts/prepare-score-playback.mjs`. Run `npm run setup:sheets` when a source, engraving hook, layout or LilyPond version changes and commit the resulting `.wide.bin` and `.compact.bin` files. Run `npm run setup:listening` to check the sheets and regenerate the ignored `.take.bin` files after a score or model change, then rebuild.

For other public LilyPond and MusicXML editions, the browser can reuse rendered pages and the default performance across visits. Cache Storage keeps up to 40 compressed entries of at most 2 MiB each, keyed by application build, file digest, layout and composer where applicable. Private imports stay out of this cache. A missing entry or unavailable storage falls back to local rendering.

For a repeatable comparison, use Chrome and the same local soundfont, runtime and packs in both builds. Serve the catalog fixtures from the benchmark itself. Each run uses a fresh browser profile with service workers disabled. The JSON records time to decoded score, enabled play button and first note command, plus sampled RSS of the largest renderer. The note command precedes device output. Compare MIDI hashes alongside the medians and screenshots.

```sh
uv run --with playwright python scripts/benchmark-listening.py --out artifacts/listening --runs 3
uv run --with playwright python scripts/benchmark-listening.py --out artifacts/listening --editions
uv run --with playwright python scripts/benchmark-listening.py --out artifacts/listening --reopen verify
```

On macOS, run `swift scripts/verify-webkit-score.swift http://127.0.0.1:4173 artifacts/safari-score` against the preview to check K. 545 in the system WebKit. Append `390` for the narrow layout. Each run writes a screenshot and a JSON report to the specified directory.

## Deployment (Cloudflare Workers + R2)

**https://opuslin.uk** uses the same tested Cloudflare IPv4 address for ordinary DNS lookups and the preferred HTTPS endpoint. Cloudflare flattens the DNS-only apex CNAME, so clients that only look up A records also receive this address. The DNS-only records below are managed outside Wrangler.

```dns
opuslin.uk.   60 IN CNAME m.opuslin.uk.
m.opuslin.uk. 60 IN A     104.21.43.146
opuslin.uk.   60 IN HTTPS 1 m.opuslin.uk. alpn="h2,http/1.1" ipv4hint="104.21.43.146"
opuslin.uk.   60 IN HTTPS 2 opuslin.uk.eo.dnse4.com. alpn="h2,http/1.1"
```

Clients that honor HTTPS service priorities can try EdgeOne via `opuslin.uk.eo.dnse4.com` as a second choice. EdgeOne proxies to the Worker custom domain `origin.opuslin.uk`. Clients using only ordinary DNS have one address and no automatic EdgeOne fallback. Verify EdgeOne's certificate and renewal method while the apex CNAME points elsewhere. File-based validation may require directing traffic back to EdgeOne or configuring [delegated DNS validation](https://cloud.tencent.com/document/product/1552/90437).

Both paths keep `opuslin.uk` as the TLS and HTTP hostname. Preserve the `opuslin.uk/*` and `m.opuslin.uk/*` Worker routes and keep both hosts outside Workers Custom Domains. Visiting **https://m.opuslin.uk** directly opens a separate public entry for listening and local work. Browser storage is separate. Clerk and the private library stay on the main site.

The address from `origin.opuslin.uk` can change. When rotating it, test the candidate with `curl --resolve opuslin.uk:443:IP https://opuslin.uk/` and repeat with `m.opuslin.uk` in both places. Verify TLS, the catalog and playback on affected networks, then update the A record and the HTTPS `ipv4hint` together. Recheck ordinary DNS and both HTTPS paths after caches expire.

For manual rollback, verify the current EdgeOne addresses with the apex hostname and TLS verification enabled. Point the apex CNAME back to `opuslin.uk.eo.dnse4.com` before changing either HTTPS record. To restore the previous split, set priority 2 back to `.`. To return all clients to EdgeOne, remove both HTTPS records once ordinary DNS has converged. Leave the public entry and both Worker routes in place while caches expire.

| Payload | Served from |
| --- | --- |
| UI bundle, IRs, small runtime files (≤ 25 MiB each) | Workers Static Assets (`dist/`) |
| Compressed model, ORT WASM and SF2 chunks | Workers Static Assets under content-addressed `/packs/` URLs |
| Original ONNX model, ORT WASM, SF2 SoundFonts | R2 bucket `pianora-assets`, streamed by `worker/index.ts` with full `Range` support |

```bash
# Deploy UI + Worker + custom domain (R2 objects are unchanged by redeploys)
npm run deploy

# One-time: upload the large binaries. ALWAYS pass --remote,
# otherwise wrangler 4 writes them to local .wrangler/state instead!
npx wrangler r2 object put pianora-assets/models/pianoflow_score_context_fp32.onnx \
  --file public/models/pianoflow_score_context_fp32.onnx \
  --content-type application/octet-stream --remote
```

`public/.assetsignore` keeps the oversized binaries out of the static asset manifest, and
`run_worker_first` routes `/soundfonts/*`, `/models/*`, `/ort/*` through the Worker so R2
stays same-origin (no CORS, no Hugging Face dependency at runtime). Note that R2's
single-PUT limit is 300 MiB — anything larger must be split before upload.

### Continuous deployment (GitHub Actions)

`.github/workflows/deploy.yml` builds and deploys on every push to `main` (also manually via
`workflow_dispatch`). It restores the gitignored runtime files with `npm run setup:runtime`,
typechecks, restores or creates the binary download packs, verifies the bundled sheet layouts, generates performances, builds the UI, then runs `wrangler deploy`. For a PianoFlow model declared with a GitHub Release tag, CI can download and verify the original model before publishing it to its versioned R2 path.

Required repository secrets (**Settings → Secrets and variables → Actions**):

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | API token using the **Edit Cloudflare Workers** template, scoped to zone `opuslin.uk` |
| `CLOUDFLARE_ACCOUNT_ID` | `01f3df81c128766bf8244570b541f131` |

---

## Project Architecture

Built with **React 19 + TypeScript + Vite + Tailwind CSS v4 + Zustand + Lucide Icons**, with a strict 3-layer separation keeping all audio, AI inference, and WASM engines 100% framework-agnostic:

```text
src/
├── engine/                 # Framework-agnostic pure TypeScript engines
│   ├── lilypond.ts         # Browser LilyPond WASM compiler + crash auto-recovery
│   ├── arpeggio.ts         # Scheme engraver hook + Mutopia sanitizer + arpeggio restoration
│   ├── pianoflow.ts        # WebGPU/WASM Flow Matching + all 7 modes + DP MIDI aligner
│   ├── pianoAudio.ts       # 5-layer Salamander + SpessaSynth SF2 + Sympathetic Worklet + Hall IR
│   ├── presets.ts          # Built-in score presets
│   └── instances.ts        # Shared engine singletons (60fps canvas reads without React re-renders)
├── store/
│   └── useStudioStore.ts   # Zustand global studio state & actions
└── components/             # Modular Studio UI
    ├── TopBar.tsx
    ├── ScoreSidebar.tsx
    ├── PipelineHeader.tsx
    ├── TransportBar.tsx
    ├── PianoRollCanvas.tsx
    ├── WorkbenchPanel.tsx
    └── SheetMusicPanel.tsx
```

---

## Credits & Open-Source Assets

- Expressive performance model: [SyMuPe / PianoFlow-base](https://huggingface.co/SyMuPe/PianoFlow-base)
- Browser LilyPond compiler: [@sightread/lilypond-wasm](https://www.npmjs.com/package/@sightread/lilypond-wasm)
- MusicXML text symbols use Pianora Symbols, a renamed subset of Steinberg's [Bravura Text](https://github.com/steinbergmedia/bravura/tree/37b194378b710cc40e406ab6c4b07608bb9548ae) ([SIL OFL 1.1](public/licenses/Bravura.txt)). See [the subset script](scripts/subset-score-symbols.py) to reproduce the font.
- Browser SoundFont2 AudioWorklet: [SpessaSynth](https://github.com/spessasus/spessasynth_lib)
- Acoustic piano samples include Soundfonts4U and [Salamander Grand Piano v3](https://tambien.github.io/Piano/audio/C4v10.mp3) by Alexander Holm ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)).
- Measured acoustic hall impulse responses: Voxengo Free Impulse Responses via `oramics/sampled`

### Loading and caching

Opening a piece fetches its source and prepares the original performance. Generating starts model loading alongside any remaining score preparation. The browser Worker extracts MIDI and arpeggio events without fitting pages. The SVG pass engraves the score with LilyPond, caching repeated named glyph paths for that run. The piece and studio views reuse the same engraving for the current source. The most recently prepared source is reused across seed and parameter changes. The tokenizer is emitted as a Vite content-hashed module paired with the model in `src/engine/assetRelease.ts`.

`public/_headers` gives hashed `/assets/*` a one-year browser TTL. HTML keeps the Workers Static Assets revalidation default. Model and soundfont requests use a revision from the release manifest. The same-origin Worker checks the R2 ETag, caches successful full GETs in the local Cloudflare edge cache, and supports range reads from those cached objects. Unversioned URLs remain available for older clients.

The default piano, PianoFlow model and its ORT runtime are split into individually verified gzip chunks. The default piano can download while the app is idle. Performance models load on demand. Explicitly selecting PianoFlow also enables preloading its assets. Data-saving, cellular and slow connections skip background downloads. Choosing another piano loads it on demand. Foreground use shares in-flight chunks, and later visits reuse the compressed bytes in Cache Storage. If a pack is unavailable, the app falls back to the original asset. Run `scripts/verify-asset-packs.py` to exercise background transfer, cache reuse, recovery and playback.

For an asset update, upload the file to a **new R2 key**, record its actual R2 ETag in the manifest, and update the matching tokenizer before building. Keep previous keys for older sessions. The first release references the existing keys in place.

To serve these public binaries via a dedicated CDN hostname instead, connect an R2 custom domain, enable a Cache Rule for the model and soundfont paths (keep the revision in the cache key), set object cache metadata, and configure CORS for the studio origin. Set `VITE_R2_PUBLIC_ORIGIN` to that HTTPS origin **at build time** (or set the identically named GitHub repository variable for CI). This bypasses the same-origin Worker for these files. Without this setting, no Cloudflare account changes are required.

Run `scripts/verify-studio.py` against a production build as described in the script. `PIANORA_URL` selects the server and `PIANORA_ARTIFACTS` selects the evidence directory. Set `PIANORA_VERIFY_EDGE=1` against Wrangler or the deployed Worker to also check static headers, cached byte ranges, conditional requests and legacy URLs. For local Wrangler tests, populate its local R2 bucket with the release model, default soundfont and ORT WASM files using `wrangler r2 object put ... --local`. The browser run records the initial assets, overlap of model transfer and compilation, and soundfont request count in `loading-performance.json`.

To check score expression and speed in Chrome, run `uv run --with playwright --with mido python scripts/verify-score-expression.py http://127.0.0.1:4173 artifacts/score-expression` against a production preview with the local model, catalog and piano assets. It saves score fixtures, MIDI exports, desktop and mobile screenshots and a JSON report.

Run `scripts/verify-score-compilation.py` against a production build to verify browser compilation, engraving and source reuse across seed changes. Run `scripts/verify-browser-engraving.py` to compare reference and optimized Worker timings, MIDI, arpeggio events and every SVG page through real playback. The scripts write `score-compilation.json` and `browser-engraving.json` to the evidence directory.

The listening view follows the selected performance with the current and next engraved systems in playback order. LilyPond supplies the system bounds, bar lines and volta events. The player lights the current engraved note column using the selected take’s attack times. Run `scripts/verify-follow-score.py` against the local production build to exercise playback, seeking, repeats and the mobile layout and capture screenshots.

### Accounts and private scores

The main navigation opens “个人中心” at `/#profile`. “我的音乐” also exposes the private library under “云端曲库” when accounts are enabled. Opening the profile or saving a work loads Clerk on demand. Clerk handles registration, sign-in and verification email. The Worker checks the Clerk session signature, issuer, expiration and authorized origin before accessing the owner's scores in D1 and private R2. “保存到曲库” in the score credits saves the source score.

In the studio, “保存最终演奏” uploads the selected take’s final MIDI as a single file. Click “打开演奏” in the private library to go straight to the studio. The owner can publish a revocable link with “公开分享演奏”. Anyone with that link can play or download the same MIDI in the studio without signing in or running a performance model. Previously published recording links continue to stream their original audio. Set `PIANORA_TEST_PERFORMANCE=1` when running `scripts/verify-clerk-login.py` with local model assets to exercise the complete sharing flow. The test writes `artifacts/shared-performance.json`.


Create a Clerk Hobby production instance for `opuslin.uk`, enable email codes for registration and sign-in, and verify the DNS records supplied by Clerk. Set the GitHub repository variable `CLERK_PUBLISHABLE_KEY` to the production publishable key. The Worker fetches public signing keys from the instance. Set `PIANORA_D1_ID` to the private library database ID. The account controls appear when the Worker has the database, bucket and publishable key.

Deployment applies D1 migrations. With a restricted deployment token, run `PIANORA_D1_ID=<uuid> node scripts/deploy-accounts.mjs --apply-schema` using an authorized Wrangler profile and set the repository variable `PIANORA_APPLIED_SCHEMA` to the printed database ID and digest. Changes to the migration files or database require a new migration run.

For local development, run `CLERK_PUBLISHABLE_KEY=<dev publishable key> node scripts/account-config.mjs --local`, then `npx wrangler d1 migrations apply DB --local -c wrangler.accounts.generated.json`. Build the frontend and start `npx wrangler dev --local --port 8791 -c wrangler.accounts.generated.json`. Run `bash scripts/ci-accounts.sh` after building with Python Playwright and Chromium installed to verify private access against a local Worker with signed session fixtures. The report is written to `artifacts/accounts.json`. For the hosted login flow, start the local Worker with a Clerk development instance in test mode and run `python3 scripts/verify-clerk-login.py` with its development `CLERK_SECRET_KEY`. It exercises the email-code form, restores a saved score after refresh and writes `artifacts/clerk-login.json`.

### 界面语言与翻译

在页面顶部选择「中文」或「English」即可切换语言。首次使用默认中文，浏览器通过 `pianora.locale` 保存选择。切换语言时可以继续试听或练习当前乐谱。

中文原文用作消息键，英文译文集中在 `src/i18n/en.json`。组件用 `t(key, ...values)` 渲染文案，含变量的句子用 `{0}`、`{1}` 占位。需要留在状态中的异步提示用 `message` 创建，在展示时调用 `display`。账户 API 通过 `Accept-Language` 接收界面语言，登录组件跟随界面语言，验证码邮件由 Clerk 投递。

启动带有本地演奏资源的 `npm run preview` 后，运行 `python scripts/verify-i18n.py`（需要 Python Playwright 和 Chromium）。脚本会生成 `artifacts/i18n.json` 和两张界面截图。

### 播放时查看和声

演奏室默认打开「跟谱听」。在「音色与导出」或「查看谱面」中播放，当前和弦会随音乐高亮，旁边显示和弦类型和下一个和弦。「显示级数」可在和弦下方加上当前调内的罗马数字。MIDI 可以先看当前和弦，再点击「显示 MIDI 随奏谱」打开五线谱。

Opuslin 优先读取 MusicXML 的和弦标记或 LilyPond 的 ChordNames。其余段落按原谱音高、低音和时值估算，因此分解和弦、经过音密集的段落和临时转调可能有多种解释。无法确定调内级数时，仅显示和弦。使用本地资源启动预览后，可运行 `python scripts/verify-harmony.py` 重放浏览器验证，生成和声截图与 JSON 报告。

### 本机最近生成

演奏室的「最近生成」按生成时间展示此浏览器最近 10 次成功的演奏，无需登录。一次批量生成占一条记录，打开后可以切换这批的各个版本、试听、查看谱面和导出 MIDI。历史保存在当前站点的 IndexedDB，清除站点数据会移除记录。

在具备 Pianist 模型和钢琴音色的本地生产预览上运行 `python scripts/verify-recent-generations.py --url http://127.0.0.1:4173`，可重放 11 次生成、淘汰旧记录、刷新恢复、播放和 MIDI 一致性验证。结果写入 `artifacts/recent-generations.json`。
