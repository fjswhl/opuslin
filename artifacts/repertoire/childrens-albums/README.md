# Schumann and Tchaikovsky · Two complete children’s albums

The [inventory](catalogue.tsv) covers all 43 numbers in [Schumann’s Album for the Young](https://opuslin.uk/#albums/schumann-42bc68e59a3a) and all 24 in [Tchaikovsky’s Children’s Album](https://opuslin.uk/#albums/tchaikovsky-605f5804b2a8). Of 67 scores, 41 are new, four retain their library IDs with revisions, and 22 remain unchanged. See [the source and correction log](../../../catalog/editions/childrens-albums/README.md) for each new file.

## Reading and order

- For [Schumann](https://opuslin.uk/#works/2707), the first piece of Part II is No. 19. The two headings have no track numbers. The work page keeps a [searchable supplement](supplement.png) of 30 sketches, fragments and other entries outside the numbered cycle. The [mobile report](album-search.json) includes the [last piece in Chinese](search-0.png), the transition between parts, out-of-range numbers and regression searches.
- We read 20 pieces from the Breitkopf & Härtel print. The [reading log](reading.json) identifies each first draft, the measures changed in review and the published file. A fresh desktop engraving agreed on pitch, staff, onset within each bar and written duration for 11,533 heads in 886 measures. The 104 shared heads marked silent preserve the two printed stems. This comparison checks the re-engraving. The print remains the reference for the transcription.
- [No. 32](sheherazade.json) preserves all 784 pitch and onset pairs of the engraver’s separate MIDI. Eight releases differ in length. The [comparison of 19 earlier LilyPond editions](mutopia.json) matched every onset in the corresponding publisher files. Modern LilyPond shortens many staccato notes. In No. 26, two additional B-flat attacks at quarter beats 100.5 and 157.5 correspond to the moving upper voice against a sustained lower note.
- The [split record](split.json) covers the 1,076 written measures and 10,164 heads in the complete Tchaikovsky source before revision. Twenty of the 24 individual scores use this source. We kept the other four identifiers and checked both sets against the Jurgenson print. [No. 22](tchaikovsky_op39_22.png) restores bars 13–16, bringing the piece from 28 bars to 32.
- The [tied-repeat check](../keyboard-fifteen/tied-return.json) covers held pitches at jumps. [Schumann No. 39](schumann_op68_39.png) holds the inner D through two returns. See also Nos. 30 and 34.

## Browser checks

The [score checks](checks.jsonl) cover 44 compressed MusicXML and 23 LilyPond files, 105 displayed pages and 38,012 onsets before ornament realization. The [local](local.json) and [production](production.json) checks start every piece in order, detect actual audio, seek, check the current measure and confirm that both queues stop. The [catalogue checks](library.json) verify library numbers and downloads. [Publication](publication.json) records production hashes, the deployment revisions, the SQL checksum and four retained file redirects.

Chrome [exported both MIDI versions](exports.json) for each score. The score versions contain 38,168 attacks and the performances 38,140. The difference is confined to variable-speed ornaments in Schumann No. 33.

The [full playback report](through.json) covers all 67 performances on the live site at normal speed, a total of 1 h 44 min 22 s. Chrome observed 38,140 attacks, matching each performance export, and detected audio in 662 sampling windows. These measurements check continuity and timing. They cannot assess the musical balance of a performance.

Use the [shared verification procedure](../verify/README.md) at the index revision recorded in the publication file. Set `batch=artifacts/repertoire/childrens-albums` and run the extra mobile searches with `python "$batch/album-search.py" "$origin" "$work/search"`.
