# Mutopia Open Selection: Alkan Op. 31/8 & Froberger *Suite VII*, FbWV 607 (`mutopia-alkan-froberger-open`)

Five verified standalone LilyPond 2.26.0 editions from [`MutopiaProject/MutopiaProject`](https://github.com/MutopiaProject/MutopiaProject) (pinned commit `6cf8b654c687601ac4d1142184ace165f72d8cb8`). Both composers are globally public domain (`Alkan` d. 1888, `Froberger` d. 1667).

## Included Works (`5` Editions, `1,984` Notes, `0` Ornaments)

1. **Charles-Valentin Alkan** — *Chanson de la Folle au Bord de la Mer*, Op. 31 No. 8 (`mutopia_2232`, `alkan_op31_8.ly`, **CC BY-SA 4.0**, `Anonymous`, `Mutopia-2018/09/24-2232`, A. M. Schlesinger 1847; merges into `alkan-c4b49f44cec1`, ordered `1 → 2 → 8 → 15 → 24`).
   - Updated `\version "2.18.2"` → `"2.26.0"`. Preserves visual `\bar` repeats (MIDI plays straight through) and upstream subtitle typo `'Wahusinningen'`.
2. **Johann Jakob Froberger** — *Suite VII in E minor*, FbWV 607 (`froberger_fbwv607_{1..4}`, **CC0 1.0**, `Alexandre Benéteau`, `Mutopia-2013/02/21-353`, Schott *Libro Quarto* 1656; new 4-track album preserving 1656 order *Allemande → Gigue → Courante → Sarabande*).
   - Split `Suite7.ly` at movement lines (`31–226`, `229–343`, `345–455`, `457–621`), updated `\version "2.16.1"` → `"2.26.0"`, replaced `\include "italiano.ly"` with `\language "italiano"`, set `tagline = ##f`. Retains harmless upstream `% FIXME : chord accros the two staves` comment in *Gigue* and visual `\bar` repeats.

## Exclusions & Notes

- **9 optional Couperin `CC BY 2.5` upgrade drafts** (*L'Art de toucher le clavecin*, `Mutopia-2007/01/07-907`) are intentionally omitted because they duplicate Wave 9B/9C's cleaner DCML `couperin_00..08` editions.
- **Strict check report:** `artifacts/repertoire/mutopia-alkan-froberger-open/checks-strict.jsonl` (`5/5` exit 0, `0` errors, `0` ornament issues, `0` hash collisions).
