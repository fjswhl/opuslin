---
name: pianora-repertoire
description: Find gaps in the Opuslin piano catalogue, resume work on pieces or complete sets, prepare MusicXML from open digital or printed scores and review LilyPond. Use for planned repertoire additions, visual transcription, coverage audits and batch verification.
---

# Expand the Opuslin repertoire

From the repository root, read the [repertoire plan](../../../catalog/REPERTOIRE.md) and [progress log](../../../catalog/works/review/progress.tsv). For questions about gaps or progress, use read-only queries. Start with the existing snapshot and expand the preview as needed.

```sh
npm run scores:next
npm run --silent scores:next -- --limit 12 --json
```

## Define the scope

- For a general request to continue the plan, resume two tasks by default, prioritizing work already in progress. If the user specifies pieces, a quantity, a composer or a complete set, finish that scope. `--limit` controls only the preview. For sets, verify track order and the total number of positions first. Check complete scores, aliases, other editions and existing mappings. Fix links where possible to avoid duplicate engraving.
- Follow the [batch workflow](../../../catalog/REPERTOIRE.md#batch-workflow). List task keys, positions and editions together. Use `2799:12` for a movement, `page:7743` for a candidate page and `series:beethoven-sonatas` for a series audit. Read the last row for each key and register the task before changing the catalogue. After an interruption, compare local files, published objects and reports and resume at the first unfinished step.
- Default to original classical works for solo piano. Deliver MusicXML (including MXL) or self-contained `.ly` files. Do not count arrangements, excerpts, other instrumentations or private files towards this scope. For blocked items, record the editions checked, reasons and conditions for resuming. Continue with the other pieces.

## Gather sources together and review each piece

1. Check [candidate attachments](../../../catalog/works/README.md#editable-scores-and-licenses) before looking for [open sources](../../../catalog/REPERTOIRE.md#find-free-score-sources). Group downloads and page rendering by source edition. Reuse verified files. Record instrumentation, completeness, engraver, attribution, license link, original and final SHA-256 hashes and changes for every edition.
2. Independent pieces can be sourced, transcribed and checked in parallel in separate working directories. Merge mappings and progress at the end. Follow the user’s requested recognition method. For PDF-only sources, [read both staves visually](../../../catalog/works/review/README.md#read-the-score-one-system-at-a-time). Save the first draft before comparing other editions or same-edition MIDI. Document references already seen. Switch to direct visual transcription if recognition repeatedly misassigns voices or overfills bars.
3. During edits, pass multiple scores to the [incremental checker](scripts/check_batch.py) in one call. Create the working directory once and reuse its cache. The example only reads repository samples. Substitute the current batch paths.

```sh
work="$(mktemp -d)"
python3 .agents/skills/pianora-repertoire/scripts/check_batch.py --cache "$work/checks" \
  catalog/editions/chopin-solo/*.mxl > "$work/review.jsonl"
```

4. Follow the [local review procedure](../../../catalog/REPERTOIRE.md#check-scores-locally) for voice durations, pickups, repeats, ties, ornaments and engraving layout hygiene. Check the exit status, `ornamentCheck.issues` and `layoutCheck.issues` (no extreme/hidden rest `display-octave`, cross-voice wedge stop-before-start, off-page playback tempo clutter, stacked/unclosed `octave-shift`s, or stray placeholder words), and listen to doubtful passages. For one file, add `--expect-ornaments N` or `--reference same-edition.mid` to `npm run scores:check -- <file>` when the count or reference is available. Re-engrave and compare every system. Fingerprints and successful playback alone cannot establish note accuracy.

## Verify and hand over the batch

- Save local progress in groups. By default, run the [release checks](../../../catalog/REPERTOIRE.md#release-checks) together. At the end, run `npm run --silent scores:check -- --strict-ornaments --strict-layout <score-files...>` on the whole batch, rebuild affected indexes together and verify the real player. Seek to difficult passages and endings. Wait for complete playback only when needed, for example to check long-term drift. Split delivery if the user requests stages, capacity is limited or some items remain blocked. Keep failed scores local.
- Publish only within existing authorization. For public scores, read back R2 objects and verify their hashes before writing D1. Check the actual deployment and the main site. On failure, identify the affected scope and reuse unaffected evidence. This skill grants no production write permissions.
- Keep reproducible commands, reports and key screenshots. Append evidence and next steps for every task key and rerun `npm run scores:next`. Report new works and editions, completed positions and albums, mapping-only changes, outstanding reviews and blocked items separately. Distinguish local completion, pushed changes and playable results on the live site.
