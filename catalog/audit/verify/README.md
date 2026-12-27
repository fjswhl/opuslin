# Verifying a group of works

Run from the repository root with Node 24, installed project dependencies, Python 3.11 or later, Playwright, mido and Google Chrome. Set `batch` to a report directory with an inventory and a compilation record. Use the code revision named in the publication record to reproduce the result. A later deployment can change search indexes, collection order and audio even if a score file stays the same.

## Sources and engraving

Start the development server in another terminal with `npm run dev -- --host 127.0.0.1 --port 5198`. Preparation checks the repository editions first and retrieves missing files by digest. Use a fresh working directory.

```sh
batch=artifacts/repertoire/keyboard-fifteen
verify=artifacts/repertoire/verify
work=$(mktemp -d)
origin=https://opuslin.uk
dev=http://127.0.0.1:5198
python "$verify/check.py" "$batch"
python "$verify/prepare.py" "$batch" "$work"
find "$work/release" -type f -print0 | xargs -0 node scripts/repertoire/check.mjs --strict-ornaments -- > "$work/strict.jsonl"
if python -c 'import json,sys;sys.exit(not json.load(open(sys.argv[1]))["scores"])' "$work/xml-all.json"
then
  python scripts/audit-catalog-files.py "$work/xml-all.json" "$work/release" --dev-origin "$dev" --engrave --output "$work/xml.json"
else
  printf '{}\n' > "$work/xml.json"
fi
if python -c 'import json,sys;sys.exit(not json.load(open(sys.argv[1]))["scores"])' "$work/ly-all.json"
then
  python scripts/audit-lilypond.py "$work/release" "$work/ly-all.json" --dev-origin "$dev" --workers 1 --output "$work/ly.jsonl"
else
  : > "$work/ly.jsonl"
fi
python "$verify/check.py" "$batch" imports "$work/strict.jsonl" "$work/xml.json" "$work/ly.jsonl"
```

## Work pages, catalogue, queue and downloads

The browser compares the deployed indexes with the checkout. Album checks wait for sound, follow a note, seek near the end and check each transition. The export pass starts each performance and pauses to save the two MIDI files. The comparison allows the duration of a trill to affect its number of repetitions.

```sh
python "$verify/browse.py" "$batch" "$origin" "$work/views"
python "$verify/library.py" "$batch" "$origin" "$work/library"
python "$verify/albums.py" "$batch" "$origin" "$work/player"
python "$verify/check.py" "$batch" library "$work/library" "$work/library.json"
python "$verify/check.py" "$batch" playback "$work/player" "$work/views" "$work/production.json"
python "$verify/through.py" --exports-only "$batch" "$origin" "$work/exports"
python "$verify/check.py" "$batch" exports "$work/exports" "$work/exports.json"
node "$verify/compare-exports.mjs" "$batch" "$work/release" "$work/exports.json"
```

## Continuous playback

Pass every score ID to include retained scores. Without IDs the player selects the new and revised files. Each run uses the normal playback clock. Chrome observes the note commands, output level and highlighted bars, waits for playback to end, and compares the pitches with the performance MIDI. These observations cannot establish how a human listener would judge timing, phrasing or balance.

```sh
tail -n +2 "$batch/catalogue.tsv" | cut -f7 | xargs python "$verify/through.py" "$batch" "$origin" "$work/through"
python "$verify/check.py" "$batch" through "$work/through" "$work/through.json"
node "$verify/compare-exports.mjs" "$batch" "$work/release" "$work/through.json"
```
