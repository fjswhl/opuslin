# Lyric Pieces, Humoresques and Woodland Sketches

The [catalogue](catalogue.tsv) lists every position, including two files from the [previous batch](../classics/README.md). The [edition notes](../../../catalog/editions/lyric-albums/README.md) and [source register](../../../catalog/collections/lyric-albums.json) cover 19 new scores and 3 replacements that keep their URLs and IDs.

## Score review

- [Visual readings](visual.json) record the first draft and final XML digests, the printed system number and first bar of each system, and shared pitches. These 22 scores have 291 systems in the prints and 56 pages when re-engraved with MuseScore.
- [Re-engraving](engraving.json) compares the score to a MusicXML re-export. All 1,443 measure starts, lengths and attacks of measured notes agree. Of 17,543 written pitches including ties and graces, 17,541 have the same pitch, onset and duration. In Humoresque No. 1, bar 12, MuseScore associates the two closing grace notes with the start of the trilled note. We keep F4 and G♭4 after it. The browser plays them just before the next attack on beat 40 on the first pass.
- In the difference lists, `+65@2*1/2` means the new score has MIDI pitch 65 at offset 2 for half a quarter note. Minus signs mark the comparison edition. The old Butterfly skips bar 16, so later bars were aligned before comparison. The [independent Grieg check](grieg-comparison.json) compared 3,022 pitches, onsets and durations. Six follow the print where the data differs. No DCML score files are distributed here.
- [Voice timing](voices.json) and [strict imports](checks.jsonl) cover 24 scores and 1,571 measures. The player reads 21,721 note onsets and adds 427 attacks when interpreting ornaments. Notes shared by voices sound once. These counts include repeats.

## Two reading widths

[Chrome measurements](edges.tsv) compare the same 51 files in the current renderer and at `11f94d1`. Each row describes one width. The gap is in SVG units between the rightmost symbol and the end of the staff in a measure. A nonpositive value counts as one overrun. Grace checks include space for the clef and main note, and connections to stems, beams and slurs.

| Scores | Overruns before → after | Grace issues before → after | Pages after, desktop / compact |
| --- | --- | --- | --- |
| All 24 album tracks | 98 → 0 | 26 → 0 | 78 / 220 |
| 27 other scores | 277 → 35 | 12 → 0 | 149 / 419 |

The four control scores with residual overruns are Chopin Op. 44 (1) and Debussy L. 136 No. 11 (20), L. 117 No. 7 (12) and L. 123 No. 8 (2). None gained overruns. The extra width on reflow is capped at 15% to keep dense systems readable.

[Before](layout-before.json) and [after](layout-after.json) check noteheads and absolute follow-score times in both widths. In To a Water-lily the staves change from three to two to three to two at measures 1, 17, 33 and 47. Suppressing the extra staff removes 25 placeholder rests per width. The other two scores still gain a third staff at measures 37 and 56. With a pitch, a staff direction, or a missing system break at a transition the renderer keeps all staves.

## Reproduce locally

Run from the repository root with the app on port 5215, Python Playwright and Chrome installed. For a baseline use a separate checkout of `11f94d1` served on another port, the same input files and `--origin`. Use `--record` on the edge checker to save existing collisions. The layout checker returns a nonzero status when it finds the redundant staves in the old version.

```sh
scope=artifacts/repertoire/lyric-albums
verify=artifacts/repertoire/verify
out=$(mktemp -d)
python3 "$verify/prepare.py" "$scope" "$out"
python3 "$verify/voices.py" "$out" "$out/voices.json"
find "$out/release" -type f -print0 | xargs -0 node scripts/repertoire/check.mjs --strict-ornaments -- > "$out/strict.jsonl"
python3 scripts/audit-catalog-files.py "$out/xml-all.json" "$out/release" --dev-origin http://127.0.0.1:5215 --engrave --output "$out/xml.json"
touch "$out/ly.jsonl"
python3 "$verify/check.py" "$scope" imports "$out/strict.jsonl" "$out/xml.json" "$out/ly.jsonl"
python3 "$scope/edges.py" "$out/release" --output "$out/edges.json"
python3 "$scope/layouts.py" "$out/release/lyric-albums/macdowell-op51-6.mxl" \
  "$out/release/classics/grieg-op43-6.mxl" catalog/editions/piano-editorial/boulanger-dun-jardin-clair.musicxml \
  --baseline "$scope/layout-before.json" --output "$out/layout.json"
```

## Release and listening

The [release record](publication.json) covers 22 matched object digests before the catalogue update and 24 matching public file digests after it. All three replacements kept their numbers. At [25decaa](https://github.com/fjswhl/opuslin/actions/runs/49761110993) both production index files matched the local build after decompression.

The [search report](search.json) covers 82 Chinese and international names on both phone and desktop, 24 legacy work links and 24 favourites saved with earlier titles on each. A search for [幽默曲](mobile.png) leads to [No. 7](desktop.png). Mobile checks also covered the earlier 43 terms, five spellings of [The Maiden’s Prayer](maiden.png) and 45 queries from the six-piece release. Tests keep the static results, the public score API and navigation checks separate.

The [local](local.json) and [public](production.json) checks follow all three queues in order and seek through the endings. [Library filters](library.json) verify the complete file lists and one original download per album. See [Woodland Sketches](woodland.png) and [To a Water-lily](water-lily.png).

[Uninterrupted playback](through.json) covered 45 minutes and 5 seconds at normal speed. All 22,107 attacks matched the pitch counts from the performance MIDI for each piece. The [48 exports](exports.json) also include the score versions, with 22,148 attacks. Ornament lengths vary with the performance timing.

| Album | Tracks | Performance attacks | Score attacks |
| --- | ---: | ---: | ---: |
| [Lyric Pieces, Op.43](https://opuslin.uk/#albums/grieg-b5d356ccd7f1) | 6 | 5,081 | 5,081 |
| [8 Humoresques, Op.101](https://opuslin.uk/#albums/dvorak-ff3cc356592b) | 8 | 10,978 | 11,001 |
| [10 Woodland Sketches, Op.51](https://opuslin.uk/#albums/macdowell-f884ee0881ae) | 10 | 6,048 | 6,066 |

Run the [shared browser checks](../verify/README.md) with this release and the restored files. Use these additional queries and include all retained IDs when checking complete performances.

~~~sh
origin=https://opuslin.uk
lookup=artifacts/repertoire/classic-titles/verify.py
python3 "$lookup" --scope "$scope" "$origin" "$out/mobile"
python3 "$lookup" --scope "$scope" "$origin" "$out/desktop" --desktop
python3 "$lookup" "$origin" "$out/earlier" --maiden
python3 "$lookup" --scope artifacts/repertoire/classics "$origin" "$out/classics"
python3 "$verify/through.py" "$scope" "$origin" "$out/through" $(tail -n +2 "$scope/catalogue.tsv" | cut -f7)
python3 "$verify/check.py" "$scope" through "$out/through" "$out/through.json"
node "$verify/compare-exports.mjs" "$scope" "$out/release" "$out/through.json"
python3 "$verify/check.py" "$scope"
~~~
