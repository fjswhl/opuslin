# Ravel *Miroirs* V. *La vallée des cloches*, M. 43 (`ravel-miroirs5-open`, Public Domain)

Standalone absolute-pitch **LilyPond 2.26.0** visual transcription of **Maurice Ravel** (d. 1937), *Miroirs*, M. 43, **V. *La vallée des cloches*** (`54` bars, `19` systems, `1,402` notes, `283.2s`, `0` ornaments, `0` issues). Kept separate from the `CC BY-NC-SA 4.0` DCML collection (`ravel-kozeluh-scarlatti-nc`), uniting inside `ravel-943caae4e052` (`镜 · M. 43`) to complete **5/5 *Miroirs***.

## Provenance & License

- **License:** **Public Domain** (Public Domain Mark 1.0, `https://creativecommons.org/publicdomain/mark/1.0/`; Ravel d. 1937, published 1906)
- **Primary source:** **E. Demets, Paris, 1906 first edition** (pp. 44–48, `54` bars, `19` systems) via [Wikimedia Commons (`File:IMSLP02693-Ravel-Miroirs_DemetsEd.pdf`)](https://commons.wikimedia.org/wiki/File:IMSLP02693-Ravel-Miroirs_DemetsEd.pdf)
- **Primary PDF SHA-256:** `b35f4ab3b8137440b14959b415dbb4870f08523aef62fda8c2c5b4c7d9b00fd7`
- **Secondary cross-check (post-`draft1.ly` only):** Wikimedia Commons `File:IMSLP01274-Miroirs.pdf` (Muzychna Ukraina reprint, SHA-256 prefix `092acc6b...`), consulted strictly after saving frozen `draft1.ly` (`76cb51ae80686694c8621b9913549c26aa1924388a909668cba7bad3a83c0ae1`) solely to confirm cautionary `(♮)` and sextuplet `6` marks.
- **Final `.ly` SHA-256:** `651ce3b45ea03bbc5c7a012e8817a857ee8aa84b999e19e76b50c6a80a081323`

## Editorial Notes

- Maps the original 3-staff Demets layout faithfully onto a 2-staff `\new PianoStaff` without dropping, transposing, or altering pitches.
- Preserves all key-signature transitions (`4# → 0 → 5♭ → 5# → 4#`), time-signature changes, double-sharps, laissez-vibrer ties, rolled grace bell chords, dynamics, French expressions, and `m.d.`/`m.g.` cues.
- **`m. 6`:** floating `(♮)` printed above `F5` (`<cs'' fs''>` retained).
- **`m. 31` RH v1 beat 6.5:** confirmed `<a a'>8` octave on local black-line pixel ruler (`adj_m31_top.png`) during independent sign-off (`#168`).
- **`mm. 46–47`:** `<c' f'>4->` retains the courtesy `♮` reading established explicitly in `m. 45`.

## Verification

- **Strict check report:** `artifacts/repertoire/ravel-miroirs5-open/checks-strict.jsonl` (exit `0`, `1,402` notes, `283.2s`, `0` ornaments, `0` issues).
- **Visual verification:** LilyPond 2.26.0 WASM (`out_v3_final/score-1..5.png`, `0` errors / `0` warnings), independently verified against Demets 1906 pp. 44–48 (`#168`).
