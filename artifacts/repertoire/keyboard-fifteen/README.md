# Fifteen solo keyboard works

The [inventory](catalogue.tsv) pairs every position with its edition, album, track number and file checksum. Eighteen new scores fill seventeen gaps and add a second reading of one movement. Five editions were revised and 39 keep their original bytes. The [edition notes](../../../catalog/editions/keyboard-fifteen/README.md) list the sources, rights and editorial decisions.

| Work | Positions | New | Revised |
| --- | ---: | ---: | ---: |
| [Mozart · Allegro in D, K. 626b/16](https://opuslin.uk/#works/1081363) | 1 | 0 | 0 |
| [Schubert · Allegretto in C minor, D. 915](https://opuslin.uk/#albums/schubert-8acec6cad085) | 1 | 1 | 0 |
| [Clara Schumann · Einfache Präludien für Schüler](https://opuslin.uk/#albums/clara-schumann-74285224978a) | 2 | 2 | 0 |
| [Scriabin · Two Pieces for the Left Hand, Op. 9](https://opuslin.uk/#albums/scriabin-ee4be926c899) | 2 | 1 | 0 |
| [Bach · English Suite No. 2, BWV 807](https://opuslin.uk/#albums/bach-d046ce7bd4b7) | 7 | 4 | 3 |
| [Bach · Partita No. 3, BWV 827](https://opuslin.uk/#albums/bach-bdda37f7882a) | 7 | 0 | 0 |
| [Satie · Trois valses distinguées du précieux dégoûté](https://opuslin.uk/#albums/satie-9c881217bcf0) | 3 | 0 | 0 |
| [Bach · Chromatic Fantasia and Fugue, BWV 903](https://opuslin.uk/#albums/bach-7f1bef08b51d) | 2 | 0 | 1 |
| [Beethoven · Two Rondos, Op. 51](https://opuslin.uk/#albums/beethoven-22e4e59b91d4) | 2 | 0 | 0 |
| [Scriabin · Three Pieces, Op. 2](https://opuslin.uk/#albums/scriabin-a5925a681648) | 3 | 0 | 0 |
| [Scriabin · Six Preludes, Op. 13](https://opuslin.uk/#albums/scriabin-982affabbd3d) | 6 | 0 | 0 |
| [Scriabin · Five Preludes, Op. 15](https://opuslin.uk/#albums/scriabin-248b47e86a63) | 5 | 0 | 0 |
| [Scriabin · Five Preludes, Op. 16](https://opuslin.uk/#albums/scriabin-d644acc732e8) | 5 | 0 | 0 |
| [Brahms · Fantasies, Op. 116](https://opuslin.uk/#albums/brahms-91891345090e) | 7 | 5 | 0 |
| [Grieg · Lyric Pieces, Book I, Op. 12](https://opuslin.uk/#albums/grieg-f4fbdd117919) | 8 | 5 | 1 |

The Mozart track keeps its number and its place in the existing collection. Its work page now points to the individual piece. The [28 search cases](search.json) include [K. 626b/16](case-15.png), near matches and ordinary movement numbers. [Bach’s ornamented Sarabande](chosen-bach_bwv807_4a.png) can be opened separately. The queue plays the plain version by default.

## Reading the prints

The [transcription record](reading.json) covers the fifteen new readings from public-domain pages. It records a checksum for each first draft, the first measure of each source system, and the measures where notes changed. The numbering here starts at one and includes pickups. Re-engraving in MuseScore and comparing pitch, onset within each measure, duration and staff reproduced all 11,918 written noteheads across 951 measures. Re-engraving checks the encoding. A mistaken reading of the source can survive that check.

Comparison material for Bach and Grieg was consulted after drafting. The record points to the exact files and checksums. No comparison tables are distributed here. Credits go to DCMLab for [Bach’s suites](https://github.com/DCMLab/bach_en_fr_suites) and [Grieg’s Lyric Pieces](https://github.com/DCMLab/grieg_lyric_pieces), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). See Hentschel, Rammos, Neuwirth and Rohrmeier (2025), [A corpus and a modular infrastructure for the empirical study of (an)notated music](https://doi.org/10.1038/s41597-025-04976-z).

## Playback and publication

- [Compilation and engraving](checks.jsonl) cover 33 MusicXML scores and 29 LilyPond scores, 163 rendered pages and 61,249 attacks before added ornaments. Every score has its own file hash and note-event hash.
- The [local](local.json) and [production](production.json) checks exercise searches, scores, downloads, sound, follow-along, seeking, transitions and the end of the queue. The album checks seek near the end of each track. The [catalogue filters](library.json) record the public numbers. [Publication](publication.json) identifies the releases, the verified catalogue update and the earlier downloads that still resolve.
- The [two MIDI exports](exports.json) record pitch counts from Chrome. The comparison script recompiles the scores and restricts variable trill counts to pitches used in the relevant ornament.
- In the [repeat and unison checks](voltas.json), two short examples have eight and nine attacks. [Brahms No. 5](brahms_op116_5-13.png) has 44 written measures and 79 visits. Both sets of endings must work. [Brahms No. 6](brahms_op116_6-33.png) and [Grieg No. 6](grieg_op12_6.png) keep the two written rhythms when two voices strike the same key. The script compares every pitch and onset with the score export and checks the highlighted bars.

Follow the [shared verification instructions](../verify/README.md) at the recorded revision. The additional Chrome checks use the MusicXML inside the three published files.

```sh
python "$batch/catalogue-search.py" "$origin" "$work/search"
for id in brahms_op116_5 brahms_op116_6 grieg_op12_6
do
  unzip -p "catalog/editions/keyboard-fifteen/$id.mxl" score.musicxml > "$work/$id.musicxml"
done
python "$batch/voltas.py" "$origin" "$work/voltas" "$work/brahms_op116_5.musicxml" "$work/brahms_op116_6.musicxml" "$work/grieg_op12_6.musicxml"
```
