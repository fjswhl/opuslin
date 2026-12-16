# Opuslin piano work catalogue

**Sources captured 2026-12-13 · Scores matched 2026-12-16** · [Priority sets and gaps](coverage.csv) · [Editable score candidates](candidates.csv) · [Existing score matches](pianora.csv) · [Categories](categories.tsv) · [Sources and checksums](sources.json)

Use this reference catalogue to find a work’s movements, potential sources and existing Opuslin editions. It is maintained separately from the [public score library](../README.md). Attachment leads and unreviewed recognition drafts stay out of the player.

## Find works in Opuslin

Open [Works](https://opuslin.uk/#works). The Chinese query `月光` (moonlight) distinguishes Beethoven’s sonata from the third piece in Debussy’s suite. `Chopin Op.9/2` finds the second nocturne. `肖邦第20夜曲` (Chopin’s twentieth nocturne) finds the Nocturne in C-sharp minor, B. 49. Work URLs use IMSLP page IDs, such as [`#works/2312`](https://opuslin.uk/#works/2312). Discover downloads the catalogue index on the first search.

The application index contains 73,877 pages. Of those, 1,094 can open 2,291 associated editions. Title-only matches and ambiguous page matches remain unavailable for playback. Instrumentation tags describe the reference page and can include arrangements. Check the source for the instrumentation of a specific edition.

| Availability | Meaning |
| --- | --- |
| All parts available | Every mapped position has a score. Multiple editions count once per position. |
| Partial | The movement order is known and the page lists missing positions. |
| Playable | The page links to a score. A complete edition can include movement entry points in one file. |
| No score yet | The page has work details, movements and sources but no reliable score match. |

The score matching table below counts public editions. The [first five bundled editions](editions/manifest.json) do not affect remote library API counts. The [remaining gaps](review/gaps.csv) and [review queue](review/queue.csv) reflect additions. See the [review guide](review/README.md) for the workflow. The [browser and music checks](../../artifacts/repertoire/README.md) describe the tested scope and outstanding attack differences in two Chopin nocturnes.

[Ravel’s three complete scores](../../artifacts/repertoire/ravel-volumes/README.md) have twelve movement entry points. For example, [Le Gibet](https://opuslin.uk/#works/2576?part=2) opens within Gaspard de la nuit. Each volume keeps its existing album track and score ID. [Movement cues](movement-cues.json) use seconds in the written score after repeats, including initial rests. When an edition changes, verify the sequence and first chord of every movement, then update its timings and file digest together.

## Browse albums

[Mendelssohn’s 48 Songs Without Words](../../artifacts/repertoire/songs-without-words/README.md) form a single cycle in eight books. The first book also recognizes the old one-piece album for No. 5. Six earlier track numbers now point to different positions. New links from search use the score ID to identify the selected piece in each book. Existing links still open the same music.

Browse [Albums](https://opuslin.uk/#albums) to see collections with available scores. Open the corresponding album from Discover search results, a collection in the library, work details or the score view. Each album has its own address, such as [Chopin’s Nocturnes, Op. 9](https://opuslin.uk/#albums/chopin-nocturnes-op-9).

The [album generator](../../scripts/repertoire/albums.py) groups 3,119 classical editions into 867 albums by 226 composers using composer and collection names. Currently 432 albums contain only one edition. Albums follow the grouping in source manifests, independently of commercial recording releases.

Of 157 source albums with track-by-track mappings, 153 have a score for every position. Ellmenreich Op. 14, Oesten Op. 202 and Grieg Op. 65 each lack five pieces. Rubinstein Op. 3 lacks the second melody. Those four albums fall outside the current priority series. These albums support switching editions of a piece when alternatives exist. **Play in order** uses the chosen edition and skips gaps. Other groups sort available scores naturally by identifiable numbers and titles, with no claim of completeness.

Beethoven’s 32 piano sonatas list 102 movements. Nos. 16, 21, 24, 30 and 31 also offer **Play complete score**. Sequential playback uses the individual movements. The [position table](positions.tsv) uses integers for movements and `whole` for verified complete scores. Use `excerpt` for an independently playable fragment. An excerpt never satisfies a missing movement. Aliases preserve the old groups for Nos. 24 and 32. The [movement inventory](../../artifacts/repertoire/beethoven-sonatas/catalogue.tsv) links the original and new editions.

[Mozart’s 18 sonatas](https://opuslin.uk/#albums/mozart-sonatas), [Schubert’s eight impromptus](https://opuslin.uk/#albums/schubert-impromptus) and [Rachmaninoff’s 24 preludes](https://opuslin.uk/#albums/rachmaninoff-preludes) each have a combined playback list. Search for a set or follow its link from a member album. The [cycle definitions](../../scripts/repertoire/cycles.py) reuse positions in the original albums. Each score still has one home album and counts once on the composer page.

K. 282 combines the two minuets in the second movement. K. 331 plays the full variations first and offers **Play theme excerpt** separately. K. 494 closes K. 533. Rachmaninoff’s prelude sequence starts at Op. 3 No. 2 and continues with Opp. 23 and 32. The complete [Op. 3 anthology](https://opuslin.uk/#works/5664) lists all five pieces in order. Coverage counts each of these positions once. Only No. 2 enters the combined prelude queue.

[Dussek’s six easy sonatas](https://opuslin.uk/#albums/dussek-2d4f879adf98) have twelve positions. The variation movements each include their own theme. The [keyboard inventory and edition comparisons](../../artifacts/repertoire/keyboard-cabinet/README.md) also cover a fantasia by C. P. E. Bach, Reicha’s palindrome and five retained editions.

[Roncal’s twenty cuecas](https://opuslin.uk/#albums/roncal-538798dc7c63) follow the Buenos Aires print. Four individual work pages reuse the first four scores. [Florence Price’s four sketches](https://opuslin.uk/#albums/price-8d28f2e7234f) follow the early version. The [Joplin inventory](../../artifacts/repertoire/ragtime/README.md) and [American piano dances](../../artifacts/repertoire/piano-dances/README.md) group independent works. Only numbered cycles contribute to the additional 36 tracked positions.

The [two children’s albums](../../artifacts/repertoire/childrens-albums/catalogue.tsv) have 67 numbered pieces. [Schumann’s Op. 68](https://opuslin.uk/#albums/schumann-42bc68e59a3a) follows the 43 pieces of the main cycle. Its [work page](https://opuslin.uk/#works/2707) keeps 30 supplementary items in a separate section. [Tchaikovsky’s Op. 39](https://opuslin.uk/#albums/tchaikovsky-605f5804b2a8) follows the 24 pieces in published order.

The [keyboard inventory](../../artifacts/repertoire/keyboard-fifteen/catalogue.tsv) maps 62 editions to 61 positions on 15 pages. Fourteen albums gained complete track lists. In [Bach’s second English Suite](https://opuslin.uk/#albums/bach-d046ce7bd4b7), use the edition menu on track 4 to choose the ornamented Sarabande. Both readings occupy one track. [Mozart’s Allegro K. 626b/16](https://opuslin.uk/#works/1081363) has a dedicated page and keeps its place in a mixed album.

The [twenty-album inventory](../../artifacts/repertoire/twenty-albums/catalogue.tsv) adds 200 verified positions. Each invention and sinfonia belongs to its own volume as well as the combined work page. [Bach’s Goldberg Variations](https://opuslin.uk/#albums/bach-goldberg) have 31 positions. Sequential playback returns to the Aria after Variation 30 and stops. The return uses the existing score and adds no catalogue position. [Pictures at an Exhibition](https://opuslin.uk/#albums/mussorgsky-bec9d62b161e) has sixteen tracks, including the five Promenades and *Cum mortuis*. Clementi’s six Op. 36 sonatinas have seventeen movements in all.

A complete album can cover part of a larger work page. Liszt’s *Consolations*, S. 172, cover positions 7–12 of [the shared page](https://opuslin.uk/#works/2592). The early S. 171a remains unfilled. Satie’s first three *Gnossiennes* form a set, with Nos. 4–6 still open on [the work page](https://opuslin.uk/#works/7506). Rachmaninoff’s Piano Sonata No. 2 uses the 1931 revision.

The [nine-album inventory](../../artifacts/repertoire/romantic-nine/catalogue.tsv) records the edition at each of 49 positions. It includes the chronological sequence of *The Seasons*, all six *Moments musicaux*, D. 780, and Brahms’s six pieces, Op. 118. These three sets reuse all 24 existing scores.

### Album covers

Each cover uses the first edition of the first playable track. The score reader sorts notes by onset, taking the highest pitch when several notes start together. It retains the MIDI pitches of the first 12 attacks and the interval to the following attack. Intervals are rounded to sixteenth notes and clamped to 1–16. The result suggests the opening’s contour and density. It cannot reconstruct the melody or identify the principal voice.

[Cover data](openings.json) is keyed by album ID. Pitch and onset spacing affect the size and position of lines, leaves and geometric shapes. The album ID adds variation even when two pieces open identically. The initial featured works have assigned subjects and palettes. Other covers avoid combinations already in use and preserve published compositions, colours and formats. Discover bundles only [covers for the featured tracks](sample-openings.json). The full data loads alongside the album index. A stable numeric seed generates a fallback pattern if data is missing or a download fails.

Ordinary builds use the committed data. After adding an album or replacing its opening edition, run `npm run catalog:works` and start the local app with `npm run dev`. In another terminal, run the command below from the repository root. It requires Chrome, uv and a local cache directory.

```sh
uv run --no-project --with playwright --with 'httpx[http2]' python scripts/index-album-openings.py \
  "${TMPDIR:-/tmp}/pianora-cover-scores" --dev-origin http://127.0.0.1:5173 --fetch
```

`--fetch` downloads only missing public editions from Opuslin and checks their SHA-256 hashes against the manifest. If the files have already been restored, use their root directory in place of the cache and omit `--fetch`. Read failures preserve existing cover data. The cache reuses results by file digest. Use an empty cache to recompute them after changing the score reader. Run the [browser cover checks](../../artifacts/album-art/README.md) before committing both updated JSON files.

## Choose a data source

| Question | Where to look | Snapshot |
| --- | --- | ---: |
| Where is a work listed? | Filter [work pages](works.csv.gz) by author, title, alias, catalogue number, key or instrumentation. | 73,877 pages |
| What does a collection contain? | Read [parts and sections](sections.csv.gz) by page ID and source order. | 103,064 rows |
| Which files merit review? | Find [attachments](files.csv.gz) by page ID, file group and item number within the group. | 277,818 rows |
| Is MusicXML or LilyPond available? | Start with [solo candidates](candidates.csv) with zero matches. | 296 pages, 304 attachments |
| Which sets should we complete first? | Filter [movement coverage](coverage.csv) by `未见单独谱目` (no separate score found). | 126 series, 1,008 positions, 3 missing from public manifests and [none missing](review/gaps.csv) after bundled editions |
| Which library scores may match a work? | Search [score matches](pianora.csv) by score ID, match method or page ID. | 2,347 of 3,114 entries have a single candidate page |

The sections table preserves source order. Entries may be movements, pieces in a suite, collection entries, editions or subsections. For pages without explicit entries, it keeps the original description without inventing titles. Attachments come only from score sections. The table retains each occurrence of a file in a different location.

### Scope and deduplication

The snapshot covers 65 public IMSLP categories including [piano solos](https://imslp.org/wiki/Category:For_piano), [solo arrangements](https://imslp.org/wiki/Category:For_piano_(arr)), one hand, four hands, two or more pianos, pedal piano and toy piano. It also lists early keyboards, harpsichord, clavichord and some piano and orchestra combinations. See [categories.tsv](categories.tsv) for the boundaries. Coverage of chamber music with piano, vocal accompaniment, unclassified instrumentation and works absent from IMSLP is incomplete. Contemporary works, teaching material, collections and uncertain attributions remain available for review.

| IMSLP category | Pages retrieved |
| --- | ---: |
| For piano | 54,906 |
| For piano (arr) | 8,723 |
| For piano 4 hands / For piano 4 hands (arr) | 2,045 / 2,831 |
| For 2 pianos / For 2 pianos (arr) | 516 / 1,486 |
| For keyboard / For harpsichord / For clavichord | 3,830 / 3,295 / 541 |
| For piano, orchestra / For piano, strings | 1,080 / 169 |

For 64 categories, the totals agree with independent API counts. The unusual category `For pianos (3), orchestra` reports one entry, but both the list and generator returned empty results. The discrepancy remains recorded. The standard `For 3 pianos, orchestra` category yielded both pages. IMSLP’s web cache and API can update at different times.

There are 80,478 category memberships and 5,324 pages in multiple categories. Records are merged by `page_id` using the latest observed `revision_id` while retaining every instrumentation. Solo originals and solo arrangements alone overlap on 320 pages. The catalogue contains 12,467 distinct attributions, including anonymous entries, collaborations and aliases. A page can represent a piece, cycle or anthology, and a single work may have several pages. **Page counts cannot establish the number of distinct works or the percentage covered by the library.**

### Editable scores and licenses

- Across all categories, 2,331 potential MusicXML or LilyPond attachments span 2,042 pages, including arrangements for other instruments. Indicators include extensions, archive names, attachment descriptions and notes on individual archives. XML labels and filenames provide preliminary evidence. The archives have yet to be unpacked. Unlabelled archives remain in the attachments table.
- In the original score sections of `For piano` pages, 248 pages have MusicXML leads, 70 have LilyPond leads and one has both. Of the 317 distinct pages, 296 have relevant attachments labelled public domain, CC0, CC BY or CC BY-SA. Of these, 187 have no Opuslin match and 109 have at least one candidate match. Another 49,494 pages have original-section PDFs that pass the same initial license filter. These may overlap the digital editions.
- Check each file group’s license separately. A PDF’s license does not automatically cover engraving files in another group. The priority list excludes noncommercial, no-derivatives and unlicensed files. Confirm the territory, edition, author, engraver, instrumentation, movements covered and redistribution terms before starting the [repertoire workflow](../REPERTOIRE.md).
- The complete-score group for [Chopin’s Nocturnes, Op. 9](https://imslp.org/wiki/Nocturnes,_Op.9_(Chopin,_Fr%C3%A9d%C3%A9ric)) lists a LilyPond attachment. Nos. 1 and 2 already have bundled scores. The LilyPond attachment for [Bach’s BWV 893](https://imslp.org/wiki/Prelude_and_Fugue_in_B_minor,_BWV_893_(Bach,_Johann_Sebastian)) covers the fugue. Two bundled editions of the prelude fill a single position. The relevant archive for [Beethoven’s *Appassionata*](https://imslp.org/wiki/Piano_Sonata_No.23,_Op.57_(Beethoven,_Ludwig_van)) covers the second movement and carries a noncommercial restriction.

### Match Opuslin editions

For a published score missing a translated title, first confirm the [work association](identifications.tsv) against the source. Add its ID, display titles and alternate search terms to [score-titles.json](../score-titles.json) and rebuild the index. The original title still determines album order. An edition can supply the work’s Chinese title only when it is the sole associated score and there are no listed movements. See [The Maiden’s Prayer](../../artifacts/repertoire/maidens-prayer/README.md) for the browser checks.

The counts use IDs, composers, titles, collections and paths from the [seed manifest](../seed/manifest.json) and [additional manifests](../collections/). They exclude original piano miniatures and popular piano arrangements. Verify production availability separately.

| Match method | Scores | Interpretation |
| --- | ---: | --- |
| Catalogue number | 1,565 | Match [composers](composers.tsv), then Op., BWV, K., S., D. or another catalogue number. A number can refer to a set. |
| Collection | 289 | [Collection-to-page mappings](collections.tsv) still require a movement check. |
| Individual | 432 | An [explicit score mapping](identifications.tsv) identifies the source work page. |
| Same title, review needed | 61 | The same composer and normalized title can still describe different works. |
| Multiple pages, review needed | 5 | Retain all candidate IDs. |
| Unresolved | 762 | No reliable number, composer mapping or corresponding page. |

The first four categories point to 1,125 distinct pages. A match establishes the associated work. The edition could still be an arrangement, an excerpt or music for other forces. For example, a piano arrangement of a symphony may link to the original symphony page. Priority series also use [movement order](positions.tsv), BWV numbers, titles and numbers within an opus. If the table says `未见单独谱目` (no separate score found), check titles and complete scores first. A complete score may include the movement.

## Offline queries and updates

The repository stores compressed CSV files and mappings. Generate the Excel workbook and SQLite database locally with Python 3.10 or later, SQLite with FTS5 and uv. Run these commands from the repository root. Only the first installation of the Excel dependencies needs network access.

```sh
python3 scripts/repertoire/match.py
python3 scripts/repertoire/coverage.py
python3 scripts/repertoire/database.py
uv run scripts/repertoire/workbook.py
uv run scripts/repertoire/verify.py
npm run catalog:works
```

Rebuild once per batch as part of the [release checks](../REPERTOIRE.md#release-checks). After editing `positions.tsv`, regenerate `coverage.csv` first. Leave generated tables untouched. If only the Chinese display titles, movement mappings in `web.py` or bundled edition manifest changed, run just `npm run catalog:works`. This verifies snapshot and edition SHA-256 hashes, movement order and assignments before generating `index.json.gz`, `albums.json` and both review tables. Keep the indexes and source tables together in builds.

Outputs in `catalog/works/exports/` include `Opuslin.xlsx`, `pianora.sqlite` and `verification.json`. Excel places solo pages in `钢琴独奏` (Piano solo) first and the rest in `扩展目录` (Extended catalogue). To find works across instrumentations, search the `全部分类` (All categories) column in both sheets or filter SQLite’s `membership` table. Run the examples with `sqlite3 -readonly catalog/works/exports/pianora.sqlite`. The Chinese names in the first two queries are Chopin and Schubert.

```sql
SELECT w.page_id, w.title, w.local_count, w.url
FROM search JOIN catalog w ON search.rowid = w.page_id
WHERE search MATCH '肖邦 AND nocturnes AND 9';

SELECT m.name, c.title, c.composer, c.url
FROM membership m JOIN catalog c USING(page_id)
WHERE m.name = 'For piano 4 hands' AND c.zh = '舒伯特';

SELECT composer, title, format_hint, license, url
FROM candidates WHERE local_count = 0 ORDER BY composer, title;

SELECT series, catalogue, position, section, note
FROM coverage LEFT JOIN review USING(page_id) WHERE score_ids = '';
```

Use a new cache directory for each source snapshot. Reuse it after an interruption. Follow [IMSLP’s access rules](https://imslp.org/robots.txt) and request category metadata sequentially at intervals of at least two seconds. The script fetches metadata only, leaving score and recording files untouched. Keep raw pages outside the repository.

```sh
cache="$(mktemp -d)"
python3 scripts/repertoire/fetch.py "$cache"
python3 scripts/repertoire/snapshot.py "$cache"
```

Repeat the offline commands above and inspect changes and unmatched records. Pass `--public <public-scores-array.json>` to `verify.py` to compare each entry with the public catalogue. The compressed CSV files preserve original fields. Import columns as text in spreadsheet software to avoid interpreting titles as formulas.

## Attribution

Opuslin extracted and cleaned public page data from [IMSLP contributors](https://imslp.org/), translated selected composer names and matched pages to public editions. The processed IMSLP catalogue data is shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Reconstruct page names from `title (composer)`. The works table records revision IDs and [sources.json](sources.json) records collection times. Scores, recordings and performances have separate rights. See the [IMSLP disclaimer](https://imslp.org/wiki/IMSLP:Disclaimer).
