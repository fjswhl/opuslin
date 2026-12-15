# Chopin solo scores, system by system

This batch added the last 13 scores to the 197 already available. The [gap list](../../../catalog/works/review/chopin-solo.tsv) is now empty. The transcriptions follow the original page images, including notes, dots, repeats, ornaments, clef changes across system breaks and inner voices. Durations were counted independently for each voice to produce new two-staff MusicXML scores. No optical recognition drafts were published. Pianora re-entered the notes of these public-domain works and makes its transcriptions available under CC0 1.0. The [manifest](../../../catalog/collections/chopin-solo.json) records editions, links, changes and digests for the originals and finished scores.

The [report for each piece](proof.json) includes source pages, bar correspondences, draft and final digests, noteheads per bar, engraved page counts and playback parser summaries. Notehead counts include chords and grace notes. Merging ties can reduce the number of sounding onsets. The transcriptions focus on pitches, rhythms, voices and form. Fingering is omitted. Playback interprets dynamics, pedal markings, ornaments and slurs as entered, with editorial tempo settings. The player follows repeat signs and alternate endings. It does not follow D.C. and D.S. instructions written only as text. Transcription errors remain possible. The browser checks cover playback behavior without a listening review of every note.

## First batch

The [local playback report for seven pieces](local-27.json) covers searches for individual pieces, albums, audio messages during playback, seeking to later passages, score following and stopping at the end. B. 85 also ran in a 390-pixel-wide touch viewport. Cross-checks used #925237 for B. 151, #925221 for B. 73, manuscript #546254 for B. 133 and manuscript #11523 for B. 86. Earlier recognition attempts and these sources were available before the first draft.

- B. 151 retains the one-beat pickup and assigns the long notes under the melody to a separate voice. In B. 133, the second pickup starts a new section and the left hand takes over the melody.
- B. 73 preserves the different rhythms on the two passes and both sets of endings. In B. 85, the left hand has three voices in bars 21, 23 and 25, with a variation in bar 44.
- B. 86 follows all 41 printed bars. Checks covered the inner voices, naturals and double flats in bars 11, 12 and 32. The review also covered the treble-clef Trio in B. 3. In B. 5, bars 3 and 29 use the sounding pitches indicated by the octave signs and retain the clef changes where the hands cross.

## Production results

On 14 December 2026, Pianora had a score for each of the 178 entries across 63 groups of works with opus numbers and the 31 entries without opus numbers in its Chopin solo piano inventory. Each independent work, piece within a set and sonata movement counts as one entry. The review checked album membership and track order for each opus. The piano version of Op. 22 includes reductions of the orchestral tuttis and counts as one additional score. The totals exclude other instrumentations, alternative versions, fragments and works awaiting attribution.

The [track list](catalogue.tsv) covers all 210 scores in 88 albums, with the track order and digests of each file, pitch sequence and performance event sequence. The collection contains 120 compressed MusicXML scores and 90 LilyPond scores. The public catalogue API serves 208 scores, and the app bundles two nocturnes from Op. 9. The [live work and album indexes](deployed-index.json) matched the repository byte for byte. Every score was retrieved from the main site, verified and parsed. Each of the three sets of digests was unique. This check identifies exact duplicates in files or playback output. It cannot identify every arrangement, variant or alias.

Following the [previous 20 additions](../chopin-solo/README.md), these 13 transcriptions contributed 881 MusicXML measure elements, including separate pickups and split bars. The browser engraved 45 pages. At transcription time, merging ties in written order gave 15,483 onsets and 121 ornament markings. For each batch, Chrome checked file digests, search, playback start, jumps to later passages and the final playback state on the main site. A [combined run](production.json) after the player update checked all 13 scores again, including continuous playback of Op. 71 and seeking to verify the end state.

| Production report | Works | Focus |
| --- | --- | --- |
| [First seven pieces](production-27.json) | B. 151, B. 73, B. 133, B. 86, B. 3, B. 5, B. 85 | Pickups, ornaments, inner voices and score following on a touchscreen |
| [Second and third batches together](production-30.json) | B. 134, B. 37, B. 13 | Modulation in the mazurka, transitions between variations and both endings of the polonaise |
| [Last three pieces](production-33.json) | B. 36, Op. 71 Nos. 2 and 3 | [Three pieces in sequence](op71-sequence.png), [mobile score following](chopin_op71_3.png), [harmony in sync](harmony.png) |

