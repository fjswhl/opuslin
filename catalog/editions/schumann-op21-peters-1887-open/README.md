# Schumann *Novelletten, Op. 21*, Nos. 1–7 (`schumann-op21-peters-1887-open`, Public Domain)

Standalone absolute-pitch **LilyPond 2.26.0** visual transcriptions from the globally public-domain **C. F. Peters *Rob. Schumann's Werke für Pianoforte solo*, Band II** (Edition Peters No. `7003`, **plate `7004`**, Leipzig, 1887, rev. Alfred Dörffel) of **Robert Schumann** (d. 1856), *Novelletten, Op. 21*, Nos. 1–7 (work `2827`). Extends album **`schumann-7638523b7bac`** (`新事曲 · Op. 21`), reaching **`7/8`** in exact order **`1 → 2 → 3 → 4 → 5 → 6 → 7`** (No. 8 deferred). All `.ly` files are hosted externally in R2 (`"storage": "r2"`).

## Source & License

- **License:** **Public Domain** (Public Domain Mark 1.0, `https://creativecommons.org/publicdomain/mark/1.0/`; composer d. 1856, editor Alfred Dörffel d. 1905, fingering Richard Schmidt d. 1920 [omitted], published 1887)
- **Source scan:** *Rob. Schumann's Werke für Pianoforte solo*, Band II, Edition Peters No. 7003 (plate `7004`), C. F. Peters, Leipzig, 1887, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Rob._Schumann%27s_Werke_f%C3%BCr_Pianoforte_solo_(IA_31761040751125).pdf)
- **Source PDF URL:** `https://upload.wikimedia.org/wikipedia/commons/7/71/Rob._Schumann%27s_Werke_f%C3%BCr_Pianoforte_solo_%28IA_31761040751125%29.pdf`
- **Source PDF SHA-256:** `afd3b0c982f05313484fdd93b7d554b233ef5890a1a6fef904becaa4a7a920ca`
- **Coverage:** Nos. 1–4 PDF pp. `79–109` (printed pp. `257–287`, `176` systems); No. 5 PDF pp. `110–119` (printed pp. `288–297`, `58` systems); Nos. 6–7 PDF pp. `120–131` (printed pp. `298–309`, `70` systems).

## Included Movements (`7` Editions, `23,762` Notes, `181` Ornaments, `1,900.03` s)

| # | Score ID | Title | PDF pp. | Written Bars | Notes | Orn | Sec | `.ly` SHA-256 | Sign-off |
| ---: | --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| 1 | `schumann_op21_01_markirt_und_kraeftig` | *Markirt und kräftig* | 79–86 | 137 | 2,438 | 16 | 302.5 | `da4ae0b8262fa7d32008457d115ff9396ce4097425405d454cc601384b79f82f` | PASS (`#1062`) |
| 2 | `schumann_op21_02_aeusserst_rasch` | *Äusserst rasch und mit Bravour* | 87–97 | 343 | 4,098 | 1 | 296.44 | `1425075a71ee8175e3873943008d5f36bc1aa706c58bcf8e0848baabe7d017de` | PASS (`#1199`) |
| 3 | `schumann_op21_03_leicht_und_mit_humor` | *Leicht und mit Humor* | 98–103 | 247 | 3,758 | 20 | 231.01 | `56cdcdda9130949a189556bc4c01cbfcdfa7fef720e5a5bf054adb6cc8f1019d` | PASS (`#1189`) |
| 4 | `schumann_op21_04_ballmaessig` | *Ballmässig. Sehr munter* | 104–109 | 208 | 2,537 | 79 | 209.73 | `ef03b025bc0814470aabe06c75ceab781f22cc7e398d6a2329ba393e4867f7e5` | PASS (`#1060`) |
| 5 | `schumann_op21_05_rauschend_und_festlich` | *Rauschend und festlich.* | 110–119 | 259 | 6,132 | 28 | 463.19 | `75b8bfa1c0afd76bf773853ce8f9d37039d88d3e2b470393511fa505f7dd20ec` | PASS (`#1244`) |
| 6 | `schumann_op21_06_sehr_lebhaft` | *Sehr lebhaft, mit vielem Humor.* | 120–127 | 342 | 2,782 | 22 | 251.43 | `76afea875776e631b88367395837e86d40b55d0d5107543072a4340da4299c89` | PASS (`#1215`) |
| 7 | `schumann_op21_07_aeusserst_rasch` | *Äusserst rasch.* | 128–131 | 193 | 2,017 | 15 | 145.73 | `d725fcb00e5a4ac701cdcd51f46ab327cf21325b1f1c55a36e9f7e93800c6821` | PASS (`#1225`) |

