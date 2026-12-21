# Building a free piano repertoire

Listeners should be able to find a complete classical piano work by title, catalogue number or album, play its movements in order and follow the score and harmony. Complete familiar sets first. For each batch, report works, movement positions, score editions and verified albums separately.

[Repertoire skill](../.agents/skills/pianora-repertoire/SKILL.md) · [Product roadmap](../PRODUCT.md) · [Work catalogue](works/README.md) · [Remaining gaps](works/review/gaps.csv) · [Review queue](works/review/queue.csv) · [Progress log](works/review/progress.tsv)

## Start the next batch

In this project, ask “Use `$pianora-repertoire` to continue the repertoire plan.” With no further instructions, resume two tasks, prioritizing unfinished work. If the request names pieces, a quantity or a complete set, follow that scope. These offline commands preview the queue. `--limit` controls only the preview size.

```sh
npm run scores:next
npm run --silent scores:next -- --limit 12 --json
```

In the 2026-12-21 repository snapshot, the public manifests list **3,364 classical editions** (including 38 locally verified open LilyPond editions in `bach-exam-open` awaiting R2/D1 publication). Five more ship with the app, for 3,369 editions in 900 albums across 230 composers. Across 175 priority series, 1,315 of 1,318 tracked positions have public scores and three use bundled scores. The album browser also groups works by track order. Only sets with a verified track list have a meaningful total for measuring completeness. The 73,877 IMSLP reference pages include collections, instrumentations and editions, so their count cannot tell us how many distinct works exist.

