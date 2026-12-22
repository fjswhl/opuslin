# Concert Masterpieces IV Open Batch (CC0 1.0) — Burgmüller *12 Études brillantes et mélodiques*, Op. 105 (12/12 Complete) & Schumann *Papillons*, Op. 2 (12/12 Complete)

All 24 solo piano editions in this batch are released under **CC0 1.0 Universal** (`https://creativecommons.org/publicdomain/zero/1.0/`).

## Contents & Public-Domain Sources

1. **Friedrich Burgmüller · *12 Études brillantes et mélodiques*, Op. 105 (`12/12` complete, IMSLP page `23567`):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading in LilyPond `2.26.0` from the Public Domain IMSLP individual editions (`Op_105_01.pdf`–`Op_105_12.pdf`), Internet Archive [`imslp-tudes-op105-burgmller-friedrich`](https://archive.org/details/imslp-tudes-op105-burgmller-friedrich). Completes the unified **Burgmüller Etude Trilogy** (`Op. 100` 25/25 + `Op. 109` 18/18 + `Op. 105` 12/12 = `55/55`, linked in cycle `burgmuller-etudes`).
   - Source note: No. 9 *Allegrezza* follows the printed tempo marking `Allegretto non troppo ♩ = 88`; No. 10 *Les larmes* mm. 13 & 47 preserve the printed `<ges' ais'>` chord.
2. **Robert Schumann · *Papillons*, Op. 2 (`12/12` complete, IMSLP page `2829`):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading in LilyPond `2.26.0` from the Public Domain 1900 Augener's Edition No. 6220 (London, rev. O. Thümer, pp. 2–17), Internet Archive [`31761061932158`](https://archive.org/details/31761061932158), PDF SHA-256 `711d745f76912da0529ba7744460587381d7fbdeb7790aa1f42591dec48cff87`.
   - Includes the *Introduzione* attached to No. 1 and the complete *Finale* (No. 12) with *Großvatertanz*, returning No. 1 theme counterpoint, six `a''` clock chimes, and fading `A7` arpeggio pedal release.

## Verification

- All 24 LilyPond `2.26.0` scores use strict absolute-pitch mode, explicit barchecks (`|`) on every measure, `\new PianoStaff`, Unix LF line endings, balanced `\sustainOn`/`\sustainOff` pedals, and both `\layout {}` and `\unfoldRepeats ... \midi { \tempo ... }` blocks.
- All 24/24 files pass uncached `node scripts/repertoire/check.mjs --strict-ornaments` with exit code `0`, zero errors, zero ornament issues, and 24/24 unique `pitchHash` fingerprints.
