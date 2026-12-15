# Three posthumous works by Chopin

2026-12-13 · [Restore manifest](../../../catalog/collections/chopin-posthumous.json) · [Bars and voices](rhythm.json) · [Note fingerprints](events.jsonl) · [Browser engraving](engraved.json) · [Local playback](local.json)

All three solo MXL files are unchanged Noctave originals under the CC0 1.0 declarations on the edition pages and in the files. We compared the grand staff, system breaks, pickups, changes of metre, tuplets, beginnings, endings and cadences against the accompanying PDFs. MusicXML durations were summed by voice, accounting for backups, forward movements, chords and ties. Bar counts include pickups. Tied continuations add no new attacks.

| Edition and source | Work page | Bars | Upper + lower staff attacks | Review focus |
| --- | --- | ---: | ---: | --- |
| [Nocturne in C-sharp minor](https://noctavepiano.com/en/sheet-music/chopin-nocturne-b49/) | [B. 49](https://opuslin.uk/#works/3848) | 64 | 381 + 449 | Metre changes in bars 32, 33 and 44, tuplets in 57–60 and final pedal markings. Inner voices enter or end partway through bars 11, 13, 42, 46 and 61–63. |
| [Nocturne in C minor](https://noctavepiano.com/en/sheet-music/chopin-nocturne-b108/) | [B. 108](https://opuslin.uk/#works/41792) | 45 | 404 + 424 | A one-beat pickup in bar 0 followed by 44 full bars. The final bar has an 11-against-7 tuplet and a left-hand arpeggio. |
| [Waltz in A minor](https://noctavepiano.com/en/sheet-music/chopin-valse-b150/) | [B. 150](https://opuslin.uk/#works/113759) | 81 | 392 + 528 | A one-beat pickup in bar 0 followed by 80 full bars. Sections follow the printed score without added repeats. Listed separately from the Morgan Library’s shorter manuscript. |

This batch used no same-edition MIDI. Engraving checks covered seven pages. Player spot checks covered startup, seeking, endings, the transition between nocturnes and harmony tracking in the waltz. They did not compare the performance note by note. The player shrinks a title or copyright line only when it is too wide, as on the [first page in C-sharp minor](title.png). When the final note reaches or crosses the last barline, the engraver widens the layout once. Score following uses the updated coordinates.

The [nocturne inventory](../../../catalog/works/coverage.csv) follows Opp. 9, 15, 27, 32, 37, 48, 55, 62, Op. 72 No. 1, B. 49 and B. 108. The public catalogue covers 19 positions. The bundled Op. 9 Nos. 1 and 2 bring the total to 21. The heading in `mutopia_486` confirms Op. 27 No. 2. Only Nocturnes Nos. 20 and 21 and the waltz were new in this batch.

## Reproduce the checks

Start the development server from the repository root. These commands restore all three files, check hashes and attacks, engrave in Chrome and verify search, continuous playback, mobile touch, harmony and score downloads through the live work catalogue.

```sh
work="$(mktemp -d)"
manifest=catalog/collections/chopin-posthumous.json
python3 scripts/restore-collection.py "$manifest" "$work"
npm run --silent scores:check -- "$work"/noctave/*.mxl > "$work/events.jsonl"
diff artifacts/repertoire/chopin/events.jsonl "$work/events.jsonl"
uv run --no-project --with playwright python scripts/audit-catalog-files.py "$manifest" "$work" --engrave --output "$work/engraved.json"
uv run --no-project --with playwright python scripts/verify-chopin.py https://opuslin.uk "$work/browser"
```

## Production verification and score following

After the [upload and read-back job](https://github.com/fjswhl/opuslin/actions/runs/49116967041) verified all three originals, we compared local and Actions SQL byte for byte. D1 recorded three file writes and three score writes, with catalogue numbers 2825, 2826 and 2827. After the [initial deployment](https://github.com/fjswhl/opuslin/actions/runs/49116966214), the [production index](deployed-index.json) listed 65 Chopin albums, 175 public editions and two bundled editions.

The [live report](production.json) covers original file digests, work searches, [continuous playback of both nocturnes](nocturnes.png), seeking and endings. The [mobile waltz view](b150.png) uses Chrome touch emulation. In the Studio, [harmony labels](harmony.png) around 1, 37 and 90 seconds matched the highlighted chords.

The initial deployment clipped a high note in bar 64 of the C-sharp minor nocturne in the two-system view. The corrected viewport uses the top of the system and the positions of neighbouring systems, with full-page harmony handled separately. A local build using production scores verified [bars 58–64 in C-sharp minor](b49.png) and [the C minor ending](b108.png). A [seven-page bounds check](noteheads.json) compared Chrome’s glyph bounds with the vertical viewport of each system. All noteheads fit across 36 systems. Graphical counts include tied continuations, rests and other objects, so they are separate from playback attack counts.