[Local checks for the second batch](local-29.json) covered the key of B. 134 and the order of variations in B. 37. In the [third batch](local-30.json), B. 13 retained its pickup, both endings and the Trio. The [final batch](local-33.json) included the following checks.

- B. 36 follows printed pages 121–129 of #56112, retaining the opening with two bass clefs, the pickup to the Trio and two key changes. Passages marked an octave higher use their sounding pitches.
- Op. 71 Nos. 2 and 3 follow printed pages 94–99 and 100–104 of #55809 respectively. The [failed recognition of the Breitkopf edition](../chopin-solo/op71.json) was already known, and the review also consulted another edition. Each MusicXML file specifies one piano with two staves. Checks for No. 2 covered the rapid cross-staff figure in bars 63–68 and the return of the chords in bar 97. Checks for No. 3 covered the clef change in bar 4, the Fine in bar 72, the following pickup and the two endings in bars 80 and 81.
- Offline renders with the project’s piano sound provided listening samples from the opening, a later passage and the end of B. 36, as well as the fast runs and endings of Op. 71 Nos. 2 and 3. No note-by-note comparison with a performance of the same edition was available. Fast chords, naturals and double flats, cross-staff distribution, ornaments and pedalling may still differ in transcription or interpretation.

## Repeats and endings

After the [player update](https://github.com/fjswhl/opuslin/commit/6ab9c5e7e01cb292309a340023ea486cbc38404e), the same production files were parsed again. Following alternate endings and repeat signs across the 13 transcriptions yielded 1,139 measure visits, 19,822 onsets and 160 ornament markings. The onset count excludes additional notes generated by playing out ornaments. `proof.json` and the batch reports retain the original counts in written order. `catalogue.tsv` lists the updated import results.

The [jump sequence for each piece](repeat-order.json) numbers measure elements in MusicXML order from 1, including the pickup. Each pair gives the measure before the jump and the measure after it. Playback visited every written measure at least once. In Op. 71 No. 2, the first ending jumps from 25 back to 2, the second pass goes from 24 to 26, and the later repeat returns from 69 to 54. No. 3 returns from 26 to the beginning, later jumps from 81 to 74 and goes from 80 to 82 on the second pass. References to printed pages and bars retain the edition’s numbering.

Seven pieces also have written directions to return to an earlier passage. In the same MusicXML numbering, the D.S. in B. 73 directs the player back to the sign at measure 5 and through measure 12. The D.C. instructions in B. 3, B. 5, B. 13, B. 36 and Op. 71 Nos. 2 and 3 return to the beginning, with Fine at measures 20, 38, 34, 58, 53 and 72 respectively. The 1,139 automatic measure visits exclude these text instructions.

## Rechecking existing editions

During a batch check of the 210 production files, the Waltz, Op. 18, triggered a type error once while compiling with LilyPond. Compiling the same file alone in a new process succeeded, yielding 4,441 onsets and the same file and performance event digests as before. After the player update, all LilyPond scores compiled successfully in groups of 15. The cause of the original error remains unknown.

The [ornament warnings on seven existing scores](prior-ornaments.json) matched the previous review. Op. 1 and Op. 32 No. 2 contain delayed turns or delayed inverted turns. B. 1, Op. 26 No. 2 and Op. 61 contain tremolo markings. Op. 56 No. 3, Op. 64 No. 1 and Op. 32 No. 2 have unmatched ornaments. Strict checks still flag these cases. All 33 new scores passed strict ornament checks. [Production spot checks](prior-playback.json) of the seven scores and Op. 18 verified files, playback start, seeking and stopping. Listening checks did not cover every note.

## Reproduce the checks

Start the development server, then run these commands from the repository root. The last argument is the zero-based starting index in the manifest. Use `20` to skip the editions added before this transcription pass.

```sh
work=$(mktemp -d)
python3 scripts/restore-collection.py catalog/collections/chopin-solo.json "$work/files"
npm run --silent scores:check -- --strict-ornaments "$work"/files/chopin-solo/*.mxl
uv run --with playwright python scripts/audit-catalog-files.py catalog/collections/chopin-solo.json "$work/files" --dev-origin http://127.0.0.1:5173 --engrave --output "$work/engraved.json"
uv run --with playwright python artifacts/repertoire/chopin-visual/verify.py https://opuslin.uk "$work/browser" 20
```
