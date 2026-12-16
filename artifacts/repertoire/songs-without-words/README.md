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
```
