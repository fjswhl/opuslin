# Mozart and Romantic solo piano sets · 2026-12-15

[Inventory and final SHA-256 hashes](catalogue.tsv) · [MusicXML and LilyPond checks](checks.jsonl) · [DCML comparison](dcml.json) · [Local Chrome run](local.json) · [Production Chrome run](production.json) · [Publication record](publication.json)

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

## Production verification

The [edition deployment](https://github.com/fjswhl/opuslin/actions/runs/49477316793) published the player and attribution notices. The [noncommercial upload](https://github.com/fjswhl/opuslin/actions/runs/49477372565) and [other upload](https://github.com/fjswhl/opuslin/actions/runs/49477378270) verified all 49 objects in R2 before the D1 update. The returned SQL matched the local copies byte for byte. The database grew from 2,857 to 2,903 scores. Three revised entries retained their IDs. All 110 downloaded files matched the inventory. The [score notices](https://opuslin.uk/notices/scores.txt) include each of the 49 IDs, the source and licence links, credit and editorial changes. The [catalogue deployment](https://github.com/fjswhl/opuslin/actions/runs/49478466910) then exposed the new links and listening queues.

Chrome screenshots from opuslin.uk show the [54-movement list](screens/cycle-mozart-sonatas.png), [K. 331 work page](screens/work-1846.png), [separate theme on a phone](screens/mobile-k331.png) and [Rachmaninoff Op. 23 No. 7 at bar 71](screens/rachmaninoff_op23_07.png). The last view shows track 8 in the 24-prelude queue, with the shared cover in both players. In the [Brahms mobile player](screens/brahms_op10_4.png), written bar 120 appears at playback position 143. The difference comes from the repeats of bars 1–16 and 47–53.

The [existing library walkthrough](walkthrough.json) covers search, version selection, continuous playback, recovery from a failed album-index request and narrow screens. The album index holds 847 source albums with 2,897 classical editions across 215 composers. This count includes five local editions. D1 also serves eleven other scores. The three longer queues reuse the original albums' scores.

The desktop and phone runs recorded 157 and 39 starts respectively. On the first parallel run the K. 280, K. 281 and K. 282 lists exceeded Playwright's five-second assertion timeout. The verifier now waits for the list to appear before checking the exact number of tracks. On retry these lists appeared after 6.55, 2.55 and 2.64 seconds. All nine movements passed. A second check in a single Chrome instance after the other playback tests finished took 2.53, 2.39 and 2.45 seconds to show the three lists. All nine movements passed again. These timings include local browser load. The final reports have identical catalogue hashes, track order, durations and file hashes on both origins.

## Reproduce the checks

From the repository root, use Node.js 24, Python 3.10 or later, curl, uv and Chrome. Follow the [runtime setup](../../../README.md) and start `node_modules/.bin/vite --host 127.0.0.1 --port 5198` in another shell. The preparation script reads packaged scores locally, retrieves any remaining originals by content hash and verifies the complete set. A second run in an empty directory reproduced all 110 files and the complete import report byte for byte.

```sh
a=artifacts/repertoire/mozart-romantic
q=$(mktemp -d)
python3 "$a/check.py"
python3 "$a/prepare.py" "$q"
npm run --silent scores:check -- --strict-ornaments "$q"/release/*/* > "$q/strict.jsonl"
uv run --no-project --with playwright python scripts/audit-catalog-files.py "$q/xml-all.json" "$q/release" --dev-origin http://127.0.0.1:5198 --engrave --output "$q/xml.json"
uv run --no-project --with playwright python scripts/audit-lilypond.py "$q/release" "$q/ly-all.json" --dev-origin http://127.0.0.1:5198 --workers 1 --output "$q/ly.jsonl"
python3 "$a/check.py" imports "$q" "$q/checks.jsonl"
cmp "$a/checks.jsonl" "$q/checks.jsonl"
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
uv run --no-project --with playwright python scripts/verify-albums.py "$origin" "$q/walkthrough"
```

Chrome checks both search indexes against the local files, opens all 26 work pages, tests composer membership, the K. and KV searches, keyboard navigation across the two Schubert books, the English mobile interface and the separate excerpt. Playback follows 26 source albums, three extended queues and one excerpt. The resulting 196 starts include the same pieces in their source album and extended queue. The browser samples sound at the Web Audio output, checks the score highlight after seeking to 78%, then seeks to the last second and waits for the next track or the stopped state. The 108 main tracks contain 322,433 attacks before ornament realization. Score time totals about 9 h 44 min. The default performance adjusts the tempo and takes about 9 h 32 min. Both figures exclude the separate K. 331 theme and Op. 3 No. 1. These checks sample all the tracks and their endings. They skip the intervening audio.

## Full-track verification

The [seven full-track reports](through/) cover the five new visual transcriptions, K. 331/I with all its variations and D. 899 No. 4 with both endings. This additional run uses the individual play buttons at normal speed. It leaves the seek slider untouched and waits for each piece to stop.

| Complete performance | Written bars highlighted | Expected and observed attacks |
| --- | ---: | ---: |
| [Mozart · K. 331, I](through/mozart_sonata_k331_1.json) | 137 / 137 | 6,158 |
| [Schubert · D. 899 No. 4](through/schubert_d899_4.json) | 277 / 277 | 5,840 |
| [Rachmaninoff · Op. 23 No. 7](through/rachmaninoff_op23_07.json) | 91 / 91 | 1,779 |
| [Rachmaninoff · Op. 16 No. 6](through/rachmaninoff_op16_06.json) | 102 / 102 | 5,239 |
| [Brahms · Op. 10 No. 4](through/brahms_op10_4.json) | 149 / 149 | 2,440 |
| [Liszt · S. 139 No. 7](through/liszt_s139_07.json) | 120 / 120 | 2,995 |
| [Liszt · S. 139 No. 12](through/liszt_s139_12.json) | 79 / 79 | 5,731 |
| **44 min 41 s** | **955 / 955** | **30,182** |

Chrome observes note-on messages, samples the Web Audio signal and logs the highlighted bar every 100 ms. The report counts ten-second intervals with a detected signal, including a partial last interval if audible. The number of distinct bars counts repeated bars once. A match in attack counts and audible output checks playback through the end. It cannot establish pitch accuracy by itself.

```sh
uv run --no-project --with playwright python "$a/through.py" "$origin" "$q/through"
```

The default run plays the seven pieces sequentially. To check a single piece, append its score ID, for example `mozart_sonata_k331_1`.
