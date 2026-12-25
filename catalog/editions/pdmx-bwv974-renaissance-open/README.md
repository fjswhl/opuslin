# PDMX Open Selection: Bach *BWV 974* & Rameau/Godowsky *Renaissance No. 3* (`pdmx-bwv974-renaissance-open`, CC0 1.0)

Four verified MusicXML (`.mxl`) editions extracted from [PDMX (`Zenodo 15571083`)](https://zenodo.org/records/15571083) under **CC0 1.0** (`https://creativecommons.org/publicdomain/zero/1.0/`). All composers and arrangers are globally public domain (`Bach` d. 1750, `A. Marcello` d. 1747, `Rameau` d. 1764, `Godowsky` d. 1938). Clean uploader handles; `0` XML copyright leaks.

## Included Works (`4` Editions, `7,861` Unfolded Notes, `69` Ornaments)

1. **Johann Sebastian Bach** (after Alessandro Marcello) — *Concerto in D minor*, BWV 974 (`pdmx_5361595_{01..03}`, uploader `redux02`, split cleanly at `light-heavy` boundaries into `55 + 41 + 127 = 223` bars, `1,561 + 969 + 2,430 = 4,960` unfolded notes, `18 + 26 + 18 = 62` ornaments, D minor `fifths = -1`; new 3-track album `I → II → III`).
   - Normalized `<part-name>` from `'ハープシーコード'` to `'Harpsichord'`; `<instrument-name>` retains `'ハープシーコード'`. `'A = 415'` in upstream subtitle is a tuning note only.
   - Deterministic zip timestamps `(2026,12,25,0,0,0)`.
2. **Jean-Philippe Rameau** (arr. **Leopold Godowsky**) — *2ème Menuet (Renaissance No. 3)* (`pdmx_6387080`, uploader `bebobebo`, `167` bars, `2,901` unfolded notes, `7` ornaments, keys `0 → 3 → 0` A minor/major; new standalone album `文艺复兴组曲 · Renaissance`, keeping `arranger` metadata rendered by `scripts/score-notices.mjs:41`).
   - Existing sibling `lib_c0a7a31cf06fb7` (*Renaissance No. 2*) remains untouched in `Dardanus` (`rameau-0c1f2ddb8253`) to avoid unrelated D1 row churn.
   - Upstream omitted the optional ossia in mm. 160–161; verbatim PDMX file retained.

## Verification

- **Strict check report:** `artifacts/repertoire/pdmx-bwv974-renaissance-open/checks-strict.jsonl` (`4/4` exit 0, `0` errors, `0` ornament issues, `0` hash collisions).
