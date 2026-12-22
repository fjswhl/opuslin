# Concert Masterpieces Open Batch (CC0 1.0) — Gershwin *Three Preludes* (3/3), Brahms *Op. 119* (4/4), Mendelssohn *Op. 72* (6/6), Schumann *Arabeske Op. 18* & Rachmaninoff *Op. 39 No. 1*

All 15 classical & jazz-classical solo piano editions in this batch are released under **CC0 1.0 Universal** (`https://creativecommons.org/publicdomain/zero/1.0/`).

## Contents & Public-Domain Sources

1. **George Gershwin · *Three Preludes* (`3/3` complete, IMSLP page `14563`, Opuslin debut):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading from the 1927 First Edition (New World Music Corp., New York, Pl. N.W. 50-11), Internet Archive [`31761071935175`](https://archive.org/details/31761071935175), PDF SHA-256 `d337459d1460da7aeb4fc2bd91eef719f0febcc11e9ae1c7c3888fa4a97f53b5` (Public Domain in the US & worldwide).
2. **Johannes Brahms · *Vier Klavierstücke*, Op. 119 (`4/4` complete, IMSLP page `4666`):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading from *Johannes Brahms Sämtliche Werke*, Band 14, Breitkopf & Härtel (J. B. 67, 1893 Urtext), Internet Archive [`imslp-klavierstcke-op119-brahms-johannes`](https://archive.org/details/imslp-klavierstcke-op119-brahms-johannes), PDF SHA-256 `43f4290f497de77a59c27d8d405a48edec6740ea06d405d01cb2eb62ed77d087` (Public Domain).
3. **Felix Mendelssohn · *Sechs Kinderstücke* (Six Pieces for Children), Op. 72 (`6/6` complete, IMSLP page `22724`):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading from G. Schirmer's Library of Musical Classics Vol. 558 (New York, 1893, rev. Wm. Scharfenberg), Internet Archive [`31761057994709`](https://archive.org/details/31761057994709), PDF SHA-256 `7e773e67af8f4fc7ca8b0c0ed6275ddf756cb19222cf07145a7ecea801b87645` (Public Domain). All 6 pieces match IMSLP bar counts (`44, 42, 36, 44, 65, 97`).
4. **Robert Schumann · *Arabeske in C major*, Op. 18 (`1/1` complete, IMSLP page `2766`):**
   - Visually transcribed system-by-system and re-engraved for visual proofreading from Kunkel Bros. (St. Louis, 1888, Pl. 1054-6), Internet Archive [`b1033368x`](https://archive.org/details/b1033368x), PDF SHA-256 `c4bfc5da0ed58ca30dc19c5db451cdb27366fe0c121b47e8636564c15fed291e` (Public Domain). Unites with existing `imslp_schumann-arabeske-op18` inside the tracked album `阿拉伯风格曲 · Op. 18` (preserving legacy URL alias `schumann-2fd939ec415a`).
5. **Sergei Rachmaninoff · *Étude-Tableau in C minor*, Op. 39 No. 1 (IMSLP page `1894`):**
   - Verified PDMX CC0 1.0 grand-staff MusicXML (`Qmdc75HV6tGZcYsrPFw87yngDPvCWSFwF3CXXnj9yySiXJ`, `3,008` notes, `0` ornament issues), joining existing Op. 39 No. 2 (`pdmx_5923006`) in `rachmaninoff-4c2c17b91fe2`.

## Verification

- All 14 LilyPond `2.26.0` scores use absolute-pitch mode, explicit barchecks (`|`) on every measure, `\new PianoStaff`, and both `\layout {}` and `\unfoldRepeats ... \midi { \tempo ... }` blocks, with zero LilyPond warnings.
- All 15/15 files pass uncached `node scripts/repertoire/check.mjs --strict-ornaments` with exit code `0`, zero errors, zero ornament issues, and 15/15 unique `pitchHash` fingerprints.
