# Schubert *Piano Sonata No. 21 in B-flat major, D. 960*, III. *Scherzo & Trio* (`schubert-d960-cc-by-sa`, `CC BY-SA 3.0`)

Standalone absolute-pitch **LilyPond 2.26.0** visual transcription of **Franz Schubert** (d. 1828), *Sonate in B, D. 960*, **III. *Scherzo: Allegro vivace con delicatezza* & Trio** (`215` written / `315` unfolded bars, `3,142` notes, `235s`, `0` ornaments, `0` issues).

## Provenance & License

- **License:** **CC BY-SA 3.0** (`https://creativecommons.org/licenses/by-sa/3.0/`)
- **Source typeset:** **Karl Paulsson (b. 1936), 2011** (IMSLP typeset mirrored via Internet Archive to [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Piano_Sonata,_D.960_(IA_imslp-sonata-d960-schubert-franz).pdf); PDF pp. 31–36 / printed pp. 30–35). *Note: the IA/Commons mirror mislabels this PDF as "Public domain"; Opuslin credits Karl Paulsson (2011) and distributes this transcription under CC BY-SA 3.0.*
- **Source PDF:** `https://upload.wikimedia.org/wikipedia/commons/7/71/Piano_Sonata%2C_D.960_%28IA_imslp-sonata-d960-schubert-franz%29.pdf`
- **Source PDF SHA-256:** `33e565d8f8aa92cd73356bdf26dbab3b4eff33b1d862df5273b566270956a6f1`
- **Final `.ly` SHA-256:** `f2dc8a9b2ed15da857e7c5dbd5a3fe8c51ae4b56173ead070c1d01e16d6330b2`

## Editorial Notes (Faithful to Karl Paulsson 2011 Source)

- Source uses continuous bar numbering (`496–586` Scherzo I, `1–30` Trio, `31–124` written-out Da Capo + Coda) and writes `q = 240` (encoded as `\tempo 4 = 240`).
- **No `:||` at `m. 511`** (end of Scherzo A), only `||:` at `m. 512` with 1st ending `m. 585` `:||` and 2nd ending `m. 586` — transcribed faithfully as printed in the source.
- **`m. 502` LH (and DC `m. 37` LH):** source prints a stray courtesy `(♮)` at E4 height; pitches are `<c' ees'>8 f'` (F7/C harmony).
- **Trio `m. 3` LH beat 2:** prints `A2` without a natural (`aes,` under RH `<a c' f'>`), preserved as printed.
- **Trio `m. 21` beat 3 → `m. 22` beat 1 RH:** ties `A4` (`a'`, natural carried from `m. 21` beat 1 without courtesy accidental across the system break).
- **`m. 551–552` LH (and DC `m. 177–178`):** verified `<cis' e'>4 a a` (A major) on 800-DPI ruler crops during independent verification (`#146` / `#148`).
- **Coda `mm. 121–124` LH:** remains in treble clef (`<f' bes'>`, `<d' f' bes'>`, `<bes f' bes'>`). Courtesy `2/4` and trailing bass-clef cues after `m. 124` are omitted for standalone movement III.

## Verification

- **Strict check report:** `artifacts/repertoire/schubert-d960-cc-by-sa/checks-strict.jsonl` (exit `0`, `3,142` notes, `235s`, `0` ornaments, `0` issues).
- **Visual verification:** LilyPond 2.26.0 WASM (`v7_svg/` & `v7_png/`, `0` errors / `0` warnings), independently verified against PDF pp. 31–36 (`#146`).
