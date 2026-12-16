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
