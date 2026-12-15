# Twenty keyboard albums

The [track inventory](catalogue.tsv) lists 200 distinct positions, each with one score ID and SHA-256 digest. The [edition notes](../../../catalog/editions/twenty-albums/README.md) identify the sources, licenses and changes for 14 additions and 18 revisions. All 168 other files keep their original checksums.

| Composer | Album | Positions | New | Revised |
| --- | --- | ---: | ---: | ---: |
| Beethoven | [7 Bagatelles, Op. 33](https://opuslin.uk/#albums/beethoven-e177c5d39ed7) | 7 | 0 | 7 |
| Beethoven | [11 Bagatelles, Op. 119](https://opuslin.uk/#albums/beethoven-c582790515a6) | 11 | 1 | 6 |
| Beethoven | [6 Bagatelles, Op. 126](https://opuslin.uk/#albums/beethoven-e72dbdfd30ee) | 6 | 2 | 4 |
| Mussorgsky | [Pictures at an Exhibition](https://opuslin.uk/#albums/mussorgsky-bec9d62b161e) | 16 | 3 | 0 |
| Clementi | [6 Piano Sonatinas, Op. 36](https://opuslin.uk/#albums/clementi-612e2685725a) | 17 | 5 | 0 |
| Bach | [Six Little Preludes, BWV 933–938](https://opuslin.uk/#albums/bach-001ebc77cb9d) | 6 | 3 | 0 |
| Bach | [Two-part Inventions · BWV 772–786](https://opuslin.uk/#albums/bach-inventions) | 15 | 0 | 0 |
| Bach | [Sinfonias · BWV 787–801](https://opuslin.uk/#albums/bach-sinfonias) | 15 | 0 | 0 |
| Bach | [Goldberg Variations · BWV 988](https://opuslin.uk/#albums/bach-goldberg) | 31 | 0 | 1 |
| Scriabin | [24 Preludes, Op. 11](https://opuslin.uk/#albums/scriabin-826d36bbf385) | 24 | 0 | 0 |
| Scriabin | [12 Etudes, Op. 8](https://opuslin.uk/#albums/scriabin-8a8e98cadca8) | 12 | 0 | 0 |
| Scriabin | [8 Etudes, Op. 42](https://opuslin.uk/#albums/scriabin-2a494237416f) | 8 | 0 | 0 |
| Liszt | [Consolations, S. 172 (final version)](https://opuslin.uk/#albums/liszt-706376fe7fcc) | 6 | 0 | 0 |
| Liszt | [Liebesträume, S. 541](https://opuslin.uk/#albums/liszt-c5e1c129a0d0) | 3 | 0 | 0 |
| Liszt | [2 Konzertetüden, S. 145](https://opuslin.uk/#albums/liszt-2c4c5b0f88f2) | 2 | 0 | 0 |
| Schumann | [Etudes after Paganini Caprices, Op. 3](https://opuslin.uk/#albums/schumann-aa0b5b22fbb4) | 6 | 0 | 0 |
| Schumann | [6 Concert Etudes after Paganini Caprices, Op. 10](https://opuslin.uk/#albums/schumann-e1dfffe7c7b4) | 6 | 0 | 0 |
| Rachmaninoff | [Piano Sonata No. 2, Op. 36 (1931 version)](https://opuslin.uk/#albums/rachmaninoff-659da9bc3d7a) | 3 | 0 | 0 |
| Satie | [3 Gymnopédies](https://opuslin.uk/#albums/satie-87e7d12023ed) | 3 | 0 | 0 |
| Satie | [Gnossiennes Nos. 1–3](https://opuslin.uk/#albums/satie-43c2d079f3a9) | 3 | 0 | 0 |
| **Total** | **20 sets** | **200** | **14** | **18** |

## What counts as complete

- Bach’s [30 inventions and sinfonias](https://opuslin.uk/#works/738107) have two separate albums. The individual work pages for all 30 and for BWV 933–938 point to the same editions. The closing Aria in the Goldberg Variations adds one visit to the queue, yielding 32 visits to 31 different scores. Starting a single variation does not queue the Aria.
- *Pictures at an Exhibition* includes five Promenades, with the third and fifth in slots 5 and 11. *Cum mortuis* follows *Catacombae* in slot 14. Clementi’s Op. 36 uses the sequence of 3, 3, 3, 3, 3 and 2 movements.
- S. 172 occupies slots 7–12 on [the Liszt work page](https://opuslin.uk/#works/2592). Slots 1–6 remain open for S. 171a. [Satie’s page](https://opuslin.uk/#works/7506) covers six *Gnossiennes*. The tracked album covers the first three. The Rachmaninoff sonata uses the 1931 revision.
- Schumann’s first Op. 10 study is based on Paganini’s Caprice No. 12. Compare [the print](https://imslp.org/wiki/6_Concert_Etudes_after_Paganini_Caprices,_Op.10_%28Schumann,_Robert%29#IMSLP289797) and [the edition commentary, p. 190](https://www.henle.de/media/91/0c/5f/1697725760/0922-1697725760-sync.pdf#page=6).

## Reading and sound

[Strict imports and browser engraving](checks.jsonl) cover 107 LilyPond and 93 MusicXML files. They produced 566 pages and 220,013 played notes before ornament realization. At score tempo, the 716 ornament hosts add 3,846 attacks. Pitches and complete event sequences have distinct fingerprints across the 200 files.

[Written notes and traversal](readings.json) use one-based XML measure positions, including pickups and split bars. All 26 new or revised MusicXML scores were re-exported with MuseScore Studio 4.7.7 and checked for matching pitches, onsets and durations per measure. The 23 TROMPA comparisons include three unchanged files. When the print and MEI differ, [the comparison code](readings.py) spells out the accepted differences.

- Op. 33 No. 2 repeats the Trio section from its pickup. Op. 119 No. 5 takes the opening pickup once. No. 4 restores a tied E3. The grace B1 in No. 7 moves across the barline at the same musical instant.
- The left hand in Op. 126 No. 1 aligns with the four right-hand sixteenths in the cadenza. No. 4 follows the tied B naturals in measures 105 and 216.
- Op. 119 No. 3 returns to the beginning, then jumps to the coda. Clementi’s Op. 36 Nos. 4/III, 5/III and 6/II return to the beginning and stop at *Fine*. The second pass omits internal repeats.
- The final movement of *Pictures* alternates the low E-flats in measures 172–173. For the two successive signs in BWV 780, measure 33, playback divides the held note equally between mordent and turn. That split is an interpretive choice. The three *Gnossiennes* keep their unbarred appearance and follow the internal timing divisions.

[LilyPond comparisons](lilypond.json) use the same-edition MIDI files only as a check after preparing the scores. All 2,897 pitches agreed. The changed-event rows give zero-based note number, MIDI pitch, reference and current onsets, then reference and current lengths in quarter notes. The six grace-note lengths in Clementi No. 1/II differ by 1/1920 of a quarter, with three onsets differing by 1/960. The 13 printed staccatos in *Cum mortuis* play for half a quarter instead of a full quarter. The other three extracts match exactly. For Goldberg Variation 26 we compared the earlier LilyPond file directly. Both halves repeat, with 395, 395, 443 and 443 attacks. The two staves share a clock while displaying 18/16 and 3/4.

## Browser checks

[Local Chrome results](local.json) and [production results](production.json) cover 20 album searches, 20 work searches, nine composer views, four related Bach pages, keyboard navigation and English touch controls. Twelve queues used a phone viewport and eight used desktop. Each of the 201 visits checked the title and source bytes, audio output, score following after a seek near 78%, and advancement or stopping at the end. The 32 packaged editions also checked credits and licenses. The 35 tablet stand checks include the three unbarred pieces.

[Publication details](publication.json) link to the deployments and object upload. We verified the 32 new files before switching the catalogue, retained all 18 existing numbers and download links, and matched all 200 live files by SHA-256. On a phone viewport, we filtered the library by composer and collection for each set, checked every catalogue number and opened a sample from each list.

The [MIDI export report](exports.json) covers all 200 scores in Chrome. Each entry records the number of attacks and the SHA-256 of the sorted MIDI pitch bytes for both playback modes. The score exports contain 223,859 attacks and the VirtuosoNet exports contain 222,959. Pitch counts agree for 164 scores. For the other 36, the differences involve pitches used by variable-length trills or compound ornaments. [The comparison](compare-exports.mjs) recompiles the sources, checks the score counts and verifies that both versions include every unornamented pitch at least as often as required. Pitch counts alone do not establish the ordering or timing of notes.

The [timing review](timing.json) identified eight pieces in which recurring measure or beat labels could merge separate passages. The model now groups adjacent notes by measure start and beat and writes predictions back to the original note positions. In Goldberg Variation 16, 571 positions had been displaced. All 40 ornament signs now sound, including the ten previously missed. Scriabin’s Op. 11 No. 16 changed from 109.47 to 91.84 seconds. The local queue report records the earlier durations. We repeated both exports and the six affected live queues after this correction. Every live queue duration matches the corresponding corrected export within two milliseconds.

[Uninterrupted performances](through/) cover all 32 packaged editions and 24 retained scores, including all eight timing cases. In separate Chrome runs at normal speed, we observed audio output in ten-second windows, measured score following, waited for playback to finish and compared the live attack counts by pitch with the VirtuosoNet exports. The 56 tracks total about 135 minutes of music.

### Selected production screenshots

- [English album](screens/mobile-pictures.png) and [track 14 with credits](screens/mobile-mortuis.png)
- [BWV 938](screens/bach_bwv938.png) and [Op. 126 No. 4](screens/beethoven_op126_4.png) during mobile playback
- [Goldberg Variation 26 on the tablet stand](screens/mutopia_1446.png)
- Mobile work pages for [Satie](screens/mobile-work-7506.png) and [Liszt](screens/mobile-work-2592.png), showing where the playable editions begin

## Reproduce

Run at the recorded catalogue revision from the repository root with Node 24, Python 3.12, Chrome, uv and the project dependencies. Start the development server in another terminal with `npx vite --host 127.0.0.1 --port 5198`. Use an empty temporary directory to avoid counting superseded files.

```sh
a=artifacts/repertoire/twenty-albums
q=$(mktemp -d)
python3 "$a/check.py"
python3 "$a/prepare.py" "$q"
python3 "$a/readings.py" "$q/release"
find "$q/release" -type f -print0 | xargs -0 node scripts/repertoire/check.mjs --strict-ornaments -- > "$q/strict.jsonl"
uv run --no-project --with playwright python scripts/audit-catalog-files.py "$q/xml-all.json" "$q/release" --dev-origin http://127.0.0.1:5198 --engrave --output "$q/xml.json"
uv run --no-project --with playwright python scripts/audit-lilypond.py "$q/release" "$q/ly-all.json" --dev-origin http://127.0.0.1:5198 --workers 1 --output "$q/ly.jsonl"
python3 "$a/check.py" imports "$q" "$q/checks.jsonl"
cmp "$a/checks.jsonl" "$q/checks.jsonl"
```

For the optional external comparisons add `--mei DIR` and `--engraved DIR` to the readings command. Name the 23 linked TROMPA files after their score IDs with the leading `trompa_` removed and the extension `.mei`. Export the 26 packaged MusicXML files as `<score ID>.musicxml`. The comparison verifies the source digests.

Use a deployment with the same album and work indexes. The export pass starts and pauses each piece before saving both MIDI versions. The last browser command plays the 56 selected tracks at normal speed without seeking. Append one or more score IDs to either invocation of `through.py` to check individual tracks.

```sh
origin=https://opuslin.uk
uv run --no-project --with playwright python "$a/browse.py" "$origin" "$q/views"
uv run --no-project --with playwright python "$a/library.py" "$origin" "$q/library"
uv run --no-project --with playwright python "$a/verify.py" "$origin" "$q/player"
uv run --no-project --with playwright python "$a/stand.py" "$origin" "$q/stand"
python3 "$a/check.py" playback "$q/player" "$q/views" "$q/stand" "$q/playback.json"
uv run --no-project --with playwright --with mido python "$a/through.py" --exports-only "$origin" "$q/exported"
python3 "$a/check.py" exports "$q/exported" "$q/exports.json"
node "$a/compare-exports.mjs" "$q/release" "$q/exports.json"
uv run --no-project --with playwright --with mido python "$a/through.py" "$origin" "$q/through"
python3 "$a/check.py" through "$q/through"
```
