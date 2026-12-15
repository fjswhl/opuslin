# Nine Romantic piano albums · 2026-12-15

[Edition inventory and hashes](catalogue.tsv) · [Import and engraving checks](checks.jsonl) · [Printed notes and repeats](readings.json) · [Local Chrome report](local.json)

[Live Chrome report](production.json) · [Release details](publication.json) · [Music stand](stand.json) · [Full performances](through/)

The nine albums had 36 playable scores. Thirteen additions complete the first six sets. All 36 existing files retain their IDs and SHA-256 hashes. Each of the 49 positions links to a distinct score.

| Piano solo album | Positions | New scores | Work on the existing editions |
| --- | ---: | --- | --- |
| [Mendelssohn · Songs without Words, Op. 62](https://opuslin.uk/#albums/mendelssohn-0790c35817f9) | 6 | No. 5 | Kept the five other songs in the book |
| [Brahms · Rhapsodies, Op. 79](https://opuslin.uk/#albums/brahms-e426c3ff08d8) | 2 | No. 2 | Placed the B minor Rhapsody first |
| [Schubert · Piano Sonata in A major, D. 664](https://opuslin.uk/#albums/schubert-db3347b07ab6) | 3 | II and III | Preserved the original first movement and its separate terms |
| [Rachmaninoff · Morceaux de fantaisie, Op. 3](https://opuslin.uk/#albums/rachmaninoff-78c5b7554a53) | 5 | Nos. 3–5 | Kept the Élégie first and the C♯ minor Prelude second |
| [Schumann · Three Romances, Op. 28](https://opuslin.uk/#albums/schumann-a2883fc92c6a) | 3 | Nos. 1 and 3 | Identified Mutopia 314 as No. 2 in F♯ major |
| [Liszt · Grandes études de Paganini, S. 141](https://opuslin.uk/#albums/liszt-e28bd664f437) | 6 | Nos. 1, 2, 4 and 5 | Kept La campanella third and the A minor Étude sixth |
| [Tchaikovsky · The Seasons, Op. 37a](https://opuslin.uk/#albums/tchaikovsky-683117cbbd21) | 12 | — | Moved March from the end to third place |
| [Schubert · Moments musicaux, D. 780](https://opuslin.uk/#albums/schubert-3dc66df22ec4) | 6 | — | Verified all six positions |
| [Brahms · Six Pieces, Op. 118](https://opuslin.uk/#albums/brahms-ee0003d21d61) | 6 | — | Verified all six positions |

## Edition choices

- [Eleven Opuslin engravings](../../../catalog/editions/romantic-nine/README.md) reproduce the original solo piano parts from public-domain prints. CC0 applies to the new engravings. The edition notes give page numbers for the principal and comparison prints. Rachmaninoff’s Mélodie and Sérénade follow the early versions. Schumann’s third Romance includes both intermezzi. The Liszt studies follow the principal S. 141 text. Free flourishes, tremolos, glissandos and trills include editorial decisions about timing.
- [Two ASAP movements](../../../catalog/editions/romantic-nine-nc/README.md) carry CC BY-NC-SA 4.0 separately, for noncommercial use. The source comparison accounted for all 4,882 written note heads with exact pitch spelling, position and duration. The repeated exposition of the Allegro ends halfway through measure 85. Its return includes the upbeat.
- *The Seasons*, D. 780 and Op. 118 use the previous 24 files. The [24-prelude sequence](https://opuslin.uk/#albums/rachmaninoff-preludes) keeps its exact previous membership and order. Of the five Op. 3 positions only No. 2 belongs to it. The coverage ledger gains 48 positions, as that prelude was already counted. The two revised covers use the opening notes of Op. 28 No. 1 and S. 141 No. 1.

## What the checks cover

The 40 MusicXML and nine LilyPond files produced 266 pages in Chrome and 104,780 principal attacks in the score reader. No two files share a pitch or event fingerprint. The 13 new scores contain 31,839 pitched note heads in 1,677 MusicXML measure elements, including pickups and split measures. Walking the application’s repeat order gives 1,880 visits and 34,326 attacks before ornament realization. These checks detect structural differences. The pitches transcribed from print still depend on the editorial readings.

Chrome tests both search indexes, all nine work pages, the seven composer pages, the previous prelude queue, the English mobile credits and keyboard navigation through February, March and April. The playback run starts each album, samples sound, seeks to 78% of every track, checks the highlighted bar and jumps to the last second to verify automatic transitions and stopping. The local run used a production build served with a temporary Worker, D1 and R2 containing the 49 scores.

## Live verification

The [edition release](https://github.com/fjswhl/opuslin/actions/runs/49528457763) passed on the second attempt at [b793787](https://github.com/fjswhl/opuslin/commit/b793787d0eefabe654d37445fb1f9ed65757d561). The first attempt timed out in the account controls check while waiting for “Submit request”. The [noncommercial upload](https://github.com/fjswhl/opuslin/actions/runs/49528534747) and [CC0 upload](https://github.com/fjswhl/opuslin/actions/runs/49528543742) added 346,731 bytes to R2. All 13 objects matched the local hashes before publication. D1 recorded 104 row writes and the catalogue grew from 2,903 to 2,916 entries, including 11 outside the classical catalogue.

The [catalogue deployment](https://github.com/fjswhl/opuslin/actions/runs/49530193561) at [0f4aa15](https://github.com/fjswhl/opuslin/commit/0f4aa1576124009655930625152f14fac4550a77) passed on its first attempt. The two live indexes and score notices matched the build. The index hashes in the release record refer to the uncompressed JSON. The public API returned the expected members of all nine sets. All 49 public scores matched the inventory. Chrome also opened a sample from each set through the composer and collection filters.

On an 834 × 1,112 touch viewport, Chrome opened each new score from the album, moved to the last page and returned to the original first page. The visible systems fitted on both pages. The final measure on the stand matched the final highlighted measure in the player.

All 13 new scores played to the end at normal speed without seeking, totalling 50 minutes 40 seconds. The browser recorded 34,373 note starts sent to the audio engine. For every track the counts at each pitch matched the MIDI export of the same performance. A separate meter sampled the audio throughout playback. The player highlighted every numbered bar in each score.

Listening by ear covered 16 short excerpts across the 13 new scores. These included Schubert’s repeat, the return from Schumann’s first intermezzo (bars 218–227), the low-register passage in Brahms (bars 105–109) and the closing flourish of Rachmaninoff’s Mélodie. The written notes and the performance can differ in ornament timing. In [Liszt’s fifth study](through/liszt_s141_5.json) each of the four trills uses eight attacks in score mode and three in the performance. This accounts for the difference between 2,076 and 2,056 attacks. Both versions retain the 2,048 principal attacks.

[Op. 3 in order](screens/op3-work.png) · [Schubert credits on mobile](screens/d664-licences.png) · [Andante](screens/d664-andante.png) · [March in third place](screens/seasons.png) · [Gondola Song](screens/op62-5.png) · [Last page of Schumann’s third Romance](screens/op28-3-end.png)

## Reproduce the checks

Use Node.js 24, Python 3.10 or later, curl, uv and Chrome. Follow the [project setup](../../../README.md) and start `node_modules/.bin/vite --host 127.0.0.1 --port 5198` from the project root. In a second shell run these commands from the same root. The restoration step verifies the original files against the inventory. The reading comparison downloads just the two source MusicXML files at the pinned ASAP revision. A clean restoration reproduced all 49 file hashes, the complete engraving report and the reading comparison byte for byte.

```sh
a=artifacts/repertoire/romantic-nine
q=$(mktemp -d)
python3 "$a/check.py"
python3 "$a/prepare.py" "$q"
python3 "$a/readings.py" "$q/asap" "$q/readings.json"
cmp "$a/readings.json" "$q/readings.json"
find "$q/release" -type f -print0 | xargs -0 node scripts/repertoire/check.mjs --strict-ornaments -- > "$q/strict.jsonl"
uv run --no-project --with playwright python scripts/audit-catalog-files.py "$q/xml-all.json" "$q/release" --dev-origin http://127.0.0.1:5198 --engrave --output "$q/xml.json"
uv run --no-project --with playwright python scripts/audit-lilypond.py "$q/release" "$q/ly-all.json" --dev-origin http://127.0.0.1:5198 --workers 1 --output "$q/ly.jsonl"
python3 "$a/check.py" imports "$q" "$q/checks.jsonl"
cmp "$a/checks.jsonl" "$q/checks.jsonl"
```

Use a deployment of this catalogue revision or a local build with matching data. The browser compares the delivered indexes with the repository copy. The optional last command plays each new score to completion without seeking. Append one or more score IDs to select particular tracks. It reads the exported performance for comparison in a temporary directory.

```sh
origin=https://opuslin.uk
uv run --no-project --with playwright python "$a/browse.py" "$origin" "$q/views"
uv run --no-project --with playwright python "$a/verify.py" "$origin" "$q/player"
python3 "$a/check.py" playback "$q/player" "$q/views" "$q/report.json"
uv run --no-project --with playwright python "$a/stand.py" "$origin" "$q/stand"
uv run --no-project --with playwright --with mido python "$a/through.py" "$origin" "$q/through"
```
