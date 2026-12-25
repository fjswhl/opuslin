# Schumann *Fantasiestücke, Op. 12* (`schumann-op12-peters-1887-open`, Public Domain)

Standalone absolute-pitch **LilyPond 2.26.0** visual transcriptions from the globally public-domain **C. F. Peters *Rob. Schumann's Werke für Pianoforte solo*, Band II** (Edition Peters No. `7003` / `7003/5a`, plate `7005`, Leipzig, 1887, rev. Alfred Dörffel) of **Robert Schumann** (d. 1856), *Fantasiestücke, Op. 12*. Merges into existing album **`schumann-52f1878a32ec`** (`幻想曲集 · Fantasiestücke, Op. 12`), ordering **`1 → 3 → 4`** alongside `pdmx_6371395` (`No. 1 Des Abends`, CC0 1.0).

## Source & License

- **License:** **Public Domain** (Public Domain Mark 1.0, `https://creativecommons.org/publicdomain/mark/1.0/`; composer d. 1856, editor Alfred Dörffel d. 1905, fingering Richard Schmidt d. 1920 [omitted], published 1887)
- **Source scan:** *Rob. Schumann's Werke für Pianoforte solo*, Band II, Edition Peters No. 7003 (plate `7005`), C. F. Peters, Leipzig, 1887, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Rob._Schumann%27s_Werke_f%C3%BCr_Pianoforte_solo_(IA_31761040751125).pdf)
- **Source PDF URL:** `https://upload.wikimedia.org/wikipedia/commons/7/71/Rob._Schumann%27s_Werke_f%C3%BCr_Pianoforte_solo_%28IA_31761040751125%29.pdf`
- **Source PDF SHA-256:** `afd3b0c982f05313484fdd93b7d554b233ef5890a1a6fef904becaa4a7a920ca`

## Included Movements (`2` Editions, `3,072` Notes, `0` Ornaments)

1. **`schumann_op12_3_warum` — *No. 3 Warum?*** (work `2924`, album **`schumann-52f1878a32ec`**; PDF p. 156 / printed p. 334, systems 1–5; `42` written bars / `84` unfolded with repeats, `846` notes, `180s`, `0` ornaments, `0` issues).
   - **`.ly` SHA-256:** `524acc03daf5902b1362c5d30f759ad5b554d6bc9803a6bc43b4fe498a32beed` (frozen `draft1.ly`: `1ef27c574e940db08f0e56e612f09f1ebc664e7522623b8be2d5d33998359cfb`).
   - **Editorial/plate notes:** Richard Schmidt editorial fingerings omitted. `m. 1` adds `sustainOff` at end of bar where Peters prints Pedal without explicit `*`. `m. 31` LH restores the parallel reading matching `m. 13` (`aes, ees g bes des' -> ees'2` with `<ees g>` chords); Peters 7005 misprints all 8 noteheads one staff line (-2 diatonic steps) too low.

2. **`schumann_op12_4_grillen` — *No. 4 Grillen*** (work `2924`, album **`schumann-52f1878a32ec`**; PDF p. 156 s6 + pp. 157–159 / printed pp. 334–337, `19` systems; `151` numbered bars incl. voltas `1.`/`2.`, `2,226` notes, `270.24s`, `0` ornaments, `0` issues).
   - **`.ly` SHA-256:** `e185406044707ac10d81324f964c28d1074b594ee71ce55dc7ecc584f2c9e7f5` (frozen `draft1.ly`: `3d5c96d9f6dc50dfdc2d0923a5408e3a1c7828e4e5a204c4e9e0a2933c6b44f5`).
   - **Editorial/plate notes:** Richard Schmidt editorial fingerings omitted. Preserves printed dynamics, hairpins, slurs, ties, articulations, pedal markings, grace notes, tempo indications, meter/key changes, repeats, and voltas. Final sign-off (`#319`) verifies `A_m6`/`Ap_m6`/`App_m6`/`Appp_m6` RH `<f bes des'>4`, exact 10 bars in `B`/`B'` middle (`b_m25->b_m27`), and `c_v2` b2 `bes4-.` / `bes,4-.`.

## Verification

- **Strict check report:** `artifacts/repertoire/schumann-op12-peters-1887-open/checks-strict.jsonl` (`2/2` exit `0`, `0` ornaments, `0` issues).
- **Independent visual sign-off:** Both `PASS` (`#319`, fresh `out_final/` PNGs verified against Peters 7005 pp. 334–337, `0` hash collisions).
