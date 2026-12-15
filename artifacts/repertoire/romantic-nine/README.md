# Nine Romantic piano albums · 2026-12-15

[Edition inventory and hashes](catalogue.tsv) · [Import and engraving checks](checks.jsonl) · [Printed notes and repeats](readings.json) · [Local Chrome report](local.json)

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
uv run --no-project --with playwright --with mido python "$a/through.py" "$origin" "$q/through"
```
