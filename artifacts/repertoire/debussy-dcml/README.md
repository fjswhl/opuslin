# Debussy’s 82 solo piano works

All 82 pieces in the [inventory](catalogue.tsv) based on the [DCML solo piano corpus](https://github.com/DCMLab/debussy_piano/tree/611d43cb0969086e0330ffbfd1379589b16ae729) have individual scores. We retained the [previous 47](../debussy-solo/README.md) and added 35 noncommercial editions. A total of 81 pieces map in order to 29 reference pages. *Étude retrouvée* has no separate reference page and appears in [Solo piano pieces](https://opuslin.uk/#albums/debussy-dcml-pieces), outside the twelve études. Five other instrumentations or arrangements are excluded from the 82.

Only the [35 digital scores in this batch](../../../catalog/collections/debussy-dcml.json) are listed here under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Retain the [sources, credits and change notices](../../../catalog/editions/debussy-dcml/README.md). Search [Albums](https://opuslin.uk/#albums) for `DCML` to find the eight affected albums. When editions from different sources appear in track order, the license follows the selected edition.

| Album | Added in this batch | Total playable |
| --- | --- | ---: |
| [Douze études](https://opuslin.uk/#albums/debussy-etudes) | 1–12 | 12 |
| [Estampes](https://opuslin.uk/#albums/debussy-estampes) | 1–3 | 3 |
| [Images oubliées](https://opuslin.uk/#albums/debussy-images-oubliees) | 1–3 | 3 |
| [Images II](https://opuslin.uk/#albums/debussy-images-2) | 1–3 | 3 |
| [Images I](https://opuslin.uk/#albums/debussy-0b60e7977aa1) | 1 | 3 |
| [Pour le piano](https://opuslin.uk/#albums/debussy-c27722d3e8f3) | 1, 3 | 3 |
| [Children’s Corner](https://opuslin.uk/#albums/debussy-9652de8287ce) | 3, 4, 6 | 6 |
| [Solo piano pieces](https://opuslin.uk/#albums/debussy-dcml-pieces) | 8 individual works | 8 |

## Editorial review and verification

- The [source record](sources.json) pins commits in six repositories. We checked source and MXL SHA-256 hashes, embedded credits, licenses and changes. We retained nine existing open editions and excluded their duplicates.
- The scores contain 4,080 written bars. The sources contained 79,026 noteheads, increasing to 79,426 after writing out 13 tremolos in *Jardins sous la pluie* and *L’Isle joyeuse*. We reconstructed tuplets from written durations in *Pour les arpèges composés*. In bars 96–109 of *La soirée dans Grenade*, the separate bass staff retains 27 noteheads. A tie in bar 100 leaves 26 attacks. A [note-by-note comparison](bass.json) verified onsets, pitches and durations after browser import against [IMSLP manuscript #410846](https://imslp.org/wiki/Estampes,_CD_108_(Debussy,_Claude)).
- [Offline checks](offline.jsonl) and [browser engraving](engrave.json) verified pitch fingerprints and attack counts for every score, covering 76,328 attacks and 271 pages. Ornament checks reported no errors. Automated checks cannot rule out wrong notes in the source.
- The [local browser run](local.json) used a production build and a library served over loopback. It searched 35 titles, 29 reference pages and eight albums, played 41 tracks in order and checked 33 transitions and stops after the final tracks. Checks covered licenses, downloads, playback events, score position and Web Audio output. We sampled around 78% through each piece, or 73% for the third staff of *La soirée dans Grenade*, then sought near the end to check transitions. These were spot checks.

Run the following commands from a checkout matching the live catalogue. The engraving check also requires `npm run dev -- --port 5198 --strictPort`.

```sh
out="$(mktemp -d)"
batch=artifacts/repertoire/debussy-dcml
python3 scripts/restore-collection.py catalog/collections/debussy-dcml.json "$out"
npm run --silent scores:check -- --strict-ornaments "$out"/debussy-dcml/*.mxl > "$out/offline.jsonl"
uv run --no-project --with playwright python scripts/audit-catalog-files.py catalog/collections/debussy-dcml.json "$out" --engrave --dev-origin http://127.0.0.1:5198 --output "$out/engrave.json"
uv run --no-project --with playwright python "$batch/bass.py" http://127.0.0.1:5198 "$out/bass.json"
for check in "$batch"/browse.py "$batch"/verify.py "$batch"/credits.py artifacts/repertoire/debussy-solo/deployed.py; do
  uv run --no-project --with playwright python "$check" https://opuslin.uk "$out"
done
```

## Production verification

The [catalogue commit](https://github.com/fjswhl/opuslin/commit/3bd38240ff85e908b22497b5245c5ffb3be6c92d) passed both [R2 file verification](https://github.com/fjswhl/opuslin/actions/runs/49315617656) and [site deployment](https://github.com/fjswhl/opuslin/actions/runs/49315570077). The 35 files totalled 1,709,322 bytes. We compared the release job’s SQL with the local output byte for byte before applying it to D1.

- The [live index and files](deployed-index.json) matched the repository. We paged through all 87 Debussy editions. The 52 previous hashes were unchanged. Searches covered 29 work pages by composer and CD number and all 35 additions by Chinese title. [DCML](albums.png) returned eight albums.
- The [live player report](production.json) covers all 82 solos in 14 albums, 68 automatic transitions and 14 stops after the last track. Every piece was checked for startup, non-silent output after seeking, score following and ending. Only the new editions displayed DCML credits and the noncommercial license. See [mixed editions in *Children’s Corner*](debussy-9652de8287ce.png), [the third staff in bar 99](debussy_l100_02.png) and [*Pour les arpèges composés*](debussy_l136_11.png). Existing tremolo compatibility warnings persist in *Préludes* Book II Nos. 4, 9 and 12. Successful startup cannot establish full tremolo fidelity.
- The [bilingual download check](credits.json) used a desktop keyboard and [simulated mobile touch](credits-en.png) to expand credits and download *Pour les arpèges composés*. Both files matched the manifest SHA-256. The first production search returned no results and a separate single-track entry failed to load. Search, continuous playback and single-track downloads passed in fresh sessions. The initial causes remain unknown.
