# Schumann *Fantasiestücke, Op. 12* (`schumann-op12-peters-1887-open`, Public Domain)

Standalone absolute-pitch **LilyPond 2.26.0** visual transcriptions from the globally public-domain **C. F. Peters *Rob. Schumann's Werke für Pianoforte solo*, Band II** (Edition Peters No. `7003` / `7003/5a`, plate `7005`, Leipzig, 1887, rev. Alfred Dörffel) of **Robert Schumann** (d. 1856), *Fantasiestücke, Op. 12*. Merges into existing album **`schumann-52f1878a32ec`** (`幻想曲集 · Fantasiestücke, Op. 12`), completing **`8/8`** in exact order **`1 → 2 → 3 → 4 → 5 → 6 → 7 → 8`** alongside `pdmx_6371395` (`No. 1 Des Abends`, CC0 1.0). All `.ly` files are hosted externally in R2 (`"storage": "r2"`).

## Source & License

- **License:** **Public Domain** (Public Domain Mark 1.0, `https://creativecommons.org/publicdomain/mark/1.0/`; composer d. 1856, editor Alfred Dörffel d. 1905, fingering Richard Schmidt d. 1920 [omitted], published 1887)
- **Source scan:** *Rob. Schumann's Werke für Pianoforte solo*, Band II, Edition Peters No. 7003 (plate `7005`), C. F. Peters, Leipzig, 1887, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Rob._Schumann%27s_Werke_f%C3%BCr_Pianoforte_solo_(IA_31761040751125).pdf)
- **Source PDF URL:** `https://upload.wikimedia.org/wikipedia/commons/7/71/Rob._Schumann%27s_Werke_f%C3%BCr_Pianoforte_solo_%28IA_31761040751125%29.pdf`
- **Source PDF SHA-256:** `afd3b0c982f05313484fdd93b7d554b233ef5890a1a6fef904becaa4a7a920ca`

## Included Movements (`7` Editions, `15,070` Notes, `52` Ornaments)

1. **`schumann_op12_2_aufschwung` — *No. 2 Aufschwung*** (work `2924`, album **`schumann-52f1878a32ec`**; PDF pp. 150–155 / printed pp. 328–333, `35` systems; `160` written bar segments + `2/8` pickup incl. `13` printed `3/8` half-bars, `2,223` notes, `146.35s`, `16` ornaments, `0` issues).
   - **`.ly` SHA-256:** `c673e3f472388b3998200965865aa6cfb4c4bef2cb6548ef6467a74417f6aa2d` (frozen `draft1.ly`: `241c7c2292e5e4be2756005f6a4349b9632b7c51ebdc10e0893640bc6fe7fa07`).
   - **Editorial/plate notes:** Richard Schmidt editorial fingerings omitted. Preserves printed dynamics, hairpins, slurs, ties, articulations, pedal markings, grace notes, tempo indications, `8va bassa`/`loco`, clef changes, key changes, and printed `3/8` half-bars. Adds `\sustainOff` at end of p. 153 s3 b45 and p. 154 s2 b5 where Peters omits explicit `*`. Independent sign-off: `PASS` (`#503`).

2. **`schumann_op12_3_warum` — *No. 3 Warum?*** (work `2924`, album **`schumann-52f1878a32ec`**; PDF p. 156 / printed p. 334, systems 1–5; `42` written bars / `84` unfolded with repeats, `846` notes, `180s`, `0` ornaments, `0` issues).
   - **`.ly` SHA-256:** `524acc03daf5902b1362c5d30f759ad5b554d6bc9803a6bc43b4fe498a32beed` (frozen `draft1.ly`: `1ef27c574e940db08f0e56e612f09f1ebc664e7522623b8be2d5d33998359cfb`).
   - **Editorial/plate notes:** Richard Schmidt editorial fingerings omitted. `m. 1` adds `sustainOff` at end of bar where Peters prints Pedal without explicit `*`. `m. 31` LH restores the parallel reading matching `m. 13` (`aes, ees g bes des' -> ees'2` with `<ees g>` chords); Peters 7005 misprints all 8 noteheads one staff line (-2 diatonic steps) too low. Independent sign-off: `PASS` (`#319`).

3. **`schumann_op12_4_grillen` — *No. 4 Grillen*** (work `2924`, album **`schumann-52f1878a32ec`**; PDF p. 156 s6 + pp. 157–159 / printed pp. 334–337, `19` systems; `151` numbered bars incl. voltas `1.`/`2.`, `2,226` notes, `270.24s`, `0` ornaments, `0` issues).
   - **`.ly` SHA-256:** `e185406044707ac10d81324f964c28d1074b594ee71ce55dc7ecc584f2c9e7f5` (frozen `draft1.ly`: `3d5c96d9f6dc50dfdc2d0923a5408e3a1c7828e4e5a204c4e9e0a2933c6b44f5`).
   - **Editorial/plate notes:** Richard Schmidt editorial fingerings omitted. Preserves printed dynamics, hairpins, slurs, ties, articulations, pedal markings, grace notes, tempo indications, meter/key changes, repeats, and voltas. Final sign-off (`#319`) verifies `A_m6`/`Ap_m6`/`App_m6`/`Appp_m6` RH `<f bes des'>4`, exact 10 bars in `B`/`B'` middle (`b_m25->b_m27`), and `c_v2` b2 `bes4-.` / `bes,4-.`.

