# VirtuosoNet and score ornament regression checks

[Desktop keyboard controls](library-controls.png) · [Touch controls](xml-controls.png) · [Browser export digests](results.json) · [Six ornament samples](note-ons.json) · [Same-edition MIDI comparison](reference.jsonl)

Chrome ran against a local production preview at a desktop width of 1,280 pixels and a simulated touch width of 390 pixels. Bar numbering starts with the first full bar after the pickup.

- The [library edition](../../../catalog/works/editions/chopin_op9_2.ly) of Chopin’s Nocturne in E-flat major, Op. 9 No. 2 has 1,243 written attacks. Reading graphical symbols attached to notes raised the recognized ornament count from 9 to 11. With VirtuosoNet seed 42, the single C in bar 2 became D-flat, C, B, C. The single F in bar 15 became 12 alternating F and G attacks. The full export went from 1,279 to 1,293 attacks. Tempo, seed and style affect the count.
- Opening the same piece from Works produced 1,306 attacks in original-score playback on both the first run and a cached reload. The key remained E-flat major and export digests matched. The precompiled Aria from Bach’s BWV 988 retained both harpsichord tracks and went from 418 to 482 attacks.
- An independent check of bars 13 and 21 using the [MusicXML transcription](../vision/README.md) confirmed successive attacks on G, B-flat and E-flat in the original-score performance. The [same-edition comparison](../../../catalog/REPERTOIRE.md#check-scores-locally) covered 1,242 attacks before ornament expansion. Of these, 1,234 matched pitch and onset and 1,221 also matched duration. There were 21 remaining duration or onset differences.
- The browser check adjusted seven controls individually, exported each result and verified that playback continued. The **Crisp** preset produced identical MIDI when chosen before generation or applied in the Studio. Resetting the performance restored the original bytes. Saving, refreshing and reopening the adjusted take also preserved the bytes.
- Additional checks covered LilyPond, MusicXML, trills with specified beat counts, Bach BWV 772 and BWV 988 and the first movement of Mozart’s K. 545. Each case exported the original score, AI performance and version with arpeggios restored.

## Reproduce the checks

Prepare the runtime assets and Chrome. From the repository root, run `npm run typecheck && npm run build`, then start `npm run preview -- --port 4898 --strictPort` in another terminal. Works requires access to the catalogue API.

```sh
out="$(mktemp -d)"
uv run --no-project --with playwright --with mido python scripts/verify-virtuoso-style.py http://127.0.0.1:4898 "$out"
uv run --no-project --with playwright --with mido python scripts/verify-ornaments.py --url http://127.0.0.1:4898 --output "$out/regression" --model virtuosonet
npm run --silent scores:check -- --expect-ornaments 11 catalog/works/editions/chopin_op9_2.ly
```

MIDI digests compare operations within a single run. Other browsers or compute backends may produce numerical differences. Rules estimate historical style and melodic placement for ornaments, with explicit markings taking priority. Custom glyphs, very short principal notes and crossing voices still need visual and listening review.
