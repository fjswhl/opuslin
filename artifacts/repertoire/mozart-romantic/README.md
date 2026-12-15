# Mozart and Romantic solo piano sets · 2026-12-15

[Inventory and final SHA-256 hashes](catalogue.tsv) · [MusicXML and LilyPond checks](checks.jsonl) · [DCML comparison](dcml.json) · [Local Chrome run](local.json)

| Set | Positions | Already available | New scores | Revised in place |
| --- | ---: | ---: | ---: | ---: |
| [Mozart · Piano Sonatas Nos. 1–18](https://opuslin.uk/#albums/mozart-sonatas) | 54 | 18 | 36 | 1 |
| [Schubert · Impromptus D. 899 and D. 935](https://opuslin.uk/#albums/schubert-impromptus) | 8 | 7 | 1 | 0 |
| [Rachmaninoff · Preludes](https://opuslin.uk/#albums/rachmaninoff-preludes) | 24 | 21 | 3 | 0 |
| [Rachmaninoff · Moments musicaux, Op. 16](https://opuslin.uk/#albums/rachmaninoff-6966abab9182) | 6 | 5 | 1 | 0 |
| [Brahms · Ballades, Op. 10](https://opuslin.uk/#albums/brahms-a0ed6eec486f) | 4 | 3 | 1 | 0 |
| [Liszt · Transcendental Études, S. 139](https://opuslin.uk/#albums/liszt-12047a0b9ceb) | 12 | 8 | 4 | 2 |
| **Total** | **108** | **62** | **46** | **3** |

Revisions are a subset of the 62 existing scores. The batch adds 44 compressed MusicXML scores and two LilyPond files. Nine Mozart sonatas previously had no playable movements. Five had some movements and four had all three. The 46 additions open nine new work pages and fill the remaining positions on ten other pages. K. 576 received a revised finale. Six further pages needed sequencing only. Of 26 source albums with reviewed track lists, 25 are complete. Rachmaninoff’s five-piece Op. 3 has two available scores. Only No. 2 belongs to the complete prelude cycle.

## Reading and playback decisions

- **Mozart.** Count the two K. 282 minuets as one movement and play the 34-bar return to Menuetto I without repeats. Use K. 310 for No. 8, K. 311 for No. 9 and K. 494 as the finale of K. 533. Sequence K. 545 in movement order. K. 331 opens with the complete theme and six variations. Leave its former theme excerpt independently accessible. The excerpt and the Op. 3 *Élégie* account for the two additional files in the 110-score audit.
- **Noncommercial scores.** Keep [36 DCML movements and three ASAP scores](../../../catalog/editions/mozart-romantic-nc/README.md) separate under CC BY-NC-SA 4.0, including adaptation notices. Compare each Mozart score with the pinned source and the corpus repeat graph. All 72,101 original note heads, including chords, ties and graces, agree in pitch, onset and duration. For 37 after-graces, use the end of the principal note in that voice. There are 5,208 source measures, 5,242 written measures with the return in K. 282 and 8,648 played measures. Schubert D. 899 No. 4 restores the first ending and returns. Liszt Nos. 5 and 9 retain sounding small notes.
- **Other scores.** See the [five transcriptions, two Mutopia editions and three PDMX revisions](../../../catalog/editions/mozart-romantic/README.md). The five transcriptions cover 39 pages of historical prints. They were entered directly as piano notation. Reimporting the five in MuseScore Studio 4.7.7 preserved every sounding pitch, measure and onset rounded to four decimal places in quarter-note units. The new Rachmaninoff preludes in LilyPond matched the publisher’s 3,157 and 2,237 pitches in order. Different staccato gate lengths and tick rounding are retained. No MIDI or scanned score is shipped as a substitute for notation.
- **Ornaments.** K. 284, II had ten stacked alternate readings. K. 576, III had three duplicate signs. The strict checker flags both original cases, even when repeats inflate the playback count. The LilyPond importer preserves the initial grace offset and uses voice information to link tied trill continuations or delayed turns. K. 331, II, K. 457, II and D. 935 No. 4 have 3, 29 and 16 sounding ornament plans respectively.
- **What the checks establish.** The 110 sources have distinct file, pitch and event hashes. The final import found 324,680 note attacks and 1,000 ornament plans with 7,144 additional attacks. Chrome engraved 719 pages. A reimport can confirm consistency but cannot prove a transcription error-free. The historical editions differ in articulation, voice placement and editorial readings.

## Reproduce the checks

From the repository root, use Node.js 24, Python 3.10 or later, uv and Chrome. Install project dependencies and runtime assets. Start Vite in another shell on the indicated port. The preparation script reads packaged scores locally, retrieves any remaining originals by content hash and verifies the complete set.

```sh
a=artifacts/repertoire/mozart-romantic
q=$(mktemp -d)
python3 "$a/check.py"
python3 "$a/prepare.py" "$q"
npm run --silent scores:check -- --strict-ornaments "$q"/release/*/* > "$q/strict.jsonl"
uv run --no-project --with playwright python scripts/audit-catalog-files.py "$q/xml-all.json" "$q/release" --dev-origin http://127.0.0.1:5198 --engrave --output "$q/xml.json"
uv run --no-project --with playwright python scripts/audit-lilypond.py "$q/release" "$q/ly-all.json" --dev-origin http://127.0.0.1:5198 --output "$q/ly.jsonl"
python3 "$a/check.py" imports "$q" "$q/checks.jsonl"
```

To repeat the corpus comparison, obtain the [pinned Mozart dataset](https://github.com/DCMLab/mozart_piano_sonatas/tree/5337257a5318711e6302cfe85c3f1a6ade3c6271) and pass its directory to the comparator. The script checks each MSCX hash, reads the published MXL and uses the application’s repeat reader.

```sh
python3 "$a/compare-mozart.py" /path/to/mozart_piano_sonatas "$q/dcml.json"
cmp "$a/dcml.json" "$q/dcml.json"
```

For the end-to-end run, use the deployed site or a built frontend backed by the Worker with the same D1 and R2 contents. The local run used a temporary database, local object storage and a built frontend. Use a fresh output folder for each run.

```sh
origin=https://opuslin.uk
uv run --no-project --with playwright python "$a/browse.py" "$origin" "$q/views"
uv run --no-project --with playwright python "$a/verify.py" "$origin" "$q/player"
python3 "$a/check.py" playback "$q/player" "$q/views" "$q/report.json"
```

Chrome checks both search indexes against the local files, opens all 26 work pages, tests composer membership, the K. and KV searches, keyboard navigation across the two Schubert books, the English mobile interface and the separate excerpt. Playback follows 26 source albums, three extended queues and one excerpt. The resulting 196 starts include the same pieces in their source album and extended queue. The browser samples sound at the Web Audio output, checks the score highlight after seeking to 78%, then seeks to the last second and waits for the next track or the stopped state. This procedure samples each track. It does not test continuous playback for the full nine hours and 44 minutes of the six sets.
