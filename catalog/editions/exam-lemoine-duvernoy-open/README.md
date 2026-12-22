# Lemoine Op. 37 (50/50 Complete) & Duvernoy Op. 176 (25/25 Complete) — Open CC0 1.0 Visual Transcriptions

These 24 newly engraved LilyPond 2.26.0 piano study editions are released under **CC0 1.0 Universal** (`https://creativecommons.org/publicdomain/zero/1.0/`).

## Contents & Public-Domain Sources

1. **Henry Lemoine · *50 Études enfantines*, Op. 37 (`15` newly transcribed studies: Nos. 3, 8, 9, 10, 11, 13, 20, 23, 24, 31, 37, 41, 46, 47, 48 → completes `50/50` in `lemoine-8d3ea85ec06a`, IMSLP page `40483`):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading from:
     - *Études enfantines pour piano, Op. 37*, B. F. Wood Edition No. 54 (Boston, 1896), rev. John A. Preston, Internet Archive [`etudesenfantines00lemo1`](https://archive.org/details/etudesenfantines00lemo1), PDF SHA-256 `65ba63a4dca38a55d3bdd477b126aec71b51ac1fe414f072f50390a7a42e4bd3` (Public Domain).
     - *Études enfantines for the pianoforte, Op. 37*, G. Schirmer (New York, 1893), Internet Archive [`etudesenfantines37lemo`](https://archive.org/details/etudesenfantines37lemo), PDF SHA-256 `fc79998a49a39dead8bc4a185d477c71a0561a9a2ab642718935eb7bd53d43e2` (Public Domain, used to complete No. 48 through its final bar and D.C. al Fine).
   - Unites seamlessly with the 35 existing open PDMX CC0 studies (`pdmx_*`) into canonical album `lemoine-8d3ea85ec06a` (50/50 complete, zero duplicate tracks).

2. **Jean-Baptiste Duvernoy · *École primaire*, Op. 176 (`9` newly transcribed studies: Nos. 12, 14, 17, 20, 21, 22, 23, 24, 25 → completes `25/25` in `duvernoy-5ddff0070ec5`, IMSLP page `227024`):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading from *École primaire: Twenty-five Elementary Studies, Op. 176*, G. Schirmer's Library of Musical Classics Vol. 50 (New York, 1895), Internet Archive [`coleprimaireelem176duve`](https://archive.org/details/coleprimaireelem176duve), PDF SHA-256 `38c973a6d863ade0cee1b57043e44706b3ed19ff247ed9bbd16b8334ef9d7051` (Public Domain).
   - Unites seamlessly with the 16 existing open `lib_*` studies into canonical album `duvernoy-5ddff0070ec5` (25/25 complete, zero duplicate tracks).

## Engraving & Verification Notes

- All 24 files use LilyPond `2.26.0` absolute-pitch mode, explicit barchecks (`|`) on every measure, `\new PianoStaff`, full dynamics/slurs/ties/articulations/clef changes, and both `\layout {}` and `\unfoldRepeats ... \midi { \tempo ... }` blocks (using `\repeat segno 2 { ... \volta 2 \fine \volta 1 { ... } }` for all `D.C. al Fine` studies).
- Every file passes uncached `node scripts/repertoire/check.mjs --strict-ornaments` with exit code `0`, zero errors, zero compiler warnings, zero ornament issues, and unique `pitchHash` fingerprints.
