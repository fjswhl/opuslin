# Schumann *Kreisleriana, Op. 16* (`schumann-op16-peters-1887-open`, Public Domain)

Standalone absolute-pitch **LilyPond 2.26.0** visual transcriptions from the globally public-domain **C. F. Peters *Rob. Schumann's Werke für Pianoforte solo*, Band II** (Edition Peters No. `7003`, plate `7005a`, Leipzig, 1887, rev. Alfred Dörffel) of **Robert Schumann** (d. 1856), *Kreisleriana, Op. 16* (work `2821`). Forms new album **`schumann-68fc9d11e69c`** (`克莱斯勒偶记 · Op. 16`), completing **`8/8`** in exact order **`1 → 2 → 3 → 4 → 5 → 6 → 7 → 8`**. All `.ly` files are hosted externally in R2 (`"storage": "r2"`).

## Source & License

- **License:** **Public Domain** (Public Domain Mark 1.0, `https://creativecommons.org/publicdomain/mark/1.0/`; composer d. 1856, editor Alfred Dörffel d. 1905, fingering Richard Schmidt d. 1920 [omitted], published 1887)
- **Source scan:** *Rob. Schumann's Werke für Pianoforte solo*, Band II, Edition Peters No. 7003 (plate `7005a`), C. F. Peters, Leipzig, 1887, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Rob._Schumann%27s_Werke_f%C3%BCr_Pianoforte_solo_(IA_31761040751125).pdf)
- **Source PDF URL:** `https://upload.wikimedia.org/wikipedia/commons/7/71/Rob._Schumann%27s_Werke_f%C3%BCr_Pianoforte_solo_%28IA_31761040751125%29.pdf`
- **Source PDF SHA-256:** `afd3b0c982f05313484fdd93b7d554b233ef5890a1a6fef904becaa4a7a920ca`
- **Coverage:** PDF pp. `180–210` (printed pp. `358–388`, internal pp. `2–32`), `31` pages, `171` systems.

## Included Movements (`8` New Editions, `14,914` Notes, `205` Ornaments, `2091.92` s)

| # | Score ID | Title | PDF pp. | Written Bars | Notes | Orn | Sec | `.ly` SHA-256 | Sign-off |
| ---: | --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| 1 | `schumann_op16_01_aeusserst_bewegt` | *Äusserst bewegt* | 180–181 | 52 | 2,297 | 24 | 288.75 | `4f7d747ea183761c6d29f2fb79b0f1e9a13f981dd953dbec2058ba87d8091a39` | PASS (`#823`) |
| 2 | `schumann_op16_02_sehr_innig` | *Sehr innig und nicht zu rasch* | 182–187 | 182 | 3,626 | 50 | 620.5 | `5040dc4b3ace79e91253f960966617ed3a37919179ad2181c7f339c6c50261bb` | PASS (`#846`) |
| 3 | `schumann_op16_03_sehr_aufgeregt` | *Sehr aufgeregt* | 188–193 | 166 | 2,004 | 35 | 198.33 | `36167dc913f3c46ccd9fd1eb70267731ba4322d91b7702e0b2225d9ba4b081e1` | PASS (`#786`) |
| 4 | `schumann_op16_04_sehr_langsam` | *Sehr langsam* | 194–195 | 27 | 698 | 10 | 196.36 | `ac2a5c35305661fb3fd401b70733b6e4003c323c356389cc9685b0d80bfeed58` | PASS (`#823`) |
| 5 | `schumann_op16_05_sehr_lebhaft` | *Sehr lebhaft* | 196–199 | 151 | 1,861 | 8 | 235.11 | `affd6bdcb4086e43fc7cf0d27583633fdd1b2689950c60e8f038b26930949f1d` | PASS (`#838`) |
| 6 | `schumann_op16_06_sehr_langsam` | *Sehr langsam* | 200–201 | 39 | 770 | 65 | 257.86 | `bf61afd510c901db57eddeac6b314d81fa5dc0234d3a36c353667696ccb46aa5` | PASS (`#822`) |
| 7 | `schumann_op16_07_sehr_rasch` | *Sehr rasch* | 202–204 | 117 | 1,512 | 13 | 117.93 | `e60ccef73e064e380eb27ab4dae92ae2a6376255bf679a466d915b55746d2876` | PASS (`#822`) |
| 8 | `schumann_op16_08_schnell_und_spielend` | *Schnell und spielend* | 205–210 | 145 | 2,146 | 0 | 177.08 | `211c1fd781ae1f0068fab18e3e2657fcde34625ea2576c91fb57beb7b3219e9e` | PASS (`#813`) |

## Editorial Notes

- **Single-edition policy (*Erste Ausgabe* ossias omitted):** Per Opuslin single-edition transcription practice, the small *Erste Ausgabe* ossia staves printed above **No. 2** (PDF p. 182 s2, mm. 9–11), **No. 4** (PDF p. 195 s5, final *Adagio.* bar), and **No. 5** (PDF p. 199 s6, final bar) are omitted; the main Peters 1887 *Ausgabe letzter Hand* text is transcribed faithfully in full, with each variant documented in both the `.ly` comment header and manifest `changes`.
- **No. 1 *Äusserst bewegt*:** Uses full `\repeat segno 2` + four `\repeat volta 2` blocks with unfolded MIDI (`288.75` s, repeats taken on both passes per literal Peters `"Da Capo al Fine."` without *senza replica*).
- **No. 2 *Sehr innig und nicht zu rasch*:** Transcribes the full `A–B` passage (`p. 183 s5 – p. 184 s3`, omitted in the first edition per footnote `**)`) and both *Intermezzo I & II*.
- **No. 8 *Schnell und spielend*:** Encodes the LH `2/4` polymeter against RH `6/8` (`mm. 25–47`) using `\scaleDurations 3/2` so `♩.=♩` stays exact with zero drift.
- **Verification:** `catalog/audit/schumann-op16-peters-1887-open/checks-strict.jsonl` (`8/8` exit `0`, `0` ornament issues, `0` layout issues, `0` SHA-256/`pitchHash`/`eventHash` collisions).
