# Chopin solo piano editions

This report records the state of the collection on 13 December 2026. A [later transcription and review](../chopin-visual/README.md) covered the remaining 13 pieces, including Op. 71 Nos. 2 and 3, one system at a time.

Four batches added 20 scores to the existing 177, including one piano version counted separately. Counting individual works or movements, coverage of the 178 piano solos in Opp. 1–72 rose from 166 to 176. Op. 71 Nos. 2 and 3 were still missing. Of the 20 gaps originally listed for works without opus numbers, nine were filled and 11 remained. The inventory distinguishes complete works, alternative titles, posthumous works and pieces for other forces.

## Digital editions

The [Chopin Institute archive of first editions](https://github.com/pl-wnifc/humdrum-chopin-first-editions/tree/95dfb105c1669c72d10b04088566154f12d3dc1c/kern) provides 12 digital scores under CC BY 4.0. The [manifest](../../../catalog/collections/chopin-solo.json) lists the original publisher, encoder, institutional credit, license and revision hash for each. The [finished scores](../../../catalog/editions/chopin-solo) retain repeats, grace notes, key and time signatures, and voices. The current MusicXML importer plays through repeats and da capo signs without jumping back. Playback may omit some textual tempo instructions and pedal markings.

- **Conversion.** converter21 4.0.2 and music21 10.5.2 converted the written notation. Tuplets that do not divide evenly into the default 10,080 divisions per quarter note leave tiny gaps in voices that prevent OSMD from laying out the score. The conversion multiplied the resolution by 11 for Opp. 4, 36 and 46, by 13 for Op. 44 and by 17 for B. 14. Op. 22 uses 85,645,560 divisions, the least common multiple of the required denominators. The conversion removed proofreading warnings from the source and set tempo units in plain text.
- **Corrections.** In Op. 4, bar 27, the fast 8va figure is an octave away from the preceding bar. The review checked the left-hand A-flat in Op. 7 No. 3, bar 32, against the Kistner, Schlesinger and Wessel editions. Corrections restored intermediate ties in Opp. 36, 44 and 22 and 12 tie starts from grace-note chords to principal notes in Op. 46, bars 216 and 218. In B. 14 the tempo follows the beat unit in each variation of the source. The manifest distinguishes printed tempi from editorial playback settings.
- **Piano version.** Schlesinger edition 022-1-Sm of Op. 22 sets the opening Andante, the Grande polonaise brillante and the reductions of all the tutti passages on two piano staves. See the [Henle preface](https://www.henle.de/media/05/39/32/1690886061/0631-1690886061-sync.pdf). This version has its own entry outside the 178 original works and movements.
- **Note comparison.** The [bar-by-bar review](notes.json) covered 41,547 pitched noteheads across 1,977 written bars. Using the time positions in the Humdrum source, it compared onset, duration, pitch, staff and tie direction in each bar, including chords, overlapping unisons and ornaments. The player merges tied notes, so its onset count differs from the number of written noteheads.

## Printed editions

| Work | Source and checks |
| --- | --- |
| Galop Marquis, WN 59 | IMSLP #54986, p. 1. Optical music recognition assigned voices incorrectly. The new transcription follows the five printed systems across 28 bars. Checks covered the repeats in bars 12 and 28 and the G-flat in the middle section. |
| Cantabile, B. 84 | IMSLP #6555, p. 47, and the signed manuscript of 1834, #339380. The print was the main source for 14 bars in four two-staff systems. Checks covered both triplets in bar 3, the accidentals in bar 6 and the closing bass line. |
| Mazurkas in G major and B-flat major, B. 16 | IMSLP #136263, Breitkopf & Härtel, vol. XIII, pp. 2–3. The order follows the edition, with G major, WN 8, followed by B-flat major, WN 7. The Audiveris draft misplaced notes on the wrong staff and omitted others. Both pieces were re-entered and compared system by system, checking the pickup, triplets, modulations, Trio, both endings and da capo. |
| Waltz in E major, B. 44 | IMSLP #138636, Breitkopf & Härtel, vol. XIII, No. 22, pp. 2–3. Recognition produced 119 bars. Transcribing each system yielded 125, including the pickup and written-out reprise. Double sharps were checked against #975554. Where a quarter note and a half note shared a pitch and onset in the left hand, the longer duration was retained. |
| Hexaméron, Variation VI, B. 113 | IMSLP #02553, ed. Mikuli, Kistner, pp. 970–971. The draft raised 50 warnings about overfull bars. The new transcription covers 18 printed bars and uses 24 divisions per quarter note to distinguish triplets, dotted notes and double-dotted notes. The cross-staff accompaniment follows the printed staves. Variations by other composers are excluded. |
| Contredanse in G-flat major, B. 17 | IMSLP #06595, pp. 44–46. The [National Edition](https://www.chopin-nationaledition.com/wp-content/uploads/2022/06/comment.-various-compositions_2022.pdf) lists this piece as WN 27. Its attribution was once disputed. The pickup and ending complement each other. Splitting bars 24 and 32 at key changes brings the 56 bars to 59 measure elements. Checks covered the seven flats in the Trio and the accompaniment in bar 29. Pedal markings were omitted. |
| Waltz in A-flat major, B. 21 | IMSLP #140313, Breitkopf & Härtel, 1902, plate 23183 II. The score occupies pp. 2–3, followed by a publisher’s catalogue on p. 4. The new transcription covers 76 measure elements. Checks covered the chromatic passage in bars 14–17, the written-out reprise, the key change in the Trio and both endings. |

These eight scores were newly typeset from public-domain notation. They omit fingering and add playback tempi. Pianora provides its transcription work under CC0 1.0. No files came from private score libraries.

## Verification and reproduction

The [browser engraving check](engraved.json) produced 138 pages. [Local Chrome checks](local.json) verified each file’s hash, playback start, seeking to a later passage, audio messages and playback end. They also covered touch interaction at a width of 390 pixels, work search, continuous playback of Sonata No. 1 and three harmony samples. Only selected passages were checked by ear.

```sh
work=$(mktemp -d)
git clone https://github.com/pl-wnifc/humdrum-chopin-first-editions "$work/upstream"
git -C "$work/upstream" checkout 95dfb105c1669c72d10b04088566154f12d3dc1c
uv run --python 3.12 --with converter21==4.0.2 --with music21==10.5.2 python artifacts/repertoire/chopin-solo/compare.py "$work/upstream/kern" > "$work/notes.json"
diff artifacts/repertoire/chopin-solo/notes.json "$work/notes.json"
python3 scripts/restore-collection.py catalog/collections/chopin-solo.json "$work/files"
npm run --silent scores:check -- "$work"/files/chopin-solo/*.mxl
# With the development server running
uv run --with playwright python scripts/audit-catalog-files.py catalog/collections/chopin-solo.json "$work/files" --dev-origin http://localhost:5173 --engrave --output "$work/engraved.json"
# After deployment
uv run --with playwright python scripts/verify-chopin-solo.py https://opuslin.uk "$work/browser"
```

The [gap list at the time](https://github.com/fjswhl/opuslin/blob/ac25ee858579f008dbdcff67feb16bce5a32683b/catalog/works/review/chopin-solo.tsv) records each piece’s key, work page, sources for comparison and next review steps. The two polonaises, Op. 71 Nos. 2 and 3, were processed separately from Breitkopf, vol. XIII, #136262, pp. 8–13 and 14–19 respectively. Both recognition passes misassigned cross-staff notes and produced overfull bars. After rendering each page at 1,880 pixels wide, the first three pages alone produced more than 100 warnings about overfull bars. The drafts were unsuitable for publication. The logs include repeated attempts by the recognition engine, so the warning count cannot establish a note error rate.

## Production checks

The [production browser report](production.json) covers all 20 new scores, with five work searches, 20 playback and seek checks, continuous playback of Sonata No. 1 and three harmony checks. Screenshots show the [sonata track order](chopin_op4_4-album.png), [score following at touch width](chopin_op72_4.png) and [Waltz in A-flat major](chopin_waltz_b21.png). The [first two batches](production-18.json) remain available for comparison.

At the final check, the [main domain](https://opuslin.uk/) and [Worker origin](https://origin.opuslin.uk/) served identical copies of both catalogue files. During deployment of `34c09b0`, Cloudflare uploaded the Worker and static files, then encountered an existing DNS record while updating the custom domain (100117). Local Chrome briefly reported a certificate name mismatch on the main domain. The checks passed first on the [HTTPS origin](production-origin.json) and then, after the main domain recovered, on the same 20 scores there. Both runs kept certificate verification enabled.

The [production snapshot](deployed-index.json) records checks of the work index, collections and files. The 20 scores in the four batches comprised 12 licensed digital scores from the Institute and eight new transcriptions, totalling 2,366 MusicXML measure elements and 45,751 parsed onsets. The live collection held 197 scores in 77 albums, with 195 online and two bundled in the app. Each file was retrieved from production in batches and checked against its SHA-256 digest and parser output. Previously verified files were checked again against the latest catalogue digests before reuse. Across all 197 scores, the file, pitch-sequence and playback-event digests were each unique. The review also checked the live track order of Sonatas Nos. 2 and 3, which were already in the collection.

The inventory covered 176 of 178 solo works or movements with opus numbers and 20 of 31 without, for a total of 196/209. The separate piano version of Op. 22 brought the score count to 197. This scope excludes some other instrumentations, arrangements, fragments and works of disputed attribution. No recognition drafts were published for the 13 pieces awaiting review.

The [page-by-page recognition report for Op. 71](op71.json) preserves the sources, file digests and examples of rhythmic issues on each page of both drafts. Recognition split No. 2 into three instrumental parts of 155, 155 and 134 bars. For No. 3 it reported 93 cases of indeterminate rhythm. In bar 3 it produced only five pitched noteheads, where the print shows two simultaneous voices and several chords. The player could read 2,255 and 2,783 onsets respectively. Both drafts failed comparison with the printed sources.
