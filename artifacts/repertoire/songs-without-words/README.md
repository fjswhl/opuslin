# Eight books of Songs Without Words

The [catalogue](catalogue.tsv) gives the score ID, edition, work page, position and file digest for every piece. The [source table](../../../catalog/editions/songs-without-words/README.md) links the two printed witnesses and identifies the editors and engravers. The [release manifest](../../../catalog/collections/songs-without-words.json) keeps the licence for each file. The 15 previous editions keep their IDs and source paths. No. 5 moves from a separate collection into Book I.

## Reading and engraving

- The [33 new transcriptions](visual.json) came from reading both staves. Their draft hashes and the first bar of each of 458 systems document the comparison with the printed score. Some staves on a page turn were already visible while checking the preceding song.
- The revisions comprise [ten MusicXML editions](revisions.json) and [five LilyPond editions](mutopia.json). Check the [first and last notes](boundaries.tsv), including pickups and releases, against the printed parts. No. 5 now uses a dotted half at 68 for the 6/4 Poco agitato.
- [Voice timing](voices.json) and [re-engraving](engraving.json) cover all 2,688 written bars of the 43 MusicXML files. In a separate 136-page MuseScore rendering the 54,733 pitched heads agree in pitch, position and duration. A further playback check exposed six ties lost in the secondary MusicXML export. The supplied files retain both second endings in Nos. 7 and 10 and the four ties between voices in No. 29. The re-export is only a comparison copy.
- [Bar sequences](routes.json) and [strict import checks](checks.jsonl) cover the full cycle. There are 2,991 written bars and 3,221 after following repeats. The score model has 62,157 note attacks plus 289 from ornaments. The length of a trill can change with the performance.
- At the wider setting the browser rendered 179 pages including the LilyPond editions. [Both widths of the MusicXML engravings](edges.json) have no barline overflow or misplaced small-note groups. [Page edges](layout/cycle.json) cover 167 wide and 542 narrow pages. The [additional page checks](layout/page-edges.md) include earlier releases. Edge measurements cannot detect every collision inside a staff.

## Held notes in a grace figure

A small note tied to a later chord can sound before other small notes. The two written onsets coincide even when the scheduled durations do not touch. The importer can now match the same staff and pitch at that written onset, then hold the key through its continuation. Ambiguous matches stay separate.

The [browser comparison](grace-ties.json) covers 92 candidate scores. The [347 affected notes](grace-ties.csv) in 41 scores all have explicit playback ties. Of those, 343 also carry a printed tie on the same note. Four ties cross voices in No. 29 with separate printed arcs. Six older scores have pre-existing warnings about ornament notation. Their ornament checks agree before and after this change. All 48 songs pass the strict ornament check.

## Pedal and grace timing

The [timing record](pedal-timing.md) documents the printed pedal signs in Nos. 25–27 and the last group of grace notes in No. 24. In No. 24 the three left-hand grace notes take about 37 ms each from the following trill. The downbeat of bar 121 stays in place.

## Search and saved music

The eight books form [one cycle](https://opuslin.uk/#albums/mendelssohn-songs-without-words). A [link to No. 34](https://opuslin.uk/#albums/mendelssohn-7c01841cd7c0?score=mendelssohn_op67_4) selects the Spinning Song by its stable score ID. The [earlier one-piece album](https://opuslin.uk/#albums/mendelssohn-470eee7307ff) opens Book I at No. 5. In Chrome at 390 and 1,280 pixels, [16 earlier links and 48 new ones](local-links.json) selected the expected piece. We opened No. 5 in the editor, played it, generated a performance and reopened the saved performance.

- The [local browser search](local-search.json) checks 208 queries, 48 direct links and 48 saved scores at each width. The [wider search matrix](search-matrix.json) covers 2,232 positive queries and 14 negative controls. [Run the matrix](search-qa.md) against a local development server.
- A [comparison of 2,674 queries](other-results.json) found no loss or change in relative order for other composers. Broad searches can move earlier matches to a later page. Three spellings of the cycle title now omit Mendelssohn’s separate *Am Abend*, Op. 88 No. 2. Its title and opus searches still work.
- Chrome verified [offline playback, generation and upgrades](offline-install.json) and [16 searches of saved scores](offline-favorites.json) in English and Chinese. The initial offline files use 1,009,604 bytes before network compression. The limit is 1,048,576 bytes.

## Reproduce

Use Python with Playwright, Chrome, lxml and mido, plus the project's locked Node dependencies. Run in the repository root.

```sh
batch=artifacts/repertoire/songs-without-words
verify=artifacts/repertoire/verify
work=$(mktemp -d)
python3 "$verify/prepare.py" "$batch" "$work"
python3 "$verify/voices.py" "$work" "$work/voices.json"
find "$work/release" -type f -print0 | xargs -0 node scripts/repertoire/check.mjs --strict-ornaments --
npm run typecheck
npm run build
PIANORA_BROWSER=chrome python3 scripts/verify-pwa.py --output "$work/pwa" --playback
PIANORA_BROWSER=chrome python3 scripts/verify-offline-favorites.py --output "$work/favorites"
python3 scripts/verify-song-links.py https://opuslin.uk "$work/legacy" --playback
```
