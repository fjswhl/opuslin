# DCML Keyboard Corpora: Couperin, Handel & C. P. E. Bach (`couperin-handel-cpe-bach-nc`, CC BY-NC-SA 4.0)

The 80 MusicXML (`.mxl`) editions in this directory were converted deterministically from pinned [DCMLab](https://github.com/DCMLab) corpora via **MuseScore Studio 4.7.8** after stripping **`12,258`** analytical `<Harmony>` tags (`0` remaining across all 80 `.mxl` files). All three composers are globally public domain (`Couperin` d. 1733, `Handel` d. 1759, `C. P. E. Bach` d. 1788). Packaged for Opuslin's confirmed noncommercial educational display use under **CC BY-NC-SA 4.0** (`https://creativecommons.org/licenses/by-nc-sa/4.0/`).

## Included Works (`80` Editions, `23` Albums, `88,886` Notes, `2,203` Ornaments)

| Repository | Tag / Pinned Commit | Zenodo DOI | Included | Clean / Notices / Skipped | Notes |
| --- | --- | --- | --- | --- | --- |
| `DCMLab/couperin_clavecin` | `v2.4` / `3bd00fc56d34` | `10.5281/zenodo.14984598` | **9** (complete *L'Art de toucher le clavecin*, 1717; 1 album) | `9` clean / `0` notices / `0` skipped | `3,749` |
| `DCMLab/handel_keyboard` | `v2.4` / `d3b42765e0d2` | `10.5281/zenodo.14996996` | **6** (*Suite in E major*, `HWV 430d` *The Harmonious Blacksmith*: Aria + Vars. I–V; 1 album) | `6` clean / `0` notices / `0` skipped | `2,195` |
| `DCMLab/cpe_bach_keyboard` | `v2.2` / `4b3511eab12b` (note: `.zenodo.json` lists `v1.0`) | `10.5281/zenodo.14996326` | **65** (`Wq. 50/55/56/57` Sonatas & Rondos + `Wq. 112–119` Fantasias; 21 albums) | `23` clean / `42` notices / `1` skipped | `82,942` |

## Attribution & Upstream Notices

- **Couperin upstream copyright (`9/9`):** All 9 `couperin_clavecin` MSCX files retain their upstream Musicalion copyright tag `© Les Éditions Outremontaises, 2005 (CC BY-NC 4.0)` verbatim in `<rights>` inside each `.mxl` and attributed in `edition` and `transcriber`. DCML re-licensed the annotated corpus under `CC BY-NC-SA 4.0`.
- **C. P. E. Bach typesetter credits (`4` files):** `cpe_bach_wq117n12` and `cpe_bach_wq55n04a/b/c` originate from MuseScore catalogue typesetters (`lautebk`, `user/30662474`) rather than Anna Yuferova / Packard Institute; per-file `transcriber` and `sourceUrls` credit them accurately.
- **Version tag discrepancy:** `DCMLab/cpe_bach_keyboard` Git tag `v2.2` (`4b3511eab12b`) carries `.zenodo.json` version `v1.0`.
- **Skipped duplicate (`1`):** `cpe_bach_wq113n03` (`Wq. 113/3`, `H. 195`, 7 bars, strict-clean) duplicates existing CC0 `lib_55ec6b01cef14e` (`catalog/collections/keyboard-library.json`, *Fantasia in D minor, H. 195*, 7 bars) and is intentionally omitted.
- **Kept movement with standalone alternate:** `cpe_bach_wq55n03c` (`Wq. 55/3` III. *Cantabile*, `H. 245`, 68 bars / `bars: 69` incl. pickup) is retained so Sonata `Wq. 55/3` remains complete `3/3`; existing CC0 `pdmx_5671041` (*Rondo espressivo*, `H. 245`, 53 bars, `catalog/collections/piano-repertoire.json`) remains available as a standalone alternate edition.

## Ornament Notices (`38` Clean / `42` Authentic Upstream Notations / `0` Parse Errors)

All `42` `--strict-ornaments` notices occur inside `cpe_bach_keyboard` and represent authentic upstream C. P. E. Bach notations preserved verbatim (`0` parse errors across `80/80`):

- **`490` stacked ornament groups total** across `39` files: `324` matched by `isTrilledTurn()` + `166` flagged (`139` reversed `turn` + `inverted-mordent`, `22` with cautionary `<accidental-mark>`, `5` with `<inverted-turn/>`).
- **`7` ornaments on `<tied type="stop"/>` continuation notes** across `6` files (`wq117n14`, `wq50n03c`, `wq55n02a`, `wq55n03b` ×2, `wq55n04b`, `wq57n04b`).
- **`2` `<other-ornament smufl="ornamentBottomLeftConcaveStroke"/>` + `<wavy-line>`** symbols in `cpe_bach_wq56n03` (mm. 132 & 134).

## Verification

- **Strict check report:** `artifacts/repertoire/couperin-handel-cpe-bach-nc/checks-strict.jsonl` (`80/80` parsed, `0` errors, `38` clean / `42` documented upstream notices, `80/80` unique `pitchHash`/`eventHash`, `0` collisions against existing catalog hashes).
- **Ordering rules:** Updated `scripts/repertoire/albums.py` so `Handel HWV 430d` orders `Aria → Var. I..V` and `C. P. E. Bach` `Wq.` albums order strictly by numeric `Wq. n/m` (fixing `Wq. 56`, `Wq. 57`, and `Wq. 112–119`).
