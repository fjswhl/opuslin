# Scarlatti K. 1–400 Completion (`scarlatti-k400-open`, CC BY-SA 4.0)

The 25 standalone LilyPond 2.26.0 editions in this directory complete Domenico Scarlatti's (1685–1757) keyboard sonatas **`K. 1–400` at `400/400` (100%, 0 missing)**, transcribed by **Knute Snortum** under **CC BY-SA 4.0** (`https://creativecommons.org/licenses/by-sa/4.0/`).

## Pinned Sources (`6` repositories, `25` editions, `44,487` notes, `805` ornaments)

| Repository | Ref / Pinned Commit | Added Editions | Target Album |
| --- | --- | --- | --- |
| `ksnortum/scarlatti-sonatas-k41-k50` | `v0.1` / `1e8b608e5eee43bc2e358bc6839349218654a49b` | `scarlatti_k41` (*Fuga in D minor*), `scarlatti_k42` (*Minuetto in B♭ major*) | `键盘奏鸣曲 · K. 041–050` (`10/10`) |
| `ksnortum/scarlatti-sonatas-k71-k80` | `v0.3` / `6fde14c9c2d20f4f9b561bb6fc46554e10f33d11` | `scarlatti_k80` (*Minuet in G major*) | `键盘奏鸣曲 · K. 071–080` (`10/10`) |
| `ksnortum/scarlatti-sonatas-k91-k100` | `v0.1` / `dc1f083460b1d5356ba5d6d865274f874f43d708` | `scarlatti_k93` (*Fuga in G minor*) | `键盘奏鸣曲 · K. 091–100` (`10/10`) |
| `ksnortum/scarlatti-sonatas-k201-k210` | `v0.1` / `b57dbba5a9818125e1ee949fbdd019270ff0e5da` | `scarlatti_k204a`, `scarlatti_k204b` | `键盘奏鸣曲 · K. 201–210` (`11` tracks incl. `204a`/`204b`) |
| `ksnortum/scarlatti-sonatas-k381-k390` | `v0.1` / `e390fe6a01a68a002b5f8065c5cff87650beab16` | `scarlatti_k381–386, 388–390` (**9**; skips held `scarlatti_k387`) | `键盘奏鸣曲 · K. 381–390` (`10/10`, ordered `381..390`) |
| `ksnortum/scarlatti-sonatas-k391-k400` | `v0.1` / `84723c3ea1dbbdbf1e81ebc1a550abc68175f7ae` | `scarlatti_k391–400` (**10**) | `键盘奏鸣曲 · K. 391–400` (new `10/10`) |

## Packaging & Surgical Notes

- **Skipped duplicate (`1`):** `K. 387` is already covered by `scarlatti_k387` (`open-scores-classics-nc`, `CC BY-NC-SA 4.0`, IMSLP `536238`) and intentionally omitted here to avoid duplicating position `387`.
- **Standalone LilyPond 2.26.0:** Inlined local `globals.ily` (and `initial-clef-engraver.ily` on `k204b`, `k395`, `k397`, `k398`), normalized a single `\version "2.26.0"` header (4 older files declared `2.24.0`), added `tagline = ##f`, replaced `\include "articulate.ly"` + `\articulate <<` with `\unfoldRepeats <<` (matching `sonata-k204b.ly` and `piano-scarlatti-recovered`), and preserved Knute Snortum copyright headers, notes, repeats, dynamics, pedal, tempi, and ornaments verbatim.
- **`k384.ly` grace-tie split:** Bars 22 & 37 had tied grace notes into trilled chords (`\grace { a32~ } <fs a>4\trill`, `\grace { d16_~ } <b d>4\trill`), leaving 4 trills unlinked under `--strict-ornaments`. Only the grace tie was split into `\tag layout` (tied, verbatim) and `\tag midi` (untied), linking **34/34** trills with `0` issues (`notes=1348`). Bar 21 `\tag layout { \acciaccatura { a8 } }` is untouched.
- **`k386.ly` upstream tag typo:** Preserved verbatim `-\tag mifi \fff` (line 593), which is harmlessly dropped by both `\keepWithTag layout` and `\keepWithTag midi`.
- **Numeric `K.` ordering:** Updated `scripts/repertoire/albums.py` so Scarlatti albums sort strictly by numeric `K.` catalogue number (and letter suffix, e.g., `204a → 204b`), keeping `K. 387` (`F 小调键盘奏鸣曲 · K. 387`) at position 7 inside `K. 381–390` and `K. 30` (*Cat's Fugue*) at position 10 inside `K. 021–030`.
- **Strict check report:** `artifacts/repertoire/scarlatti-k400-open/checks-strict.jsonl` (`25/25` exit 0, `0` errors, `0` ornament issues, `25/25` unique `pitchHash`/`eventHash`, `0` collisions vs existing catalog hashes).
