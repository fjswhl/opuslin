# Opuslin

<a href="https://opuslin.uk/"><img src="public/icons/opuslin-signature.svg" width="210" alt="Opuslin"></a>

**[Opuslin · See the Music](https://opuslin.uk/)** lets you listen to complete classical piano performances, follow the score in real time and hear how the harmony changes. The browser engraves scores, generates performances and renders piano audio on your device.

[Quick start](#quick-start) · [Product roadmap](PRODUCT.md) · [Work catalogue](catalog/works/README.md) · [Repertoire plan](catalog/REPERTOIRE.md) · [Repertoire skill](.agents/skills/pianora-repertoire/SKILL.md) · [Catalogue storage and imports](catalog/README.md) · [AGPLv3](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)

## Quick start

Use Node.js 24 and npm. From the repository root, run the following commands to start the app and listen to the bundled recordings.

```sh
npm ci
npm run setup:runtime
npm run dev
```

Open [the local app](http://127.0.0.1:5173/) and press play in **Discover**. The first visit defaults to Chinese. Select **English** at the top of the page to switch languages. Vite proxies public catalogue and preset requests to [opuslin.uk](https://opuslin.uk/) by default. Set `PIANORA_CATALOG_ORIGIN` to use a different catalogue server.

See [local models and builds](#local-models-and-builds) to generate performances. To contribute, start with the [project rules](AGENTS.md) for interface changes or the [score review guide](catalog/works/review/README.md) for music. See the [roadmap](PRODUCT.md#free-access-and-open-development) for the project’s open development goals.

## Find music

- In **Discover**, try `Chopin Op.9/2` or the Chinese queries `月光` (Moonlight) and `肖邦夜曲` (Chopin nocturnes). In **Works**, filter by instrumentation and availability. Each work lists its known movements, playable editions and sources. Choose **Contribute** to [suggest a source or volunteer to review a score](catalog/works/review/README.md).
- In **Composers**, search by name in Chinese or the original language. You can also select a composer’s name in the player, on a work page or in an album. For example, [Bach’s page](https://opuslin.uk/#composers/Bach) lets you browse albums, search by title or BWV number and see works still missing scores.
- In **Albums**, browse by composer or search by title or opus number. Try [Chopin’s Nocturnes, Op. 9](https://opuslin.uk/#albums/chopin-nocturnes-op-9) or [Book II of Bach’s *The Well-Tempered Clavier*](https://opuslin.uk/#albums/bach-wtc-2). Pick a track or choose **Play in order**. Select the track number in the player to jump to another piece. Previous and next skip missing scores and keep the editions you chose. In landscape on a phone, the controls sit beside the score. See [album grouping](catalog/works/README.md#browse-albums) and the [browser verification report](artifacts/album-browser/README.md).

## Public score library

Cloudflare D1 stores the catalogue. R2 stores scores and attachments. The browser lists results by composer in pages and fetches each score when you open it. You can import additional collections independently. See [storage, free allowances and imports](catalog/README.md).

## Music stand for practice and performance

[Open Bach’s Prelude in C major](https://opuslin.uk/#stand/score/bach_wtc1_prelude1) or select the stand icon beside a piece. Opening the stand from the player pauses playback and marks the current bar. Closing it preserves the position, edition and queue. To hear a passage, choose **Listen from bar** and select the starting bar.

Tap the left or right edge of the score or use the arrow keys, Page Up or Page Down to turn pages. In half-page mode, the top half or left page turns first so you can keep reading the other half. Tap the centre or press F to toggle full screen. The stand remembers your last bar for each score on this device and keeps the screen awake when the browser supports and permits it.

To replay the stand checks against a local production preview with catalogue access, install Python Playwright, Chromium and WebKit. Run `python3 scripts/verify-stand.py http://127.0.0.1:4199 artifacts/stand` to save screenshots and results.

## Listen and follow the score

Opening a piano score prepares a complete VirtuosoNet performance in the browser. Album playback and imported piano scores use the same process. The first model download is about 45 MiB. Choose **Use original score** to skip it. If the model is unavailable or makes no progress for 20 seconds, the player falls back to the original score and offers a retry. Opening a score is silent until you press play or start an album in sequence.

Discover rotates the featured recording daily using your device’s date. Recently played library scores resume at the saved position in the notation. Open **Score and credits** to switch editions, import a score, check attribution or download the source file.

- **Follow score.** A vertical line tracks your position. The keyboard below lights up in time with the selected performance. Amber and vermilion distinguish the hands, with pitch used as an estimate when voice information is missing. Select a note or use the previous and next bar buttons to jump. You can also move focus with the arrow keys and press Enter or Space to seek. In the Studio, **Sound & export** and **View score** include harmonic analysis.
- **Play along.** Tap a key or slide across the keyboard with a finger or mouse. Stay near the front for white keys only, or slide higher to include black keys. Touchscreens support multi-finger chords. The keys use the same Abbey Steinway D as the Discover recordings. Keys you play turn teal until you release them. Press Tab to focus the keyboard, use the left and right arrows to choose a note and press Space or Enter to play it. Playing along leaves the playback position and exported MIDI unchanged.
- **Performances.** Use the menu above the score to switch between VirtuosoNet and **Original score**. The automatic take stays out of your generation history. Adjust it while listening in the Studio, or choose a model and parameters in **Advanced performance settings** and select **New take**. With PianoFlow, you can select bars on the score to regenerate just that passage.
- **Tempo.** In **Studio → Shape performance**, set the speed from 50% to 150%. Pitch, touch and local tempo variations stay intact. Pedals and ornaments follow the new speed. Style presets preserve the speed, and **Reset performance** restores 100%. MIDI and WAV exports use the current speed.
- **Rubato.** VirtuosoNet defaults to **Natural**, which smooths changes between beats while preserving phrasing, written tempo changes and fermatas. In **Shape performance**, move towards **Even** for a steadier pulse or **Model rubato** for the full local variation. All three settings keep the same overall pace. You can adjust them during playback.
- **Score reading and tempo calibration.** VirtuosoNet reads dynamics, hairpins, tempo instructions, articulations, slurs, grace notes and rests by staff and voice. Numeric tempi take priority over estimates from text. The model varies the pace within phrases while keeping the elapsed time from the first to the last beat within 5% of the score baseline. Lead-in silence, individual note offsets, final resonance and manual speed changes are measured separately.
- **Sustain pedal.** VirtuosoNet follows written pedal changes at the performed tempo. In long unmarked passages it uses the bass line, harmonic changes and rests. Adjust **Studio → Shape performance → Sustain pedal** between **Dry** and **Rich**. The built-in piano and WAV exports simulate half-pedal decay. MIDI preserves continuous CC64 values, whose effect depends on the receiving instrument.
- **Ties and long notes.** All four engines hold tied LilyPond and MusicXML notes through pedal changes at the performed tempo. Notes of a half note or longer retain at least 80% of their written duration, except staccato and grace notes. Repeated pitches leave time for key release. Resuming or seeking into a held note plays only the remaining duration. The Yamaha C5 resumes within the sample. The piano SoundFont approximates this with a soft attack.
- **Review a transcription.** Compare the original recording with the transcription bar by bar. Select notes by beat, change pitches, add or remove notes and undo edits. Changes affect the preview and exports. Local saves omit the source recording.
- **My music.** Browse favourites, manually saved takes and recent generations by work. When available, saved performances include the score and its timing map. Older MIDI-only saves still play. Clearing site data removes local versions.

After updating a bundled LilyPond source, run `node scripts/prepare-score-playback.mjs` from the repository root to rebuild the baseline performance. If the source digest matches, the browser loads the MIDI and performance markings together. It compiles other library editions on first use and can reuse the local cache. Directly uploaded scores stay out of that cache.

### Transpose a piano score or change its mode

Select **Transpose** beside the score (beside the title on a phone). Choose a target key, step by semitone or try a suggested key with fewer accidentals. The range is at most one octave in either direction, within A0–C8. Scores with no explicit key signature offer semitone changes. Applying a change keeps the current playback position and shifts the notation, keyboard and both listening tracks together. **Reset key** restores the original. On a featured recording, **Open & transpose** opens the playable score and leaves the recording unchanged.

Open **Transpose → Change mode** on a score with an explicit major or minor key. Set the tonic and mode independently. Use **Original** and **Arrangement** to compare up to ten seconds of the same passage on piano before applying. Each edit starts from the original score.

- Choose major, natural minor, harmonic minor, melodic minor, Dorian, Lydian, Mixolydian, Phrygian, major pentatonic or minor pentatonic. Melodic minor uses natural minor on the way down.
- **Standard** maps scale degrees at each written key change. **Smart** also follows melodic motion, protects chromatic runs and uses written or inferred chords to retain a leading tone at a minor dominant-to-tonic cadence. These are local musical rules. Review chromatic passages, dense chords and pentatonic reductions by ear.
- MusicXML and MXL arrangements retain the written structure, including repeats and ties. Unrecognized chord labels may be omitted. MIDI and LilyPond arrangements use a new engraving generated from the notes. Standard MIDI carries the corresponding key signature and a major/minor flag. The chosen mode and method travel in the saved version or catalogue link.
- **Remember this key** stores the key choice on this device for the current catalogue piece or file fingerprint. A shared catalogue link opens its specified key without replacing the listener's preference.
- **Save version** stores the original source and the named key and mode settings in the signed-in user's private library. Local transposition and export work without an account. Imported files have no public key link.
- **Export** provides the current performance as MIDI, a printable A4 or Letter PDF and MusicXML. PDFs contain high-resolution rendered pages. MusicXML and MXL imports keep their original notation structure. MIDI and LilyPond exports to MusicXML reconstruct notation from the written notes, so layout and expression markings can differ. Use **Download original score** to keep the source file.
- To repeat the browser checks, install Chromium with Playwright and run `uv run --with playwright --with mido --with pymupdf python scripts/verify-transpose.py http://127.0.0.1:5173 artifacts/transpose`. The command saves screenshots, MIDI comparisons, MusicXML and independently rendered PDF pages. Append `modes` to exercise mode conversion and audition switching, or `mode-studio` to generate a new performance locally. The optional `library` and `mode-library` scenarios use only local signed test sessions from `scripts/ci-accounts.sh`.

### Verify playback

Use a local Worker with `catalog/seed` imported and the piano and model assets installed. The following checks need Python Playwright, mido and Chrome. Adjust the port to match your server. The final script’s `--transcribe` option also needs WebGPU and the Small Q4 model.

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

Inspect `listening.json` and `library/checks.json`. The output directory also includes screenshots of following the score, seeking, saving and reopening a performance, plus MIDI exports. `holds/report.json` records note attacks and releases, pause and resume events and seeks at the start of Chopin’s *Fantaisie-Impromptu*, along with results from all four engines on a test score. `keyboard/keyboard.json` reports notehead counts per system and vertical margins throughout a piece. `mobile/walkthrough.json` records mobile layout and overflow checks.

`verify-score-images.py` needs access to Chopin’s Étude, Op. 10 No. 1 in the library. Alternatively, pass `--scores <score-root>` for a local directory containing `nifc/61bba5a378fc38.mxl`. The script decodes every full-page, system and highlight image, checks note seeking on desktop and mobile and saves `images/report.json`. Add `--fault` to simulate a corrupt system image and check recovery from the full page.

## How the browser plays a score

1. **Read the score.** Opening a piece starts playback preparation and engraving. If the annotations are missing, a Web Worker compiles LilyPond with `@sightread/lilypond-wasm`, including the Mutopia 2.18 compatibility fixes and Scheme hook. MusicXML and MIDI use their own parsers. For MIDI, opening the sheet or enabling score following loads PlanetScore and converts the file to MusicXML locally. Playback keeps the original timing. The listening and full-score views share the same engraving.
2. **Extract ornament markings.** The custom LilyPond Scheme engraver `Demo_arpeggio_collector_engraver` records the exact positions of markings such as `\arpeggio` that standard MIDI omits.
3. **Generate a performance.** VirtuosoNet is the default. Choose a different model under **Advanced performance settings**. PianoFlow and DExter use WebGPU or WASM. Pianist Transformer and VirtuosoNet run with WASM in a Web Worker. Score parsing, sampling and MIDI generation run on your device.
4. **Restore arpeggios.** The player rolls marked chords from the lowest note up, keeping the model’s rubato, dynamics and voicing. Sliders let you adjust the roll during playback.
5. **Render audio.** Web Audio handles playback and offline WAV export.
   - The Yamaha C5 (Salamander) uses five velocity layers for a quick start. The SpessaSynth AudioWorklet supports Abbey Steinway D, Nice Steinway v3.8, Dore Mark Fazioli F308 and local `.sf2`, `.sf3` and `.dls` files.
   - `public/audio/sympathetic_resonance.js` models sympathetic string resonance with 28 damped modes, string inharmonicity and a four-line soundboard diffuser.
   - A `ConvolverNode` applies impulse responses for the Vienna Musikverein, 18th-Century French Salon, La Scala Opera Hall and St. Nicolaes Church.
   - WAV export uses `OfflineAudioContext` with the same string resonance and hall convolution as playback.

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

## Seven ways to edit a PianoFlow performance

1. **Generate a batch.** Create 2–8 takes for comparison, varying `cfmSteps`, `cfmStepFactor` and seeds.
2. **Continue from an opening.** Keep bars `1..K` fixed and generate new continuations.
3. **Regenerate a passage.** Keep the opening and ending fixed. Bidirectional flow matching uses the surrounding music to replace bars `A..B`.
4. **Adjust one dimension.** Resample velocity, timing and rubato, note duration or sustain pedal while keeping the other dimensions fixed.
5. **Plan tempo and dynamics.** Set cues bar by bar along the timeline. These guide the flow matching solver towards the target expression.
6. **Conduct live.** On WebGPU, move the tempo and dynamics sliders during playback. The engine looks ahead 0.25 seconds, discards unplayed cached results and responds in roughly 60–150 ms.
7. **Continue in a pianist’s style.** A TypeScript dynamic programming algorithm aligns a pianist’s MIDI recording with the first `K` bars. PianoFlow uses that touch, rubato and pedalling to continue the piece.

---

## Local models and builds

The bundled recordings play without downloading the performance models or piano samples. Install the assets you need for local generation, engraving or export.

```sh
# Install all piano SoundFonts (about 1.1 GB).
# For the default Abbey Steinway D alone (38 MB), run npm run setup:soundfonts abbey.
npm run setup:soundfonts

# Export SyMuPe/PianoFlow-base to public/models/pianoflow_score_context_fp32.onnx.
# This requires Python, symupe and onnxruntime. See scripts/export_pianoflow_onnx.py.
python scripts/export_pianoflow_onnx.py

# Optionally compress installed release binaries for the browser download cache.
npm run setup:packs

# Install the other three models from the pinned GitHub release using curl and tar.
npm run setup:performance-models

# Verify the bundled scores and prepare the default performances.
npm run setup:listening
```

Run `npm run dev` for development. To check a production build locally, run `npm run build && npm run preview`. With Python Playwright and Chromium installed, run `python3 scripts/verify-opuslin.py http://127.0.0.1:5173 artifacts/opuslin-local` against the development server to check both languages, responsive layouts and playback. For the live site, run `python3 scripts/verify-opuslin.py https://opuslin.uk artifacts/opuslin-production`. Both runs save screenshots and layout results.

Vite caches a stack-optimized copy of LilyPond under `node_modules/.cache/pianora`. The first build or the first LilyPond request in development runs Binaryen once. The browser can still engrave scores locally in a worker.

### Existing Pianora installations

If `origin` points to the original Pianora repository, update it with `git remote set-url origin https://github.com/fjswhl/opuslin.git`. Opuslin retains the original Cloudflare resource names, `PIANORA_*` environment variables, browser storage keys and internal score IDs so existing installations can access the same data.

The live site remains [opuslin.uk](https://opuslin.uk/). Installed apps update when opened online. Until offline assets finish downloading, opening the app offline may show the previous version. Keep site data to preserve local recordings, performances and favourites.

### Discover recordings

[Six ways to listen](https://opuslin.uk/listen/) presents six complete performances with listening notes.
Each record has a permanent edition URL such as [Chopin at 0:46](https://opuslin.uk/listen/chopin_op9_2/v1/?t=46).
Open **Share performance** in the expanded player to copy a link from the beginning or the displayed second.
The recipient starts playback explicitly. Reloading restores local progress. Clear it using the button next
to **Resume** in Discover. A score shared from a private library uses a separate, revocable link.

Selecting a matching solo edition in the catalogue opens its recording and synchronized sheet.
Use **Open piece** to edit. Other cold catalogue starts can play the lightweight stereo Steinway bank.
Long tones fade sooner in this preview. Open the studio for the full instrument, or select a different
sound. Album queues preserve their order and score-based playback.

The build emits HTML previews for the programme and all six tracks. Render the artwork after changing
sleeves with `python3 scripts/render-social.py http://127.0.0.1:5173 public/social` against Vite.
Keep published recording IDs and version paths stable when adding editions. The catalogue totals count
entries, works with playable scores, and linked scores separately.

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
opuslin.uk.     300 IN CNAME m.opuslin.uk.
www.opuslin.uk. 300 IN CNAME m.opuslin.uk.
m.opuslin.uk.   300 IN A     104.21.43.146
opuslin.uk.     300 IN HTTPS 1 m.opuslin.uk. alpn="h2,http/1.1" ipv4hint="104.21.43.146"
opuslin.uk.     300 IN HTTPS 2 opuslin.uk.eo.dnse4.com. alpn="h2,http/1.1"
```

Keep the DNS-only TTL at `300` s (or `600` s once steady) so Chinese ISP recursive resolvers do not re-query overseas authoritative nameservers every minute; lower it temporarily to `60` s only before an IP rotation or rollback. `www.opuslin.uk` shares `m.opuslin.uk`'s tested IPv4 (and Cloudflare's wildcard Universal SSL certificate for `*.opuslin.uk`) and is permanently redirected (`301`/`308`) to `https://opuslin.uk` by the dedicated `pianora-www-redirect` Worker (`wrangler.www.jsonc`, deployed automatically by `scripts/deploy-accounts.mjs`). Keeping `www` on its own lightweight Worker—or an equivalent Cloudflare Redirect Rule—ensures static paths such as `/` and `/help/en/` redirect without adding Worker invocations to apex static asset traffic.

Clients that honor HTTPS service priorities can try EdgeOne via `opuslin.uk.eo.dnse4.com` as a second choice. EdgeOne proxies to the Worker custom domain `origin.opuslin.uk`. Clients using only ordinary DNS have one address and no automatic EdgeOne fallback. Verify EdgeOne's certificate and renewal method while the apex CNAME points elsewhere. File-based validation may require directing traffic back to EdgeOne or configuring [delegated DNS validation](https://cloud.tencent.com/document/product/1552/90437).

Both paths keep `opuslin.uk` as the TLS and HTTP hostname. Preserve the `opuslin.uk/*`, `m.opuslin.uk/*`, and `www.opuslin.uk/*` Worker routes and keep all three hosts outside Workers Custom Domains (do not re-introduce `origin.opuslin.uk`'s secondary IP `172.67.180.77` unless verified on China Mobile, where it has repeatedly hit TCP resets). Visiting **https://m.opuslin.uk** directly opens a separate public entry for listening and local work. Browser storage is separate. Clerk and the private library stay on the main site.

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

# For a one-time upload to R2, pass --remote.
# Without this flag, Wrangler 4 writes to local .wrangler/state.
npx wrangler r2 object put pianora-assets/models/pianoflow_score_context_fp32.onnx \
  --file public/models/pianoflow_score_context_fp32.onnx \
  --content-type application/octet-stream --remote
```

`public/.assetsignore` keeps the oversized binaries out of the static asset manifest, and
`run_worker_first` routes `/soundfonts/*`, `/models/*`, `/ort/*` through the Worker so R2
stays same-origin (no CORS, no Hugging Face dependency at runtime). The version of Wrangler
pinned in this repository limits `r2 object put` uploads to 300 MiB per file.

### Continuous deployment (GitHub Actions)

`.github/workflows/deploy.yml` builds and deploys on every push to `main` (also manually via
`workflow_dispatch`). It restores the gitignored runtime files with `npm run setup:runtime`,
typechecks, restores or creates the binary download packs, verifies the bundled sheet layouts, generates performances, builds the UI, then runs `wrangler deploy`. For a PianoFlow model declared with a GitHub Release tag, CI can download and verify the original model before publishing it to its versioned R2 path.

Configure the following repository secrets under **Settings → Secrets and variables → Actions**.

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | API token using the **Edit Cloudflare Workers** template, scoped to zone `opuslin.uk` |
| `CLOUDFLARE_ACCOUNT_ID` | The ID of the Cloudflare account that owns the Worker and storage resources |

For [production monitoring](OPERATIONS.md#abuse-protection-and-alerts), configure two additional read-only Actions secrets. Use `CLOUDFLARE_ANALYTICS_TOKEN` for usage on the hosting account and `CLOUDFLARE_ZONE_ANALYTICS_TOKEN` for visitor HTTP statistics on the production zone. Each check requires its own credential. Keep the deployment token out of both checks.

---

## Project architecture

The interface uses React 19, TypeScript, Vite, Tailwind CSS v4, Zustand and Lucide. The three layers below keep the audio, model inference and WebAssembly engines independent of React.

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
    ├── records/RecordHeader.tsx
    ├── ScoreSidebar.tsx
    ├── PipelineHeader.tsx
    ├── TransportBar.tsx
    ├── PianoRollCanvas.tsx
    ├── WorkbenchPanel.tsx
    └── SheetMusicPanel.tsx
```

---

## License

Copyright © 2026 Opuslin contributors. You may redistribute and modify Opuslin’s original software under the [GNU Affero General Public License, version 3 only](LICENSE) (`AGPL-3.0-only`). The software is distributed without warranty, including any implied warranty of merchantability or fitness for a particular purpose.

Open **More actions → Source & licenses** in the app or visit the [source and licenses page](https://opuslin.uk/licenses/). If you run a modified version as a network service, prominently offer its users the corresponding source at no charge. Keep the source and build scripts for the version they actually use available. The GitHub Actions build uses `GITHUB_REPOSITORY` and `GITHUB_SHA` for the links. For other deployments, set both to the public GitHub repository and full commit of your build or adapt [the source links](scripts/licenses.mjs) to your hosting provider.

The build renders the notices and collects package terms and score credits without adding them to the player bundle. To verify a local preview with Playwright and Chromium installed, run `python3 scripts/verify-licenses.py http://127.0.0.1:4173 artifacts/licenses`. For a deployed build, use its origin and append `--revision` followed by the full commit SHA. The check saves screenshots, license file hashes and coverage counts.

## Credits and third-party assets

Read the [third-party notices](THIRD_PARTY_NOTICES.md) before redistributing assets. Scores, recordings, fonts, models and samples retain separate terms. Some are restricted to noncommercial use. Confirm any outstanding permissions for your distribution. The [catalogue guide](catalog/README.md#additional-piano-collections) identifies restricted score collections.

- [SyMuPe / PianoFlow-base](https://huggingface.co/SyMuPe/PianoFlow-base) generates expressive performances.
- [@sightread/lilypond-wasm](https://www.npmjs.com/package/@sightread/lilypond-wasm) compiles LilyPond in the browser.
- MusicXML text symbols use Pianora Symbols, a renamed subset of Steinberg's [Bravura Text](https://github.com/steinbergmedia/bravura/tree/37b194378b710cc40e406ab6c4b07608bb9548ae) ([SIL OFL 1.1](public/licenses/Bravura.txt)). See [the subset script](scripts/subset-score-symbols.py) to reproduce the font.
- [SpessaSynth](https://github.com/spessasus/spessasynth_lib) provides the SoundFont2 AudioWorklet.
- Acoustic piano samples include Soundfonts4U and [Salamander Grand Piano v3](https://tambien.github.io/Piano/audio/C4v10.mp3) by Alexander Holm ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)).
- The hall responses come from Voxengo Free Impulse Responses via `oramics/sampled`.

## Loading and caching

Opening a piece fetches its source and prepares the original performance. Generating starts model loading alongside any remaining score preparation. The browser Worker extracts MIDI and arpeggio events without fitting pages. The SVG pass engraves the score with LilyPond, caching repeated named glyph paths for that run. The piece and studio views reuse the same engraving for the current source. The most recently prepared source is reused across seed and parameter changes. The tokenizer is emitted as a Vite content-hashed module paired with the model in `src/engine/assetRelease.ts`.

`public/_headers` gives hashed `/assets/*` a one-year browser TTL. HTML keeps the Workers Static Assets revalidation default. Model and soundfont requests use a revision from the release manifest. The same-origin Worker checks the R2 ETag, caches successful full GETs in the local Cloudflare edge cache, and supports range reads from those cached objects. Unversioned URLs remain available for older clients.

The default piano, PianoFlow model and its ORT runtime are split into individually verified gzip chunks. The default piano can download while the app is idle. Performance models load on demand. Explicitly selecting PianoFlow also enables preloading its assets. Data-saving, cellular and slow connections skip background downloads. Choosing another piano loads it on demand. Foreground use shares in-flight chunks, and later visits reuse the compressed bytes in Cache Storage. If a pack is unavailable, the app falls back to the original asset. Run `scripts/verify-asset-packs.py` to exercise background transfer, cache reuse, recovery and playback.

For an asset update, upload the file to a **new R2 key**, record its actual R2 ETag in the manifest, and update the matching tokenizer before building. Keep previous keys for older sessions. The first release references the existing keys in place.

To serve these public binaries via a dedicated CDN hostname instead, connect an R2 custom domain, enable a Cache Rule for the model and soundfont paths (keep the revision in the cache key), set object cache metadata, and configure CORS for the studio origin. Set `VITE_R2_PUBLIC_ORIGIN` to that HTTPS origin **at build time** (or set the identically named GitHub repository variable for CI). This bypasses the same-origin Worker for these files. Without this setting, no Cloudflare account changes are required.

Run `scripts/verify-studio.py` against a production build as described in the script. `PIANORA_URL` selects the server and `PIANORA_ARTIFACTS` selects the evidence directory. Set `PIANORA_VERIFY_EDGE=1` against Wrangler or the deployed Worker to also check static headers, cached byte ranges, conditional requests and legacy URLs. For local Wrangler tests, populate its local R2 bucket with the release model, default soundfont and ORT WASM files using `wrangler r2 object put ... --local`. The browser run records the initial assets, overlap of model transfer and compilation, and soundfont request count in `loading-performance.json`.

To check score expression and speed in Chrome, run `uv run --with playwright --with mido python scripts/verify-score-expression.py http://127.0.0.1:4173 artifacts/score-expression` against a production preview with the local model, catalog and piano assets. It saves score fixtures, MIDI exports, desktop and mobile screenshots and a JSON report.

Run `scripts/verify-score-compilation.py` against a production build to verify browser compilation, engraving and source reuse across seed changes. Run `scripts/verify-browser-engraving.py` to compare reference and optimized Worker timings, MIDI, arpeggio events and every SVG page through real playback. The scripts write `score-compilation.json` and `browser-engraving.json` to the evidence directory.

The listening view follows the selected performance with the current and next engraved systems in playback order. LilyPond supplies the system bounds, bar lines and volta events. The player lights the current engraved note column using the selected take’s attack times. Run `scripts/verify-follow-score.py` against the local production build to exercise playback, seeking, repeats and the mobile layout and capture screenshots.

## Help, privacy and availability

Use [Help & contact](https://opuslin.uk/help/en/) for [feedback](https://opuslin.uk/help/en/#contact), the [privacy policy](https://opuslin.uk/help/en/#privacy) and [terms of use](https://opuslin.uk/help/en/#terms). Use [private security reporting](SECURITY.md) for security problems. The [operations guide](OPERATIONS.md) covers email configuration, request handling, monitoring, recovery and release checks.

Anyone can listen to full public performances, follow scores, import files and keep local favourites. On the main site, each browser gets three manual performance starts and three transcription starts per UTC day as a guest. Signing in lifts the guest prompts. These counters run on the device. Requests for public resources and cloud writes also have independent server limits.

## Accounts and private scores

Open **My profile** at `/#profile`. When accounts are enabled, **My music → Cloud library** also opens the private library. Opening your profile or saving a work loads Clerk on demand. Clerk handles registration, sign-in and verification email. The Worker checks the Clerk session signature, issuer, expiration and authorized origin before accessing the owner’s scores in D1 and private R2. **Save to library** in the score credits saves the source score.

The initial cloud limits per account are 512 MiB, 50 new saves per UTC day and 20 active public links. Retrying the same save is idempotent. **My profile** shows current usage. Use the item menu to delete a cloud item and revoke its share. This leaves local copies alone. Request account deletion in **Cloud storage & account**. A request revokes all existing links and pauses new saves and shares. You can withdraw it until processing starts. The old links stay revoked.

In the Studio, **Save final performance** uploads the selected take’s final MIDI and any available score and timing data. Choose **Open performance** in the private library to return to the Studio. **Share performance publicly** creates a link that the owner can revoke. Anyone with the link can play or download the MIDI and view the saved score without signing in or running a performance model. Older recording links still stream their original audio. Set `PIANORA_TEST_PERFORMANCE=1` when running `scripts/verify-clerk-login.py` with local model assets to exercise the full sharing flow. The test writes `artifacts/shared-performance.json`.

Create a Clerk Hobby production instance for `opuslin.uk`, enable email codes for registration and sign-in, and verify the DNS records supplied by Clerk. Set the GitHub repository variable `CLERK_PUBLISHABLE_KEY` to the production publishable key. The Worker fetches public signing keys from the instance. Set `PIANORA_D1_ID` to the private library database ID. The account controls appear when the Worker has the database, bucket and publishable key.

Deployment applies D1 migrations. With a restricted deployment token, run `PIANORA_D1_ID=<uuid> node scripts/deploy-accounts.mjs --apply-schema` using an authorized Wrangler profile and set the repository variable `PIANORA_APPLIED_SCHEMA` to the printed database ID and digest. Changes to the migration files or database require a new migration run.

For local development, run `CLERK_PUBLISHABLE_KEY=<dev publishable key> node scripts/account-config.mjs --local`, then `npx wrangler d1 migrations apply DB --local -c wrangler.accounts.generated.json`. Build the frontend and start `npx wrangler dev --local --port 8791 -c wrangler.accounts.generated.json`. Run `bash scripts/ci-accounts.sh` after building with Python Playwright and Chromium installed to verify private access against a local Worker with signed session fixtures. The report is written to `artifacts/accounts.json`. For the hosted login flow, start the local Worker with a Clerk development instance in test mode and run `python3 scripts/verify-clerk-login.py` with its development `CLERK_SECRET_KEY`. It exercises the email-code form, restores a saved score after refresh and writes `artifacts/clerk-login.json`.

## Interface language and translations

Use the language selector at the top of the page to switch between **中文** (Chinese) and **English**. The first visit defaults to Chinese. The browser stores your choice under `pianora.locale`. You can switch languages while listening to or practising the current score.

The Chinese source strings serve as message keys. English translations live in `src/i18n/en.json`. Components call `t(key, ...values)` with placeholders such as `{0}` and `{1}`. For asynchronous messages held in state, use `message` when storing them and `display` when rendering them. The account API receives the interface language through `Accept-Language`. The sign-in component follows the selected language, and Clerk delivers verification emails.

Start `npm run preview` with local performance assets, then run `python scripts/verify-i18n.py` with Python Playwright and Chromium installed. The script writes `artifacts/i18n.json` and two screenshots.

## Harmony during playback

The Studio opens **Follow score** by default. During playback in **Sound & export** or **View score**, the current chord is highlighted alongside its type and the next chord. **Show scale degrees** adds Roman numerals in the current key below each chord. For MIDI, you can inspect the current chord before selecting **Show MIDI follow score** to open the notation.

Opuslin reads written MusicXML chord symbols or LilyPond `ChordNames` first. Elsewhere it estimates chords from the original pitches, bass notes and durations. Arpeggios, dense passing notes and brief modulations can admit multiple interpretations. If the scale degree is uncertain, only the chord appears. Run `python scripts/verify-harmony.py` against a preview with local assets to capture screenshots and a JSON report.

## Recent generations on this device

**Recent generations** in the Studio lists the last 10 successful generations in this browser by time, without sign-in. A batch counts as one entry. Reopen it to switch takes, listen, view the score or export MIDI. The site stores this history in IndexedDB. Clearing site data removes it.

Run `python scripts/verify-recent-generations.py --url http://127.0.0.1:4173` against a local production preview with the Pianist model and piano soundfont. It exercises 11 generations, eviction of the oldest entry, restoration after refresh, playback and MIDI consistency. Results go to `artifacts/recent-generations.json`.
