# Finding twenty piano pieces by familiar names

The [inventory](catalogue.tsv) records each search, the old title, the score and album IDs, the work page and the content hash. On the initial checks fifteen queries missed the intended work, album and score. The other five worked in only some views. All twenty editions were already published. Their IDs and score files stay unchanged.

The edition names now include Chinese nicknames and the original catalogue numbers. A matching nickname selects a movement only if it identifies one position. For example, 肖邦 蝴蝶 opens Op. 25 No. 9 and 格里格 蝴蝶 opens Op. 43 No. 1. MacDowell’s two existing Woodland Sketches occupy Nos. 1 and 8. Ravel’s M. 19 and M. 30 and Grieg’s Op. 65 No. 6 have explicit work assignments.

## Playback

Ravel’s [Jeux d’eau](https://opuslin.uk/#stand/score/pdmx_6323707) has two paired tremolos. In bar 26 the chords contain two notes each. Bar 48 alternates three against four across the staves. The player follows the written half-durations of the two sides and strikes all the notes of each chord together. In bar 26 a hidden voice repeats eight written pitches at identical times and durations. These duplicates now share the visible attacks. Each gesture has 32 strokes. The two MIDI downloads contain 4,470 attacks each, including 161 added by the tremolos.

[Before and after](tremolos.tsv) covers all 255 files containing tremolos among 1,998 public MusicXML scores in this snapshot. The comparison uses the score checker at 67704ab and the same files after this change. Of the 125 changed reports, 79 cleared the ornament checks and 46 retained warnings. No report gained a new warning. Only M. 30 changed the underlying event fingerprint. A clean report cannot establish the accuracy of a transcription by itself.

## Reproduce

Use Python with Playwright, Chrome and mido. Run the following from the repository root. The browser checks save JSON and screenshots to the chosen output directory. On the current site they check the combined results, the selected track, the catalogue API, the work list, bookmarks saved under the old titles and a reader page. Add `--maiden` to include five spellings of *The Maiden’s Prayer*. Use `--legacy` only to repeat the three-list search on the archived build.

```sh
scope=artifacts/repertoire/classic-titles
site=https://opuslin.uk
out=$(mktemp -d)
python3 "$scope/verify.py" "$site" "$out/phone"
python3 "$scope/verify.py" "$site" "$out/desktop" --desktop
python3 "$scope/tremolo.py" "$site" "$out/ravel"
python3 artifacts/repertoire/verify/through.py --exports-only "$scope" "$site" "$out/midi"
```

The [strict import checks](checks.jsonl) cover the twenty title targets. The [browser engraving report](engraving.tsv) includes four more scores from the same sets. Across 24 files Chrome rendered 156 pages and matched the importer’s 62,115 written attacks. Both MIDI exports were compared with the source for each title. Five expressive performances vary the number of trill or prallmordent notes.

## Production check

[Deployment e230b65](https://github.com/fjswhl/opuslin/actions/runs/49719787479) served byte-identical album data and decompressed work data. Chrome passed 43 searches, 20 work links and 20 old bookmarks in both [mobile](live/mobile.json) and [desktop](live/desktop.json) layouts. See the [Chinese query](live/tristesse.png) and the [work page](live/jeux-deau.png).

[All forty MIDI downloads](live/midi.json) matched the sources within the ornament checks above. The [two chord sequences](live/tremolos.json) begin at quarter offsets 91.375 and 183.375. The [uninterrupted performance](live/through.json) visited all 88 measures over 295.2 seconds. All 4,470 attacks reached the audio engine.