4. **`schumann_op12_5_in_der_nacht` — *No. 5 In der Nacht*** (work `2924`, album **`schumann-52f1878a32ec`**; PDF pp. 160–167 / printed pp. 338–345, `48` systems; `223` written/unfolded bars, `2,858` notes, `212.38s`, `16` ornaments, `0` issues).
   - **`.ly` SHA-256:** `ff01e8c11199db5a8708c2697d3cbba659fded6bcd33b0011f8e3cc4d4ffc60f` (pre-flip v2: `bf9fe74c20be296ff81993f4a7667a7018eb93304c03335f098c3f4a6f206808`; frozen `draft1.ly`: `cc53b6dca0103cae8f70a43ccc585188c7b76f37efc4980b406e8fde22cc8fe2`).
   - **Editorial/plate notes:** Richard Schmidt editorial fingerings omitted. Authorized P2 integration fix (`#530`) flipped `m. 93` (`p163 s3 m37`, `L537`) RH hairpin `\>` → `\<` matching parallel `m. 69`, re-rendered cleanly with `0` warnings/errors and identical `pitchHash`/`eventHash`. Plate quirks documented in `.ly` header (`m. 223` diagonal crescents, `m. 59–60`/`m. 68`/`m. 86`/`m. 90` shorthand flags, `m. 132–133`/`m. 215`/`m. 217` omitted accidentals). Independent sign-off: `PASS-WITH-FIXES` (`#530`), fix applied.

5. **`schumann_op12_6_fabel` — *No. 6 Fabel*** (work `2924`, album **`schumann-52f1878a32ec`**; PDF pp. 168–171 / printed pp. 346–349, `20` systems; `89` written/unfolded bars, `1,417` notes, `133.5s`, `2` ornaments, `0` issues).
   - **`.ly` SHA-256:** `dcc04439ee03cf3caca5e8c6dc96ede8973538c6054cd2be067248fd951a194e` (frozen `draft1.ly`: `7c9380eb9c644ef30ab6e73d4087198b5b32ce3ed677bb5c331db50055d6879`).
   - **Editorial/plate notes:** Richard Schmidt editorial fingerings omitted. Uses dashed `TextSpanner` for `ritardando` and `Immer langsamer.`; `m. 63–68` LH cross-bar canon beams split at barline with continuous slurs. Independent sign-off: `PASS` (`#507`).

6. **`schumann_op12_7_traumes_wirren` — *No. 7 Traumes Wirren*** (work `2924`, album **`schumann-52f1878a32ec`**; PDF pp. 172–176 / printed pp. 350–354, `30` systems; `174` written bars / `190` unfolded with repeat on mm. 1–16, `2,183` notes, `164.56s`, `0` ornaments, `0` issues).
   - **`.ly` SHA-256:** `46174b29a089b1ead6f6056fecca5965f91534eb91b4bf1864e23bf16549c8ba`.
   - **Editorial/plate notes:** Richard Schmidt editorial fingerings omitted. `m. 1` and `m. 120` close Pedal without explicit `*`; `m. 156` LH restores `cis,4( e,4)` matching parallel `m. 148`; `m. 154` LH `D2` and `m. 133–134`/`m. 137–138` LH hairpins documented in `.ly` header. Independent sign-off: `PASS` (`#465`).

7. **`schumann_op12_8_ende_vom_lied` — *No. 8 Ende vom Lied*** (work `2924`, album **`schumann-52f1878a32ec`**; PDF pp. 177–179 / printed pp. 355–357, `18` systems; `117` written bars / `169` unfolded ending at `Fine.`, `3,317` notes, `423.13s`, `18` ornaments, `0` issues).
   - **`.ly` SHA-256:** `7600c91c3a25851c50d655227128aed6f0045534b4e8678a5637ebc803375bcd` (frozen `draft1.ly`: `a829f6e2b74639fb028bc0e88c5ecda41e7fb3ad6fa021e36eb4776c531e8d43`).
   - **Editorial/plate notes:** Richard Schmidt editorial fingerings omitted. Preserves Peters plate quirks documented in `.ly` header (`m. 91–92` RH `G4` without flat while LH prints `G♭3`; `m. 2/6/62/66` double-beam typo encoded as `4. 8 8 8`). Independent sign-off: `PASS` (`#523`).

## Verification

- **Strict check report:** `catalog/audit/schumann-op12-peters-1887-open/checks-strict.jsonl` (`7/7` exit `0`, `52` ornaments, `0` ornament issues, `0` layout issues, `0` hash collisions).
- **Independent visual sign-off:** Nos. 3–4 `PASS` (`#319`); Nos. 2 (`#503`), 6 (`#507`), 7 (`#465`), 8 (`#523`) `PASS`; No. 5 `PASS-WITH-FIXES` (`#530`, `L537` hairpin flipped and re-rendered with `0` warnings/errors).