## Editorial Notes

- **Single clean Peters text:** PDF pp. `79–131` contain zero *Erste Ausgabe* ossia staves; No. 6 includes footnote `*)` on p. 120 (*Das Tempo wird im Verlauf des Stückes immer schneller.*). Dense Richard Schmidt editorial fingerings and thumb brackets are omitted throughout.
- **No. 1 *Markirt und kräftig*:** Through-composed (`137` written bars, final bar `2/4`), `♩ = 108`, key plan `F → D♭ → A → F`. Supplies editorial beat-3 LH chord at m. 59 matching parallel m. 124; pairs hidden MIDI sustain releases with the 6 printed `Pedal.`/`Ped.` marks.
- **No. 2 *Äusserst rasch und mit Bravour*:** Verified printed tempo **half note `𝅗𝅥 = 92`** (`Erstes Tempo` returns to `𝅗𝅥 = 92`); `INTERMEZZO.` is **A major (`3♯`, `♩ = 104`)** with 30-bar repeated opening (`343` written / `373` unfolded `2/4` bars). Pairs 12 printed `Pedal`/`Ped.` marks and single closing `*` with clean MIDI CC64 release events.
- **No. 3 *Leicht und mit Humor*:** `247` written / `267` unfolded bars (`5` repeated 4-bar blocks inside `INTERMEZZO. Rasch und wild.`, `6/8`, `♩. = 138`). Preserves true `6/8` eighth rhythms in double-beamed mm. 47–82 and literal `a (tempo)` marking.
- **No. 4 *Ballmässig. Sehr munter*:** Verified printed tempo **dotted half `𝅗𝅥. = 66`**; `208` written / `232` unfolded bars (`204` in `3/4`, `4` *ad libitum* in `2/4`), with *dringender* repeat (`3♯`) and 8-bar `Erstes Tempo.` repeat closing with left dots only at p. 109 s5 m. 2.
- **No. 5 *Rauschend und festlich.* (Wave 17B):** `259` written / `299` unfolded bars (`3/8` pickup + `3/4` bars, `58` systems, `0` footnotes, `0` ossias). Verified opening tempo `♩ = 116` (no printed MM on `Etwas langsamer.`, `Sehr lebhaft.`, `Erstes Tempo.`, or `Tempo I.` — `Tempo I.` uses `tempoHideNote = ##t`). Corrects the late printed `m.1|2` barline on p. 110 s1 to strict `3/4` matching mm. 21–22 and resolves p. 114 s5–s6 mm. 26–27 & 30–31 as complete `3/4` bars. Emits authentic Peters `Pedal.`/`Ped.` glyphs and asterisks (`0` fake `*` glyphs) with `20` strictly alternating MIDI CC64 sustain events (`10` on / `10` off) on track `[6]`. Verified `ornamentCheck.extraAttacks = 44` (`issues: []`) from trills/afterGraces.
- **No. 6 *Sehr lebhaft, mit vielem Humor.* (Wave 17A):** Through-composed (`342` `2/4` bars, `0` repeats, `46` systems). Preserves p. 120 footnote `*)` and progressive half-note metronome marks (`72 → 76 → 78 → 80 → 82 → 84 → 88`, `Immer schneller und schneller.`, `Tempo I.` = `72` in MIDI only with `tempoHideNote = ##t`). Emits authentic printed `Pedal.`/`Ped.` glyphs in layout (`0` fake `*` glyphs) and `7` balanced MIDI CC64 sustain pairs (`14` events).
- **No. 7 *Äusserst rasch.* (Wave 17A):** `193` full-bar equivalent `3/4` written bars (`198` bar-segments incl. partials/endings, `272` unfolded `3/4` bars exact, `24` systems). Verified dotted-half metronome marks (`116 → 100 → 116`). Keeps `7` authentic printed `Pedal`/`Ped.` marks + `2` closing asterisks in layout (`0` fake `*` glyphs) with `22` strictly alternating MIDI CC64 events; preserves literal Peters readings at p. 130 s2 m. 4 vs s6 m. 8 LH and p. 131 s1 m. 1 RH.
- **Verification:** `catalog/audit/schumann-op21-peters-1887-open/checks-strict.jsonl` (`7/7` exit `0`, `0` ornament issues, `0` layout issues, `0` SHA-256/`pitchHash`/`eventHash` collisions).
