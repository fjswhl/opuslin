# Schumann *Faschingsschwank aus Wien, Op. 26* (`schumann-op26-bh1887-open`, Public Domain)

Standalone absolute-pitch **LilyPond 2.26.0** visual transcriptions from the globally public-domain **Breitkopf & Härtel *Robert Schumann's Werke* (1887, ed. Clara Schumann)** edition (Serie VII No. 62, plate `R. S. 62.`) of **Robert Schumann** (d. 1856), *Faschingsschwank aus Wien, Op. 26*. Merges into existing album **`schumann-72050c12eee1`** (`维也纳狂欢节 · Op. 26` / *Faschingsschwank aus Wien, Op. 26*), ordering **`I. Allegro → II. Romanze → III. Scherzino → IV. Intermezzo → V. Finale`** (**5/5 complete**, joining `lib_cc3cb88051e620`, CC0 1.0).

## Source & License

- **License:** **Public Domain** (Public Domain Mark 1.0, `https://creativecommons.org/publicdomain/mark/1.0/`; composer d. 1856, editor Clara Schumann d. 1896, published 1887)
- **Source scan:** *Robert Schumann's Werke*, Serie VII No. 62 (Serie 7 No. 24), Breitkopf & Härtel, Leipzig, 1887 (plate `R. S. 62.`; Bayerische Staatsbibliothek scan), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Faschingsschwank_aus_Wien,_Op.26_(IA_imslp-aus-wien-op26-schumann-robert).pdf)
- **Source PDF URL:** `https://upload.wikimedia.org/wikipedia/commons/7/76/Faschingsschwank_aus_Wien%2C_Op.26_%28IA_imslp-aus-wien-op26-schumann-robert%29.pdf`
- **Source PDF SHA-256:** `accb13f22187091a565a8e42feee2488492524e49812f7c678dca9aad5ef39d1`

## Included Movements (`4` Editions, `12,339` Notes, `3` Ornaments)

0. **`schumann_op26_1_allegro` — *I. Allegro*** (work `2778`, album **`schumann-72050c12eee1`**; PDF pp. 2–11 / printed pp. 2–11, `69` grand-staff systems; `555` bars / `564` entries incl. `3` `\repeat volta 2` blocks, `6,092` notes, `461.99s`, `3` ornaments, `0` issues).
   - **`.ly` SHA-256:** `1d1b7e30c703ea440f9fe22e73d44362c5ea3a3ee037d217e7da10c685229b0d` (frozen `draft1.ly`: `5843b4e05e421c628d4e71a6ea42a9eeb6c1b1e493911b1c54fe5f4507c14766`).
   - **Editorial/plate notes:** Preserves Breitkopf 1887 wide sharps spanning `E4..G4` (`fis'`) at `p02/p04/p06/p10`, omitted cautionary naturals on `p07_s5_b7..b8` LH `E`, and `p08_s5_b7` cross-relation `G4`/`G♭4`. Dual-half independent sign-off (`#359` pp. 7–11 + `#366` pp. 2–6) passed across all 10 pages.

1. **`schumann_op26_2_romanze` — *II. Romanze*** (work `2778`, album **`schumann-72050c12eee1`**; PDF p. 12 / printed p. 12, `6` systems; `\partial 8` + `25` bars [final Adagio bar `3/8` completes pickup], `354` notes, `74.35s`, `0` ornaments, `0` issues).
   - **`.ly` SHA-256:** `3ca40c5158aaad5b6ecc4452a537ea7b8fee037b7bfea1e5bc1fa2db7bbf217e` (frozen `draft1.ly`: `5935c96bfa8077db7fdb5273fb598a453e87e5ceefef2efe95b9c31cdc558afa`).
   - **Editorial/plate notes:** No printed fingerings to omit; all printed dynamics, hairpins, slurs, ties, articulations, pedal markings, clefs, and key/time changes preserved. `mm. 3/5/22` LH `c2(`, `mm. 14/16/17–18` grace chords, and `mm. 16–19` LH octaves confirmed at 4×–6× zoom during independent sign-off (`#262`).

2. **`schumann_op26_3_scherzino` — *III. Scherzino*** (work `2778`, album **`schumann-72050c12eee1`**; PDF pp. 13–14 / printed pp. 13–14; `127` full `2/4` bars + `1` closing `1/4` bar = `128` bars, `1,205` notes, `136.21s`, `0` ornaments, `0` issues).
   - **`.ly` SHA-256:** `31cd380d46577a758c4d788cedf7c9c1e6a4fe018d38be6f91b33b1179059a58` (frozen `draft1.ly`: `4168215e27d2f01450a536492323f9712a1e974d4d0fa997925ce58a2f0e1381`).
   - **Editorial/plate notes:** Preserves Breitkopf 1887's `mm. 49–56` printed 4-sharp key signature with natural `d/d'/d''` (A major sounding), hidden `5/4` tuplets for alternating-octave 16th figures in `mm. 33/35/37/39` LH, and `Span_stem_engraver` for cross-staff beams. v2 (`#306`) verifies LH octaves at `m. 47`, `m. 116`, `m. 122`, and `m. 123`.

3. **`schumann_op26_5_finale` — *V. Finale*** (work `2778`, album **`schumann-72050c12eee1`**; PDF pp. 18–23 / printed pp. 18–23, `42` systems; `321` written / `431` unfolded bars, `4,688` notes, `374.78s`, `0` ornaments, `0` issues).
   - **`.ly` SHA-256:** `17e9104b890d669a03ef08e7e195deb6cd6f684cfd82a3703009ebc9872a3256` (frozen `draft1.ly`: `b60c5133de1586261e5babf02c0b9473e0d5cbba9461b31d2b070b298450834e`).
   - **Editorial/plate notes:** `p18_s1_b1` printed `Pedal.` has no printed `*` until `p19_s2_b7`; `p23_s1_b5` LH `a8` preserves plate reading with no printed `♭`; `m. 47` prints stacked `3`s. v3 (`#347`) verifies `mm. 24, 25, 85, 121` LH patches cleanly.

## Verification

- **Strict check report:** `artifacts/repertoire/schumann-op26-bh1887-open/checks-strict.jsonl` (`4/4` exit `0`, `3` ornaments, `0` issues).
- **Independent visual sign-offs:** I. *Allegro* (`#359` + `#366`), II. *Romanze* v2 (`#262`), III. *Scherzino* v2 (`#306`), and V. *Finale* v3 (`#347`), all `PASS` with `0` remaining pitch/accidental/octave/clef/rhythm/engraving blockers.
