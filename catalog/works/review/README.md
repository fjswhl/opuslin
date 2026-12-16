# Contribute to score review

To continue the [repertoire plan](../../REPERTOIRE.md), run `npm run scores:next` from the repository root. [progress.tsv](progress.tsv) survives index rebuilds. For a complete set, [gather the sources together](../../REPERTOIRE.md#batch-workflow), [check each score as you edit](../../REPERTOIRE.md#incremental-checks) and run the browser checks after merging the finished editions.

Pick a [missing movement](gaps.csv) or look for a composer in the [review queue](queue.csv). You can also contribute a source, correct a title or report a wrong note in a specific bar.

On a work page, **Contribute · GitHub** opens a draft with the work ID, source and known gaps. Search the [public issues](https://github.com/fjswhl/opuslin/issues) for the ID first. Include the movement, page or bar, a link to the source edition, the author or engraver, the license and what you plan to check. Opening the draft leaves it unpublished. Keep private files, personal information and scores without verified sharing rights out of public issues.

## Read the two review lists

- [gaps.csv](gaps.csv) starts with the [1,008 tracked positions](../coverage.csv) in the public catalogue and removes those already filled. Chopin’s Op. 9 Nos. 1 and 2 fill one position each. Both editions of Bach’s BWV 893 prelude fill a single position. All 1,008 positions have scores, including three bundled editions. The [eight books of Songs Without Words](../../../artifacts/repertoire/songs-without-words/catalogue.tsv) include 33 new transcriptions and 15 revised editions. The [three lyric albums](../../../artifacts/repertoire/lyric-albums/catalogue.tsv) close 19 gaps across Grieg’s Op. 43, Dvořák’s Op. 101 and MacDowell’s Op. 51. The [twenty albums](../../../artifacts/repertoire/twenty-albums/catalogue.tsv) and [fifteen keyboard works](../../../artifacts/repertoire/keyboard-fifteen/catalogue.tsv) show how to count variants, returns and individually catalogued movements. Beethoven’s 32 sonatas account for [102 movements](../../../artifacts/repertoire/beethoven-sonatas/README.md), with five complete scores counted separately. Debussy’s solo works cover [81 tracked positions and one separate piece](../../../artifacts/repertoire/debussy-dcml/README.md). All three of Chopin’s Op. 71 polonaises have been [checked individually](../../../artifacts/repertoire/chopin-visual/README.md). Inspect complete scores, aliases and arrangements before declaring a gap.
- [queue.csv](queue.csv) covers 187 pages and 190 attachments from the original candidates without matching scores. Of these pages, 79 name MXL files and 108 point only to archives. The next steps are to verify MXL files on 76 pages, inspect archives on 100 and check instrumentation or excerpts on 10. One page already has an alternative edition. Joplin’s *Bethena* uses an independent [Mutopia edition](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=463). The IMSLP attachment on that page has yet to be downloaded or reviewed.
- The [score comparisons](../../../artifacts/repertoire/keyboard-cabinet/review.md) locate specific passages to correct before publication. Check the progress log even for an empty work page. A matching edition can already have a library ID.
- Use `page_id` and the `group.item` numbers in `groups` to find the [individual attachments](../candidates.csv). The `labels` field describes the page. Check each file’s embedded notices, source edition, engraver, permissions and attribution requirements. A filename extension, neighbouring PDF or composer’s dates alone cannot establish permission to use that file.
- `npm run catalog:works` rebuilds both lists. Record assignments and editorial decisions in the relevant GitHub discussion. Manual edits to the generated CSV files will be lost.

## Submit a score

1. Look first for native MusicXML (including MXL) or LilyPond. Check the instrumentation, beginning and ending. Distinguish solo originals, arrangements and piano four hands. Recordings and MIDI help with listening checks but cannot fill a score gap on their own.
2. Record the source URL, original SHA-256 or pinned commit, edition, author, engraver, license link, changes and new SHA-256. See the [edition manifest](../editions/manifest.json). Editions of the same movement share a page ID and position.
3. Import the score into Opuslin locally and inspect every page. Compare clefs, both hands, inner voices, metre, repeats, slurs, ties, ornaments, pedalling, opening and ending with the source. Listen and check the playback cursor. Flag disputed bars and attach a browser report and editorial notes.
4. Reference the original assignment when submitting. A maintainer reviews permissions, musical content, duplicates and browser playback. The first bundled editions use self-contained `.ly` files. MusicXML and later batches follow the [catalogue import process](../../README.md). Keep drafts out of the app, public assets and release manifests until reviewed.

## Work from a PDF

### Read the score one system at a time

1. **Divide the pages.** Confirm the edition, terms of use and file hash. Render a volume once. Record pages, systems and bar ranges under each score ID. Pieces can be reviewed in parallel. At a page break, keep the systems on both sides visible to check ties, clefs, key and time signatures, octave lines and tuplets.
2. **Map the metre and form.** Mark pickups, changes of metre, repeats, alternate endings and returns to the beginning. Lay out bars in printed order, then enter each hand and inner voice separately. Check written bars and unfolded playback order independently.
3. **Reuse verified patterns.** Reuse entry logic for repeated rhythms and accompaniments. Check bass notes, inversions, accidentals, voice crossings and phrase endings on every occurrence. Regenerate affected bars after changing shared logic. Leave unclear notes flagged instead of guessing from similar passages.
4. **Keep a reviewable first draft.** List any reference material already seen. Save the draft and digest before consulting MIDI from the same edition or comparing other editions. Check each voice’s duration bar by bar, engrave the score again and compare with the images. Record corrections, editorial choices and uncertainties. The [Chopin review log](../../../artifacts/repertoire/chopin-visual/proof.json) links pages and bars to file hashes and engraving results.

### Optional optical music recognition

Skip recognition when the request specifies direct visual transcription. Otherwise, try a representative difficult page and compare staves, voices, barlines and durations. If the tool repeatedly assigns the wrong voices, misses notes or overfills bars, save the problem page and explanation and transcribe by eye. Retry a failed source only when the scan quality or recognition conditions have improved.

This example uses the [A4 PDF](https://www.mutopiaproject.org/ftp/ChopinFF/O9/chopin_nocturne_op9_n2/chopin_nocturne_op9_n2-a4.pdf) of [Mutopia 1590](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=1590), engraved by Renato Biolcati Rinaldi under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The digital source provides a reference for comparison.

Install the [Audiveris CLI](https://audiveris.github.io/audiveris/_pages/guides/advanced/cli/) and run the commands below from the repository root with the PDF available locally and the development server listening on port 5173. For another piece, copy [op9-2.json](op9-2.json) and describe the actual edition. The tool checks fields, license labels and hashes. A maintainer still needs to review the score.

```sh
work="$(mktemp -d)"
python3 scripts/repertoire/omr.py /path/to/op9-2.pdf catalog/works/review/op9-2.json "$work/draft" --audiveris /path/to/Audiveris
uv run --no-project --with playwright python scripts/audit-catalog-files.py "$work/draft/draft.json" "$work/draft" --dev-origin http://127.0.0.1:5173 --engrave --output "$work/browser.json"
```

Keep the Audiveris project and unedited export in `raw/` for page-by-page corrections. Logs and projects may contain local paths, so keep them local. After editing, replace `--audiveris /path/to/Audiveris` with `--from-export "$work/draft/raw"` and choose a fresh output directory. The script creates an MXL draft and `draft.json` without publishing or changing catalogue status.

The [Audiveris 5.11.0 draft and report](../../../artifacts/repertoire/omr/) show 35, 36 and 26 bars in the three voices. Opuslin engraved the score and parsed 430 performed notes. The publisher’s MIDI contains 1,242. Keep this draft as a failure example. Repeats, ties and performance choices also affect counts, so their ratio cannot measure recognition accuracy.

The [full visual transcription of the same edition](../../../artifacts/repertoire/vision/README.md) records the first draft and corrections. Download the compressed MusicXML and three-page print score to review 25 timing differences involving grace notes and the notes before them.
