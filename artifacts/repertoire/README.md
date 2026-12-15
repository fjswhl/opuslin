# Work catalogue and repertoire verification

- The [fifteen keyboard works](keyboard-fifteen/README.md) cover 61 positions and 62 files. The two versions of Bach’s Sarabande share a position. This report includes the visual readings, adjacent repeat endings, shared piano keys and a Mozart catalogue number containing a slash.

- The [twenty keyboard albums](twenty-albums/README.md) cover 200 distinct positions. Fourteen new scores and eighteen revisions accompany 168 retained files. Checks cover the closing Aria, the five Promenades, unbarred scores, and the distinction between a complete edition and a partially filled work page.
- The [nine Romantic albums](romantic-nine/README.md) cover 49 positions with 13 new editions and 36 retained files. The audit includes a separate check of the 24-prelude sequence and the month order in *The Seasons*.
- The Chrome checks against the [development server](browser/walkthrough.json) and [production preview](preview/walkthrough.json) cover Chinese and English, combined searches, touch viewports, keyboard navigation, filters, pagination, missing scores and retries. Each piece has a count of audio commands and a playback position recorded after the score became visible. Screenshots accompany both reports. The checks verify that playback starts. They do not assess an entire performance by ear.
- The [original Discover report](discovery/report.json) covers catalogue filters, excerpt previews, alternative performances and mobile checks.
- The [compilation log](compilation.jsonl) covers the [five bundled editions](../../catalog/works/editions/manifest.json). Each line gives the source checksum, note count, duration and page count.
- The [publisher MIDI comparison](publisher-midi.json) matches each pitch to the nearest unused onset within 0.3 quarter notes. Chopin’s Op. 9 Nos. 1 and 2 had four and one additional attacks respectively, with positions saved for review. All 2,739 pitches and onsets in Joplin’s *Bethena* matched. The comparison excludes duration, dynamics and pedal. The two Bach editions underwent compilation, engraving and playback checks only.
- The [Audiveris draft](omr/draft.json) and [browser report](omr/browser.json) preserve the uncorrected result. The MXL comes from Renato Biolcati Rinaldi’s Chopin nocturne at [Mutopia 1590](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1590). Pianora used Audiveris 5.11.0 and replaced local paths with source links. This adaptation retains [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). It contains obvious errors and omissions and remains outside the library. See the [review guide](../../catalog/works/review/README.md) for reproduction steps.
- The [visual transcription of Chopin’s Op. 9 No. 2](vision/README.md) uses the same source for the whole piece. It includes the corrected MXL, print score and reproducible browser comparisons. The library has no duplicate entry for this experiment.
- The [VirtuosoNet ornament checks](virtuoso/README.md) cover first playback, caching, import, live adjustment and export.

## Check a local batch

The [local report](local-check.jsonl) covers one MXL and five bundled LilyPond files. After installing dependencies, run the following commands from the repository root without Chrome, a development server or network access. See the [local review guide](../../catalog/REPERTOIRE.md#check-scores-locally) for same-edition MIDI comparisons and interpretation.

```sh
report="$(mktemp)"
npm run --silent scores:check -- --strict-ornaments artifacts/repertoire/vision/Nocturne.mxl \
  catalog/works/editions/bethena.ly catalog/works/editions/chopin_op9_1.ly \
  catalog/works/editions/chopin_op9_2.ly catalog/works/editions/wtc_prelude_893a.ly \
  catalog/works/editions/wtc_prelude_893b.ly > "$report"
diff -u artifacts/repertoire/local-check.jsonl "$report"
```

## Reproduce browser checks

Install the runtime assets, Chrome and uv. Both servers need catalogue API access. From the repository root, run `npm run catalog:works`, `npm run typecheck` and `npm run build`. In separate terminals, start `npm run dev -- --port 5187 --strictPort` and `node_modules/.bin/vite preview --port 4188 --strictPort`.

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

By default the MIDI comparison downloads three reference files from Mutopia and verifies their hashes. Use `--references DIR` to point to local copies. All comparisons run locally.

The [Debussy solo inventory and production checks](debussy-solo/README.md) cover the 24 positions across both books of preludes, nine new scores and public availability of the remaining solo pieces.
