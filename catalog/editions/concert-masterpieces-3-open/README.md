# Concert Masterpieces III Open Batch (CC0 1.0) — Burgmüller *18 Études de genre*, Op. 109 (18/18 Complete) & Schumann *Waldszenen*, Op. 82 (9/9 Complete)

All 26 solo piano editions in this batch are released under **CC0 1.0 Universal** (`https://creativecommons.org/publicdomain/zero/1.0/`).

## Contents & Public-Domain Sources

1. **Friedrich Burgmüller · *18 Études de genre*, Op. 109 (`17` new editions: Nos. 1–7 & 9–18 → `18/18` complete, IMSLP page `23569`, canonical album `burgmuller-a7a1f46bd002`):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading in LilyPond `2.26.0` from the Public Domain 1902 B. F. Wood Music Edition (Edition Wood, Books I–II, Pl. B.F.W. 1448-16 / 1449-18), Internet Archive [`18etudesdegenreo109burg`](https://archive.org/details/18etudesdegenreo109burg), PDF SHA-256 `15b0f13174509012465c412103828f3f8072c173e8eb46621d9cc42a3bb9b58b`. Unites seamlessly with the existing verified CC0 1.0 edition of No. 8 *Agitato* (`pdmx_402716`, E minor, 31 bars).
   - Editorial key correction: No. 1 *Confidence* is correctly labeled **A minor** (0 sharps/flats, ending on A minor triad; IMSLP's page subtitle lists C major).
2. **Robert Schumann · *Waldszenen* (Forest Scenes), Op. 82 (`9/9` complete, IMSLP page `2930`, including No. 7 *Vogel als Prophet*):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading in LilyPond `2.26.0` from the Public Domain 1850 First Edition by Bartholf Senff (Leipzig, Pl. 12, pp. 2–23), Internet Archive [`free-scores.com-schumann-robert-waldscenen-complete-score-first-edition-2530-1474`](https://archive.org/details/free-scores.com-schumann-robert-waldscenen-complete-score-first-edition-2530-1474), PDF SHA-256 `d6cc429c5154e9d1b92612273be562c9389932fe9c4868e49818f46233adb1bf`.
   - Editorial key note: No. 6 *Herberge* is correctly labeled **E-flat major** (3 flats as printed in the 1850 first edition).

## Verification

- All 26 LilyPond `2.26.0` scores use strict absolute-pitch mode, explicit barchecks (`|`) on every measure, `\new PianoStaff`, Unix LF line endings, balanced `\sustainOn`/`\sustainOff` pedals, and both `\layout {}` and `\unfoldRepeats ... \midi { \tempo ... }` blocks.
- All 26/26 files pass uncached `node scripts/repertoire/check.mjs --strict-ornaments` with exit code `0`, zero errors, zero ornament issues, and 26/26 unique `pitchHash` fingerprints.
