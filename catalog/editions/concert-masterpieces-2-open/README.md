# Concert Masterpieces II Open Batch (CC0 1.0) — Albéniz *Suite española* Op. 47 (8/8), Brahms *3 Intermezzi* Op. 117 (3/3) & Brahms *8 Klavierstücke* Op. 76 (8/8)

All 17 solo piano editions in this batch are released under **CC0 1.0 Universal** (`https://creativecommons.org/publicdomain/zero/1.0/`).

## Contents & Public-Domain Sources

1. **Isaac Albéniz · *Suite española No. 1*, Op. 47 (`7` new editions: Nos. 1, 2, 3, 4, 6, 7, 8 → `8/8` complete, IMSLP page `3793`, canonical album `albeniz-9fc73077dfeb`):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading in LilyPond `2.26.0` from the Public Domain original solo piano edition by Friedrich Hofmeister (Leipzig, 1912, Pl. H. 8878–8885; Universal-Edition 8348), Internet Archive [`31761058326828`](https://archive.org/details/31761058326828), PDF SHA-256 `b13904ad2e3aff9f0b9882190039db177eee949f2cb394e5a13e7a007e40960c`. Unites seamlessly with the verified existing grand-staff solo piano score of No. 5 *Asturias (Leyenda)* (`pdmx_6098445`, G minor, 199 bars).
2. **Johannes Brahms · *Drei Intermezzi*, Op. 117 (`3/3` complete, IMSLP page `4642`):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading in LilyPond `2.26.0` from Public Domain *Klavier-Werke*, Band II, Edition Peters Nr. 3300b (Leipzig/New York, 1910, ed. Emil von Sauer, Pl. 9488, pp. 72–83), Internet Archive [`klavierwerke02brah`](https://archive.org/details/klavierwerke02brah), PDF SHA-256 `206399cbc7e8bd59f9db5c0307ed3b16a93ba813173b9e43cf9d2b0b212e7e27`. Completes all four late Brahms solo piano cycles (`Opp. 116, 117, 118, 119` = `20/20` complete, linked in unified cycle `brahms-late-pieces`).
3. **Johannes Brahms · *8 Klavierstücke*, Op. 76 (`7` new editions: Nos. 1, 2, 3, 5, 6, 7, 8 → `8/8` complete, IMSLP page `6512`, canonical album `brahms-f7ab7ac8b6c2`):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading in LilyPond `2.26.0` from Public Domain *Klavier-Werke*, Band II, Edition Peters Nr. 3300b (Leipzig/New York, 1910, ed. Emil von Sauer, Pl. 9488, pp. 4–15 & 18–30), Internet Archive [`klavierwerke02brah`](https://archive.org/details/klavierwerke02brah), PDF SHA-256 `206399cbc7e8bd59f9db5c0307ed3b16a93ba813173b9e43cf9d2b0b212e7e27` (cross-checked against 1879 N. Simrock First Edition Sibley scans on Internet Archive `imslp-klavierstcke-op76-brahms-johannes`). Unites seamlessly with the existing verified CC0 1.0 edition of No. 4 *Intermezzo in B-flat major* (`lib_9054f6694ad1a4`).

## Verification

- All 17 LilyPond `2.26.0` scores use strict absolute-pitch mode, explicit barchecks (`|`) on every measure, `\new PianoStaff`, Unix LF line endings, and both `\layout {}` and `\unfoldRepeats ... \midi { \tempo ... }` blocks, with zero LilyPond warnings.
- All 17/17 files pass uncached `node scripts/repertoire/check.mjs --strict-ornaments` with exit code `0`, zero errors, zero ornament issues, 17/17 unique `pitchHash` fingerprints, and `30,554` total playable note events.