The 175 priority series have a playable edition at every position. Three other albums with verified numbering still have [11 gaps](works/README.md#browse-albums) (Ellmenreich Op. 14, Oesten Op. 202 and Rubinstein Op. 3; Grieg Op. 65 is now complete). Verify the sequence of each new series before deciding which music to add. Unreviewed candidate pages are leads only.

| Stage | Target or task | Work and completion criteria |
| --- | --- | --- |
| 1A · Complete | Schumann’s *Kinderszenen* 13/13 and Burgmüller’s Op. 100 studies 25/25 | Noctave supplied solo editions of No. 12 *Kind im Einschlummern* and No. 1 *La Candeur*. See [credits and sources](editions/piano-completions/README.md). |
| 1B · Complete | Beethoven’s Piano Sonatas Nos. 1–32, 102/102 movements | The batch filled the second movements of Nos. 1 and 5 and the first movement of No. 23. Five existing complete scores remain separate from movement queues. See the [movement audit](../artifacts/repertoire/beethoven-sonatas/README.md). |
| 1C · Debussy solo works | [82/82 pieces](../artifacts/repertoire/debussy-dcml/README.md) across 81 tracked positions plus the separately listed *Étude retrouvée* | Retain the 47 previous editions. List the [35 DCML editions](editions/debussy-dcml/README.md) separately for the confirmed noncommercial display use under CC BY-NC-SA 4.0. Other sources retain their own terms. |
| 2A · Complete | Mozart’s 18 numbered piano sonatas, 54/54 movements | Added 36 movements. K. 331 opens with the complete variation movement. The theme remains available separately. [Noncommercial editions](editions/mozart-romantic-nc/README.md) |
| 2B · Complete | Schubert’s eight impromptus, Rachmaninoff’s 24 preludes and six *Moments musicaux*, Brahms’s four ballades and Liszt’s 12 *Transcendental Études*, 54/54 positions | Added ten scores. Only No. 2 of Rachmaninoff’s Op. 3 belongs to the preludes. The anthology retains its five positions. [Edition credits](editions/mozart-romantic/README.md) and [six-set audit](../artifacts/repertoire/mozart-romantic/README.md) |
| 2C · Complete | [Nine Romantic albums](../artifacts/repertoire/romantic-nine/README.md), 49/49 positions | Added [eleven visual transcriptions](editions/romantic-nine/README.md) and [two ASAP movements](editions/romantic-nine-nc/README.md) to finish six albums. Verified three existing sets and returned March to third place in *The Seasons*. The five Op. 3 pieces count once each, with No. 2 also available in the 24-prelude queue. |
| 2D · Complete | [Twenty keyboard albums](../artifacts/repertoire/twenty-albums/README.md), 200/200 positions | [Fourteen additions and eighteen revisions](editions/twenty-albums/README.md), with 168 unchanged files. Scope includes the final S. 172, the first three *Gnossiennes* and the 1931 version of Rachmaninoff’s second sonata. The Goldberg Aria returns once after Variation 30. |
| 2E · Complete | [Fifteen keyboard works](../artifacts/repertoire/keyboard-fifteen/catalogue.tsv), 61/61 positions | [Eighteen new scores and five revisions](editions/keyboard-fifteen/README.md). Two Sarabande readings share one position. Grieg’s Album Leaf returns to Op. 12. Mozart’s K. 626b/16 has its own work page. |
| 2F · Complete | [Schumann Op. 68 and Tchaikovsky Op. 39](../artifacts/repertoire/childrens-albums/catalogue.tsv), 67/67 positions | [Forty-one new scores and four revisions](editions/childrens-albums/README.md). Retain 22 scores. Supplementary material stays separate from Schumann’s numbered pieces. |
| 2G · Complete | [Price’s four sketches](../artifacts/repertoire/ragtime/README.md), [Roncal’s twenty cuecas](../artifacts/repertoire/roncal-cuecas/README.md) and [Dussek’s six sonatas](../artifacts/repertoire/keyboard-cabinet/README.md), 36/36 positions | Keep the early Price cycle distinct, reuse the four individual Roncal pages and keep each of Dussek’s variation sets in a single movement. |
| 3A · Reviewed | [Joplin and collaborators](../artifacts/repertoire/ragtime/README.md), [five American piano dances](../artifacts/repertoire/piano-dances/README.md) and [seven keyboard pieces](../artifacts/repertoire/keyboard-cabinet/README.md) | Check the log for the withheld Silver Swan Rag, other Price works and the simplified Junk Man Rag. Keep separate works distinct from numbered cycles. |
| 3B · Continue | [Nielsen, Reicha and Wolff](../artifacts/repertoire/keyboard-cabinet/review.md) | [C. P. E. Bach H. 286 and Boulanger](../artifacts/repertoire/classics/README.md) now have checked editions. Continue with the remaining accidentals, tremolos and incomplete movements. Read the [progress log](works/review/progress.tsv) before the [187 candidate pages](works/review/queue.csv). |
| 3C · Search and short sets | [Twenty familiar titles](../artifacts/repertoire/classic-titles/README.md), [six new pieces and four revised editions](../artifacts/repertoire/classics/README.md), then [Grieg Op. 43, Dvořák Op. 101 and MacDowell Op. 51](../artifacts/repertoire/lyric-albums/README.md) | The three albums now have all 24 pieces, with 19 new scores, three revisions and two retained files. The Humoresque in G-flat and To Spring count once each. |
| 3D · Complete cycles and volumes | [Mendelssohn’s eight books](../artifacts/repertoire/songs-without-words/README.md) and [Ravel’s three complete scores](../artifacts/repertoire/ravel-volumes/README.md) | Maintain the 48 individual songs and twelve movement entry points in the three Ravel files. Verify old track links whenever the order of a partially available album changes. |
| 4A · Complete | [Liszt pilgrimage & major piano works](../artifacts/repertoire/liszt-nc/README.md) (21/21 positions) | Added 20 DCML/ASAP noncommercial editions (S. 160 9/9, S. 161 7/7, S. 162 Nos. 2–3 reusing CC0 No. 1, S. 178 Sonata, S. 514 Mephisto Waltz No. 1) under CC BY-NC-SA 4.0. Verified live on production. |
| 4B · Complete | [Grieg’s complete *Lyric Pieces* Books I–X](../artifacts/repertoire/grieg-nc/README.md) (66/66) and [six classical/Romantic sets & cornerstones](../artifacts/repertoire/classic-cycles-nc/README.md) (20/20) | Added 49 DCML editions (retaining 17 open editions across Op. 12, 43, 47, 54, 65; closing all 5 gaps in Op. 65 and linking the 66-piece cycle) plus Dvořák *Silhouettes* Op. 8 (12/12), Haydn Sonatas Hob. XVI:39 (3/3) and Hob. XVI:48 (2/2), Schubert *Wanderer Fantasy* D. 760, Balakirev *Islamey* Op. 18 and Prokofiev *Toccata* Op. 11 under CC BY-NC-SA 4.0. Verified live on production (R2/D1 hashes and real Chrome playback). |
| 4C · Complete | [Bach’s six English Suites BWV 806–811 and six French Suites BWV 812–817](../artifacts/repertoire/bach-suites-nc/README.md) (87/87 positions) | Added 71 DCML editions converted via MuseScore 4.7.8 under CC BY-NC-SA 4.0, retaining BWV 807 (7/7) and ten existing open editions across BWV 806, 808, 812, 814, 816 and 817, linking both unified cycles (`bach-english-suites` and `bach-french-suites`). Verified live on production (R2/D1 hashes and real Chrome playback). |
| 4D · Complete | [Medtner *Skazki* Opp. 26/34/35/42/48, J. C. Bach Sonatas Opp. 5 & 17, W. F. Bach Sonatas F. 1 & F. 3, and Haydn Hob. XVI:27–28](../artifacts/repertoire/medtner-bach-sons-nc/README.md) (58/58 positions) | Added 52 DCML editions under CC BY-NC-SA 4.0 (Medtner 17/17 linked in `medtner-skazki`; J. C. Bach 29/29 linked in `jc-bach-sonatas`; W. F. Bach F. 1 & F. 3 6/6, excluding F. 2 due to upstream MSCX crash) plus mapping-only completion of six existing Mutopia movements for Haydn Hob. XVI:27 (3/3) and Hob. XVI:28 (3/3). Verified live on production (R2/D1 hashes and real Chrome playback). |
| 5A · Awaiting release | [Exam Repertoire Phase 1A: Bach Partitas BWV 825/828/829, Italian Concerto BWV 971, Little Preludes BWV 939–943, Anna Magdalena Notebook (13) & Hanon/Kuhlau/Diabelli tracking](../artifacts/repertoire/bach-exam-open/README.md) (79 tracked positions + 13 beginner pieces) | Added 38 open Mutopia LilyPond editions (CC0 1.0 / CC BY-SA 4.0, 38/38 zero-warning strict checks), reusing 3 open MXL movements across BWV 825/829/971, plus mapping-only completion of Hanon Part I (20/20), Kuhlau Op. 20 No. 1 (3/3) and Diabelli Op. 149 (28/28, four hands). Verified locally; awaiting R2/D1 publication. |
| 4 · Identify further gaps | Establish track order for existing albums, then choose sets by request, missing movements and available sources | List only existing scores until the sequence is verified. When digital leads run out, look for usable early PDFs in the original scores section. Add mappings and gaps for each new series and repeat the process. |

**Check for duplicates first.** All 21 Chopin nocturnes are covered, including Op. 72 No. 1 and [two posthumous works](../artifacts/repertoire/chopin/README.md). Both books of Bach’s *Well-Tempered Clavier* have 48/48 pieces. Two editions of the BWV 893 prelude occupy one position. Chopin’s Op. 28 preludes and Op. 10 and 25 études have complete numbering and make useful sequence and playback checks. If a search fails, check Chinese aliases, opus numbers, collections and movement assignments first.

## Batch workflow

**Set the scope once, review each piece and publish the batch together.** Divide work and save progress by piece. Move to the next group after local review. By default, finish the requested scope before merging the catalogue, building and publishing. If the user requests stages, capacity is limited or some pieces remain blocked, release the verified subset and specify what remains.

| Stage | Procedure | Ready to proceed when |
| --- | --- | --- |
| Inventory | Record the starting manifest, track order and counting rules. List each task key, position, existing score ID, gap and candidate. Distinguish mapping fixes, replacements, new transcriptions and items needing review. | Every position has a plan. For a complete set, check every position beyond the first few entries in `scores:next`. |
| Gather sources | Group by edition and attachment. Prefer editable scores, then convertible digital sources, then printed editions. Respect access restrictions. Reuse downloads, extracted files and rendered pages by pinned revision and SHA-256. | Each scan has been processed once. Assign pages and systems to individual pieces and retain sources and licenses. |
| Prepare pieces | Independent pieces can proceed in parallel. Keep sources, drafts, final versions and reports by score ID. Reuse checked rhythms and accompaniment patterns when [reading by system](works/review/README.md#read-the-score-one-system-at-a-time). Run [incremental checks](#incremental-checks) after edits. | Mark disputed bars. Update shared manifests, mappings and progress together to avoid concurrent overwrites. |
| Merge and deliver | Compare the starting manifest with the completed batch. Check IDs, track order and duplicate editions. Run the [release checks](#release-checks) once for the batch. | Report net new editions, mapping-only changes, positions covered, open questions and verification scope. Record start and end times for sourcing, editing and release checks, with reasons for retries. Count overlapping time only once. |

For example, the [Chopin solo inventory](../artifacts/repertoire/chopin-visual/catalogue.tsv) lists 210 scores covering 209/209 solo positions plus a separate piano version of Op. 22. Use one inventory for digital editions and visual transcriptions, keep editorial evidence separately and verify track order and production availability together.

## Resume work

[progress.tsv](works/review/progress.tsv) is a manually maintained, append-only log. Each tab-separated row contains `date` (YYYY-MM-DD), `key`, `state`, `evidence` and `next`. The last row for a key takes precedence, including on the same date. Cite stable score IDs, specific attachments, license links, reports or commits. Avoid private paths. Completed tasks can use `无` (none) for the next step. Never close a task by editing the generated `gaps.csv`, `queue.csv` or `coverage.csv`.

- Use `pageID:position` for a movement, `page:pageID` for a candidate page and keys such as `series:beethoven-sonatas`, `series:chopin-nocturnes` or `series:mozart-sonatas` for an inventory. If a page includes several pieces, record the group, attachment numbers and remaining scope. Completing an inventory establishes the mapping only.
- The queue parser expects the literal Chinese state values. Resume `进行中` (in progress), `校订中` (under review), `待发布` (awaiting publication) and `待验收` (awaiting verification) first. Keep unfinished production checks open even if the generated gap has disappeared. Register each task before changing a mapping or manifest.
- For `暂缓` (on hold), record missing evidence, sources checked and conditions for resuming. Append `进行中` when a qualifying edition appears. Use `已排除` (excluded) for confirmed duplicate or unsuitable pages. Rejecting one edition leaves the gap open.
- `已验收` (verified) requires reproducible evidence. Find, open and play the movement and follow its score. For a complete set also check sequence, transitions and edition switching. A mapping fix can fill a position while adding zero editions. Verify separate movement scores before assigning IDs. Never copy a whole-work ID into every movement by default.

After an interruption, compare the latest commit, progress log and local files. Reuse reviewed editions by hash. For tasks awaiting release or verification, first inspect the relevant deployment, remote objects and catalogue rows. Verify completed writes directly and finish only the missing steps. Distinguish a stale site cache from a missing file or an outdated catalogue before retrying.

## Find free score sources

| Situation | Source | Checks before inclusion |
| --- | --- | --- |
| Editable scores | [Mutopia](https://www.mutopiaproject.org/legal.html) and [Knute Snortum’s engraving projects](https://github.com/ksnortum) | Start with known gaps and editions that previously failed to compile. Get credits and licenses from the individual work page, pin the file or commit and document syntax updates. |
| Convertible institutional editions | [Polish digital scores from the Chopin Institute](https://github.com/pl-wnifc/humdrum-polish-scores), [their license](https://github.com/pl-wnifc/humdrum-polish-scores/blob/main/LICENSE.txt) and [TROMPA encodings](https://github.com/trompamusic-encodings) | Select piano scores and convert Humdrum or MEI to MusicXML. Check original publication data, attribution, slurs, ties, ornaments, repeats and hand assignments by edition. Retain the institute’s required source statement with the file. |
| Individual gaps | [Revised PDMX dataset](https://zenodo.org/records/15571083) | Start with the intersection of `no_license_conflict` and `all_valid`. Then inspect the upload source, embedded notices, instrumentation, completeness and duplicates. Dataset flags serve only as an initial filter. |
| Studies and other series | [RANOTE sources and licenses](https://ranote.zzxxccvv.com/en/about/sources) | Check the distinct terms for transcriptions and arrangements individually. Where repeats are unfolded for playback, restore the printed structure from the source before acceptance. |
| Historical print only | [IMSLP copyright and editions](https://imslp.org/wiki/IMSLP:Copyright_Made_Simple) and [visual transcription with optional recognition](works/review/README.md#read-the-score-one-system-at-a-time) | Verify permission for the edition, scan and intended territories. Transcribe page by page and pay close attention to complex voices, cross-staff writing, pedals and repeats. |
| No suitable edition | Publish the gaps and invite volunteers | Accept source suggestions, alias corrections or a single page of review. New editions need a source, contributor, license and review evidence. Personal uploads remain private by default. |

**Start with original classical works for solo piano.** List piano arrangements, four hands and other instrumentations separately. They cannot fill gaps in the solo originals. Store new public scores as MusicXML (including MXL) or LilyPond (`.ly`). Scans can serve as sources and audio and MIDI can help with comparison. None counts alone as a score that listeners can follow.

- **Check rights per edition.** Prefer verified public-domain editions, [CC0](https://creativecommons.org/publicdomain/zero/1.0/), [CC BY](https://creativecommons.org/licenses/by/4.0/) and editions whose [ShareAlike](https://creativecommons.org/licenses/by-sa/4.0/) terms the project can meet. Record the author, engraver, source, license version, changes and file SHA-256. Share adaptations under the applicable terms. Check compositions, modern engravings, analysis, samples and recordings separately.
- **Support redistribution.** The project is free to use and aims to let others adapt and redistribute the default public bundle. Review noncommercial sources such as [DCML’s Beethoven sonatas](https://github.com/DCMLab/beethoven_piano_sonatas#license) separately. Exclude material that prohibits derivatives, permits only personal use or has unclear rights from automatic inclusion. Seek an open edition or explicit permission. Track code and asset licenses separately.

## Check scores locally

Use Node.js 24 and Python 3.10 or later. Install dependencies with `npm ci` from the repository root. The first command reproduces the [six local score checks](../artifacts/repertoire/local-check.jsonl) offline. The remaining commands compare an edition with the publisher’s MIDI. Verify its SHA-256 against the [source record](../artifacts/repertoire/vision/draft.json) first and reuse the local file for subsequent checks.

```sh
npm run --silent scores:check -- --strict-ornaments artifacts/repertoire/vision/Nocturne.mxl catalog/works/editions/*.ly
work="$(mktemp -d)"
curl -fsS https://www.mutopiaproject.org/ftp/ChopinFF/O9/chopin_nocturne_op9_n2/chopin_nocturne_op9_n2.mid -o "$work/chopin.mid"
echo "e202d3941ce5f26397f57f59f0e2e4e3ad9e19061fa3c4dc596c5ee6a6a2548e  $work/chopin.mid" | shasum -a 256 -c - &&
npm run --silent scores:check -- --expect-ornaments 11 artifacts/repertoire/vision/Nocturne.mxl --reference "$work/chopin.mid" > "$work/comparison.jsonl"
```

The [local checker](../scripts/repertoire/check.mjs) runs the project’s MusicXML importer and LilyPond WASM compiler in a single Node process without starting a development server or waiting for playback. It emits one JSON line per file. If an import fails, it reports the error, continues the batch and exits with a nonzero status. Comparison mode prints a reference summary before the score results. Verify the source and digest before interpreting differences.

- `sha256` identifies file content, `pitchHash` covers the sequence of attack pitches and `eventHash` also includes beat positions and durations. Different packaging can contain identical music. Investigate matching fingerprints for duplicates. For different fingerprints, check repeats, transposition, aliases and editions.
- `ornaments` counts markings associated with events in playback order. `ornamentCheck.printed` counts symbols recognized from LilyPond engraving objects. `extraAttacks` counts new attacks at the original tempo. `issues` flags unattached, unsupported or unexpanded markings. With `--strict-ornaments`, issues produce a nonzero exit status. Add `--expect-ornaments N` for a single piece with a verified count. Check grace notes written as small notes separately. Inspect custom glyphs visually because an empty report may miss unknown symbols.
- `pitchOnset` matches pitch and starting beat exactly. `pitchOnsetDuration` also matches duration. Each chord tone counts separately. Arrays contain MIDI pitch, onset in quarter-note beats and optionally the duration in beats. Counts cover the entire work, with up to ten examples of differences. A successful parse still requires musical review. Unexpanded ornaments, free cadenzas, repeats and differences between editions affect timing comparisons.
- Check the beginning and ending, key and time signatures, sections, hands, inner voices, ties, pedalling and ornaments of every finished score. Without MIDI from the same edition, check each voice’s duration in every bar and document pickups, notes spanning barlines and free metre. Re-engrave locally and compare every system. Render difficult passages offline with the project’s piano if needed. MIDI checks complement visual review.
- When only a PDF exists, transcribe the staves visually first. The [Audiveris workflow](works/review/README.md) is optional. Preserve the source hash, page-to-bar mapping, first draft, changes and uncertainties. Save the first draft before opening reference scores. To evaluate recognition, use unseen clean prints, historical scans and complex polyphony. Report first readings and corrected results separately.

### Incremental checks

While editing, pass the batch to the [skill helper](../.agents/skills/pianora-repertoire/scripts/check_batch.py) in one call. Create the working directory once and reuse `work` when you resume. This example reads the finished Chopin scores in the repository without changing or publishing them.

```sh
work="$(mktemp -d)"
check=.agents/skills/pianora-repertoire/scripts/check_batch.py
python3 "$check" --cache "$work/checks" catalog/editions/chopin-solo/*.mxl > "$work/first.jsonl"
python3 "$check" --cache "$work/checks" catalog/editions/chopin-solo/*.mxl > "$work/review.jsonl"
# Finish with a full uncached run of the original checker.
npm run --silent scores:check -- --strict-ornaments catalog/editions/chopin-solo/*.mxl > "$work/final.jsonl" &&
  cmp "$work/review.jsonl" "$work/final.jsonl"
```

The helper runs one strict check for the scores that need it. It writes all results to standard output in input order and reuse counts to standard error. The second pass should reuse all 33 scores. Changing only one score should reuse 32. Check the exit status before reading each report. The example uses `cmp` with identical inputs. If files or their order change, compare the corresponding versions.

- The filename and SHA-256 identify an edition. Changes to Node, the checking scripts, `src/engine`, `src/i18n`, dependency manifests or the lockfile invalidate previous checks. Only successful strict checks enter the cache. Parse errors and ornament warnings fail the run and trigger another check of that score next time.
- Keep the cache local. Compare same-edition MIDI, verify expected ornament counts, proofread each system and check browser engraving and playback separately. Regenerate all affected scores after changing shared accompaniment or transcription logic.

### Verified examples

The [Chopin editorial and browser report](../artifacts/repertoire/chopin-solo/README.md) covers 12 digital scores from first editions and eight new transcriptions of public-domain scans. All three sonatas, both sets of mazurkas (Op. 7 and B. 16) and the three écossaises have movement mappings. The [visual review report](../artifacts/repertoire/chopin-visual/README.md) covers the final 13 scores, including Op. 71 Nos. 2 and 3. The 33 additions brought the solo inventory to 209/209 plus a separate piano version of Op. 22.

The reviewed visual transcription of [Chopin’s Op. 9 No. 2](../artifacts/repertoire/vision/README.md) has 1,242 attacks. Against MIDI from that edition, 1,234 match pitch and onset and 1,221 also match duration. Successive grace notes in bars 13 and 21 now sound in order. There are still 21 onset or duration differences. Both scores contain 11 ornament markings. See the [performance and cache regression report](../artifacts/repertoire/virtuoso/README.md). The transcriber had seen the opening in the reference, so these figures cannot predict accuracy on other scores. The bundled LilyPond edition has 1,243 attacks. Keep those reports separate.

Use the [browser records for the five bundled editions](../artifacts/repertoire/compilation.jsonl) and the [same-edition performance comparison](../artifacts/repertoire/publisher-midi.json) for regression checks. Two Chopin nocturnes still have attack differences. Align the BWV 893 editions by phrase because bar numbers can differ. Track completeness and performance accuracy separately.

## Release checks

1. **Preserve provenance.** Record the stable work page, movement position, score ID, instrumentation, edition, publisher, engraver, source link and hash, license version and link, edits and final hash. Credit contributors to new scores. Keep private materials without publication permission out of uploads and public evidence bundles. Leave failed editions in the local review directory.
2. **Choose the appropriate integration.** For existing scores, correct [identifications.tsv](works/identifications.tsv), [collections.tsv](works/collections.tsv) or [positions.tsv](works/positions.tsv). For new movement mappings, verify series definitions and counts in [coverage.py](../scripts/repertoire/coverage.py). Small sets of self-contained LilyPond editions can use the [bundled manifest](works/editions/manifest.json) with `pageId` and a verified `position`. For MusicXML and larger collections, use the [public library](README.md) manifests, which support resuming interrupted imports. Preview the batch with `node scripts/import-catalog.mjs --plan --manifest "$manifest" --files "$files"`.
3. **Rebuild once after merging.** After changes to public manifests, mappings or movement coverage, run the commands below in order. For bundled editions alone, run only the final command. Refresh [album covers](works/README.md#album-covers) only for new albums or changes to the opening edition. Reuse the local cache of opening notes. Check indexes, track order and edition selection.
4. **Match verification to scope.** Run `npm run --silent scores:check -- --strict-ornaments <score-files...>` on every finished score in the batch. Repeat the [browser import and engraving checks](../scripts/audit-catalog-files.py) with `--engrave` or the [LilyPond compilation checks](../scripts/audit-lilypond.py) in batches. For complete sets, check every position, gap, mapping, edition and duplicate fingerprint. For mapping-only work, check affected work pages, albums and playback queues. If a library-wide audit is needed, run it once at the end.
5. **Publish together.** Within the authorized scope, confirm available capacity, build and publish. For public batches, upload R2 objects and read them back. Verify the hashes before applying the D1 catalogue changes. [Check the actual writes](README.md#publish-a-collection). Verify the relevant deployment for bundled editions and frontend indexes. Save intermediate progress locally without repeatedly pushing to `main`.
6. **Verify the live site.** The [production verification script](../scripts/verify-collections.py) checks files across the entire `--manifest` and samples the first, middle and last scores. `--play` plays only the last sample. To verify every piece, also search, open, start playback and follow the score in the real player for each one. For sets, check order, editions and transitions. Sample difficult passages, seeks, endings and harmony tracking. Test full-length drift as needed. Retain reports, screenshots and a list of untested areas. Report the push, deployment and successful playback separately.

```sh
python3 scripts/repertoire/match.py
python3 scripts/repertoire/coverage.py
python3 scripts/repertoire/database.py
npm run catalog:works
```

**Rerun checks according to the changes.** For one edited score, recheck that score and its mappings. Reproduce any browser failure along the same path first. After importer, repeat or ornament changes, reparse affected scores and compare event digests. After changes to playback or score following, replay the affected paths. Expand to the whole set or library if the impact is unclear. Tie evidence to the score hash, code revision and environment.

Append the scope checked, sources, remaining issues and next action to the progress log. Keep local reports and browser evidence and publish the portions cleared for redistribution. Finish with `npm run scores:next` to confirm the next tasks.
