# Debussy solo piano inventory

This report documents the first nine open editions. The subsequent 35 noncommercial editions are covered separately in the [updated 82-piece inventory and report](../debussy-dcml/README.md).

Using the [DCML solo inventory](https://github.com/DCMLab/debussy_piano/tree/611d43cb0969086e0330ffbfd1379589b16ae729), we counted 82 positions, one per independently playable piece. Nine additions brought the public total from 38 to 47. The two books of *Préludes* went from 9/12 and 8/12 to 12/12 each. The count excludes five other instrumentations or arrangements, comprising three entries from *Six épigraphes antiques*, *Petite Suite* and Roques’s arrangement of *Printemps*.

The [inventory](catalogue.tsv) gives page IDs, CD numbers, titles, public editions and hashes for every position. The [movement table](../../../catalog/works/coverage.csv) covers 81 positions with matching reference pages. At this stage 34 still lacked an open score. *Étude retrouvée* is listed separately from the twelve études. Six existing editions were mapped to *Children’s Corner* Nos. 1, 2 and 5, *Images I* Nos. 2 and 3 and *Pour le piano* No. 2. Six existing positions from *Suite bergamasque* and *Deux arabesques* moved into the shared table.

## Sources and transcription

The [manifest](../../../catalog/collections/debussy-solo.json) records editions, page numbers, download URLs, licenses, changes and hashes. Each of the [nine MXL files](../../../catalog/editions/debussy-solo) can be restored individually. Page references below use printed numbering. The scores contain 713 bars, 12,387 noteheads and 11,834 parsed attacks. Ties, grace notes and ornament realization affect attack totals.

| Piece | Source | Bars | Editorial notes |
| --- | --- | ---: | --- |
| [Book I](https://opuslin.uk/#albums/debussy-preludes-1) No. 7, *Ce qu’a vu le vent d’Ouest* | Durand 1910 #521885, pp. 24–30 | 70 | Rejoined seven bars split across systems. Preserved the extra half-beat in bars 10 and 13 and wrote out tremolos at their printed durations. |
| Book I No. 9, *La sérénade interrompue* | Same edition, pp. 33–37 | 137 | Checked short plucked effects, pauses and changes of metre. |
| Book I No. 11, *La danse de Puck* | Same edition, pp. 43–48 | 96 | Wrote out tremolos in bars 24–29 and 67–68 and kept the printed upper octave in the last bar. |
| [Book II](https://opuslin.uk/#albums/debussy-preludes-2) No. 3, *La puerta del vino* | Durand 1913 #252535, pp. 11–15 | 90 | Joined strums with grace notes and ties. Duration subdivisions differ across editions. Check accidentals in bars 32, 49 and 59. |
| Book II No. 8, *Ondine* | Same edition, pp. 42–49 | 74 | Combined three staves into two. Assigned overlapping voices in bars 22 and 72 according to the source and preserved the sustained bass in the coda. |
| Book II No. 10, *Canope* | Same edition, pp. 55–57 | 33 | Checked C-sharp in bar 24 and shared cross-staff noteheads in bars 26–28. |
| Book II No. 11, *Les tierces alternées* | Same edition, pp. 58–65 | 165 | Checked grace notes, held chords and left-hand entrances in bars 109–110. |
| [*Morceau de concours*](https://opuslin.uk/#works/7052) | Durand #04564, p. 1 | 27 | The grace note at the end of bar 2 starts with the principal note of bar 3. |
| [*Élégie*](https://opuslin.uk/#works/424981) | Manuscript facsimile #436639, pp. 1–2 | 21 | Compared Louis Sauter’s 2012 edition #262046. Checked ties in bars 10–11 and the change to 3/4. |

Pianora transcribed the prints and manuscript one system at a time. The first eight transcriptions use [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The last retains Louis Sauter’s credit and [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). We combined staves manually, chose tempi for listening and simplified some fingerings, performance markings and layout. The [proofreading log](proof.json) records first and final digests and notehead counts by bar.

DCML exports and analyses had already been seen before transcription. After saving the first visual draft, we used differences between editions to locate passages for review against the print. Shared references prevent an independent accuracy estimate. At this stage the remaining 35 positions had [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) research editions outside the public manifest. We also checked Mutopia, PDMX and IMSLP. See the [progress log](../../../catalog/works/review/progress.tsv) for individual leads.

## Reproduce the checks

Run from the repository root with Chrome installed. For local engraving, start the development server in a second terminal on port 5198.

```sh
out="$(mktemp -d)"
manifest=catalog/collections/debussy-solo.json
python3 scripts/restore-collection.py "$manifest" "$out/scores"
node scripts/import-catalog.mjs --plan --manifest "$manifest" --files "$out/scores"
npm run --silent scores:check -- --strict-ornaments "$out"/scores/debussy-solo/*.mxl > "$out/offline.jsonl"
uv run --no-project --with playwright python scripts/audit-catalog-files.py "$manifest" "$out/scores" --engrave --dev-origin http://127.0.0.1:5198 --output "$out/engrave.json"
uv run --no-project --with playwright python artifacts/repertoire/debussy-solo/verify.py https://opuslin.uk "$out/live"
```

[Offline parsing](offline.jsonl) and [browser engraving](engrave.json) compared files, attack counts and pitch fingerprints for each piece. The nine new editions yielded 41 pages. Book II Nos. 4, 9 and 12 still triggered tremolo compatibility warnings. Their existing files were unchanged.

The [player check](verify.py) verified 32 files across the two books, two standalone works and six newly mapped scores. Each of the nine new editions and six mapping fixes underwent startup, seeking, score-following and ending checks using mobile touch emulation and desktop keyboard navigation. Both books started with track one in sequence. We sought to the final second of each track to check natural transitions. Startup was verified from note events sent to the audio engine and playback progress. Full-length listening and long-term drift were outside the check.

## Release and Studio checks

The [catalogue commit](https://github.com/fjswhl/opuslin/commit/69431c53e9b1d91a013dbbc9ea91ab80d193d434) passed [R2 file verification](https://github.com/fjswhl/opuslin/actions/runs/49306717622) and [frontend deployment](https://github.com/fjswhl/opuslin/actions/runs/49306663801). After reading back nine objects, we compared the release SQL with the local version before applying it to D1. Production went from 43 to 52 Debussy editions. All 43 previous hashes remained unchanged.

- [Two production indexes and 52 files](deployed-index.json) · [Book I work page](work-bk1.png) · [Book II track list](debussy-preludes-2.png)
- The [local build](local.json) and [production player](production.json) passed. Each book completed 11 transitions and stopped after the final track. The [mobile view of *Ondine*](debussy_l123_08.png) shows bar 62.
- The [audio check](audio.json) sampled waveforms at the final output node on nine separate pages. Every score exceeded a peak of 0.0001 at startup and after seeking to about 52%. The report records samples after seeking. It does not measure physical speakers.
- The final attack in *Canope* occurs in bar 32, with the chord held through bar 33. The Studio previously estimated length from the last attack and displayed 32 bars. The MusicXML title bar now counts written bars, while generation and selection still use the performance timeline. The [local regression](studio-local.json) covered switching tracks, reopening, LilyPond fallback, three harmony cues and [seeking to bar 33](ending.png). Reparsing all nine scores preserved the attack and duration digests.

Repeat these checks from the repository root. The deployment index check requires a catalogue snapshot matching the live site.

```sh
out="$(mktemp -d)"
for check in deployed audio studio; do
  uv run --no-project --with playwright python "artifacts/repertoire/debussy-solo/$check.py" https://opuslin.uk "$out"
done
```
