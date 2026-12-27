# Ravel · three complete scores

The [edition record](../../../catalog/editions/ravel-volumes/README.md) identifies each scan and the printed music checked. [Movement boundaries](movements.json) use written measures, expanded measures and ticks at 480 per quarter note. The initial rest counts as part of the movement. For example, Le Gibet starts at 370.059 seconds and its first chord sounds 2.5 seconds later.

| Work | Written measures | Measures played | Imported onsets | Pages, desktop / compact |
| --- | ---: | ---: | ---: | ---: |
| Gaspard de la nuit | 778 | 778 | 14,456 | 56 / 150 |
| Le tombeau de Couperin | 828 | 979 | 15,134 | 41 / 139 |
| Sonatine | 341 | 375 | 5,645 | 25 / 59 |

## Reading and reproduction

1. Follow the [group verification instructions](../verify/README.md) with this directory as the batch. The strict import includes 24 ornaments and allows 379 extra attacks at the written tempo. See [checks](checks.jsonl) and [voice durations](voices.json).
2. With the same development server and working directory, run the commands below. The layout check compares the active staves against the XML, walks every measure in follow mode and checks movement headings and playback anchors. The edge check measures noteheads against their own barline and checks grace notes beside clefs at both widths.
3. See [revisions](revisions.json) for changes to the three source documents. In Gaspard the left-hand run in measure 59 stays inside its bar, the opening slur clears the subtitle, and five diminuendi end in their own measure. Moving their stops after the starts in document order retains all five timestamps and removes a line that ran through the opening of Scarbo. Check the first system of Scarbo on desktop page 31.
4. MuseScore re-export preserved all 1,947 measure boundaries. At 480 ticks per quarter, [the comparison](reprint.json) matched 32,872 of 32,890 ordinary heads and 470 of 474 grace notes by pitch and onset. Re-export also introduced 49 ordinary heads and five grace notes. The original corrected XML remains authoritative, including its tied and nonprinting playback notes. The visual review focused on openings, endings, repeats, staff switches and the passages flagged by these checks.

```sh
python "$batch/layout.py" "$work" "$work/layout.json" --origin "$dev"
python artifacts/repertoire/lyric-albums/edges.py "$work/release" --origin "$dev" --output "$work/edges.json"
```

## Checks on other scores

- [Repeat traversal](repeats.json) compares 14 candidate scores in Chrome. A final barline followed by a reset to measure 0 or 1 bounds an implicit repeat. Six traversal orders changed, including two Ravel scores. In Sonatine the repeat at 99 returns to 88. In Le tombeau the repeats at 329 and 457 return to 322 and 450. These results isolate the traversal change on the earlier score bytes.
- [Silent doublings](unisons.json) lists the six earlier scores affected by recognizing the same key on different staves. Removing 15 redundant attacks preserves key releases and ornament plans. Four of the six appear in [the previous album review](../lyric-albums/README.md).
- [Trill spans](trills.tsv) records the 24 LilyPond sources with explicit spanners. Tracking intervening tied heads clears two warnings. Event hashes are unchanged.
- [Barline checks](control.tsv) cover 51 other scores at both sizes with the same file hashes before and after. The 35 remaining overflows fell to zero. Bar and head counts agree. This check does not detect every possible collision between markings.

## Movement links

[Local browser runs](local.json) cover the 33 queries at desktop and phone sizes, the existing album tracks, and favourites saved with the earlier titles. The complete file still opens on the stand. A movement play button seeks to that movement and continues through the rest of the score. On desktop the check uses Enter on a linked work page. On the phone it taps Play beside the movement in search results. Both runs set an earlier listening position first, then verify the file digest, opening pitches, follow bar and score time. The opening of Menuet combines a lower G with two grace notes leading into B and D. The performance may spread those five attacks across the hands.

```sh
python "$batch/search.py" "$origin" desktop "$work/desktop"
python "$batch/search.py" "$origin" phone "$work/phone"
python "$batch/starts.py" "$origin" "$work/keys"
python "$batch/starts.py" "$origin" "$work/touch" --phone
```

## Deployment and export availability

[Deployment and storage verification](publication.json) covers the three original catalogue numbers. [Production browser checks](production.json) use the same 33 queries and twelve starting points as the local run. The [six full performances on earlier editions](controls/through.json) produced 7,611 attacks matching their exports.

The first attempt to export after playing a complete score could fail if the site published a new version while it was playing. The stand now requests the export module when the score opens. The [reproduction](retire.py) retires the old module after the start of the Sonatine and then checks the download. The [comparison](export-update.json) retains the failing baseline. The long playback runs are checked separately.

## Complete performances

Chrome played the three complete files from [the deployed player](https://github.com/fjswhl/opuslin/actions/runs/49813772996) without seeking. Over 51 minutes and 56 seconds it sent 35,545 key attacks to the audio engine. The [captured pitch counts](through.json) matched each performance MIDI, including both long scores that were open during the following deployment. The [independent downloads](exports.json) matched both versions on the local build.

| Work | Played | Written tempo | Follow view |
| --- | ---: | ---: | --- |
| [Gaspard de la nuit](https://opuslin.uk/#works/2576) | 14,522 | 14,544 | The final attack is in bar 777. Both sounding notes in bar 778 continue the preceding chord. |
| [Le tombeau de Couperin](https://opuslin.uk/#works/4975) | 15,378 | 15,425 | Ten backward jumps, including 329 to 322 and 457 to 450. |
| [Sonatine](https://opuslin.uk/#works/4841) | 5,645 | 5,645 | Two jumps, 28 to 4 and 99 to 88. |

The three [ties from grace notes](../songs-without-words/grace-ties.csv) in *Ondine* hold the original keys in written bars 17, 52 and 53. The revised count is 4,969 for that movement. The twelve movement offsets stay the same. Variable trill lengths account for the 69 extra attacks at the written tempo. The [layout record](layout.json) covers 122 wide and 348 compact pages.

Use the same restored directory as above. Run the two export checks separately so that one download cannot stand in for both runs.

```sh
verify=artifacts/repertoire/verify
origin=https://opuslin.uk
python3 "$verify/through.py" "$batch" "$origin" "$work/full"
python3 "$verify/check.py" "$batch" through "$work/full" "$work/through.json"
node "$verify/compare-exports.mjs" "$batch" "$work/release" "$work/through.json"
python3 "$verify/through.py" --exports-only "$batch" "$origin" "$work/downloads"
python3 "$verify/check.py" "$batch" exports "$work/downloads" "$work/exports.json"
node "$verify/compare-exports.mjs" "$batch" "$work/release" "$work/exports.json"
```
