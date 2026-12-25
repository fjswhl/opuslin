# Frescobaldi *Fiori Musicali* — Cleared 30-Score Selection (`frescobaldi-fiori-musicali-nc`, CC BY-NC-SA 4.0)

The 30 MusicXML (`.mxl`) editions in this directory were converted deterministically from the pinned [`DCMLab/frescobaldi_fiori_musicali`](https://github.com/DCMLab/frescobaldi_fiori_musicali) corpus (`e17de917111e900929db785bfa2d0313968ca5d4`, 5 commits ahead of tag `v2.4` / `70dc211cc692` with identical `MS3/`; concept DOI `10.5281/zenodo.14984864` → version record `10.5281/zenodo.14984870`) via **MuseScore Studio 4.7.8** after stripping **`3,610`** analytical `<Harmony>` tags (`0` remaining across all 30 `.mxl` files). Girolamo Frescobaldi (1583–1643) and *Fiori Musicali*, Op. 12 (1635) are globally public domain. All 30 pieces are 2-staff / 1-part manualiter keyboard playable (max 4 voices, optimal two-hand span ≤ 14 semitones, `0` lyrics, `0` pedal staves). Packaged for Opuslin's confirmed noncommercial educational display use under **CC BY-NC-SA 4.0** (`https://creativecommons.org/licenses/by-nc-sa/4.0/`).

## Included Works (`30` Editions, `3` Albums, `13,271` Notes, `44` Ornaments)

1. **`音乐之花：使徒弥撒 · F 12.18–12.33`** (`16` tracks: `frescobaldi_f12_18–f12_33`, upstream MuseScore `5552416`).
2. **`音乐之花：圣母弥撒 · F 12.34–12.45`** (`12` tracks: `frescobaldi_f12_34–f12_45`, upstream MuseScore `5317011`).
3. **`音乐之花：贝加马斯卡与随想曲 · F 12.46–12.47`** (`2` tracks: `frescobaldi_f12_46–f12_47`, separated to match standalone `.mscx` `workTitle`, upstream MuseScore `5317011`).

## Held Items (`17` Excluded, NOT Packaged)

- **`frescobaldi_f12_01–frescobaldi_f12_17`** (*Messa della Domenica*, 17 pieces): **HELD** pending an IMSLP/CC0 alternative or explicit licensing review because upstream MuseScore source `5563581` is listed as `license: None` in DCML's source table and is absent from `PDMX.csv`.

## Disclosed Provenance & Engraving Notes

- **License metadata discrepancy:** No root `LICENSE` file exists in `DCMLab/frescobaldi_fiori_musicali`. `README.md`, `.zenodo.json`, and Zenodo record `10.5281/zenodo.14984870` declare **`CC BY-NC-SA 4.0`**, while `CITATION.cff` line 66 states `CC-BY-NC-4.0`. This manifest applies the stricter ShareAlike `CC BY-NC-SA 4.0`.
- **README source-table swap (`5563581` ↔ `5317011`):** DCML `README.md` lines 199–203 swap `5563581` and `5317011` relative to per-file `.mscx <metaTag name="source">` and `metadata.tsv`. Per-file metadata confirms `f12_01–17` = `5563581` (`None`, held), `f12_18–33` = `5552416` (`CC0` in README; `PDMX.csv` marks `cc-zero` with `license_conflict=True`, `subset:all_valid=True`), and `f12_34–47` = `5317011` (`CC0` in README; absent from `PDMX.csv`). Embedded MXL `<rights>` carries only `'1635'` / `'MDCXXXV'`.
- **MuseScore Studio 4.7.8 `--force` flag:** `frescobaldi_f12_28` (13 bars, 197 notes, 20/20 ties) and `frescobaldi_f12_29` (70 bars, 783 notes, 38/38 ties) returned `rc=40` without `-f` on both raw and Harmony-stripped `.mscx`; exported cleanly with `-f` and verified `0` diffs against DCML `notes/*.notes.tsv` with balanced ties.
- **`frescobaldi_f12_43`:** Stray trailing `F8vb` clef at m. 14 exists only in upstream `.mscx` and was **dropped** by MuseScore Studio 4.7.8 on MusicXML export (MXL contains only `G/2` and `F/4` at m. 1).
- **`frescobaldi_f12_44`:** Preserves upstream title typo (`'non senza toccarla'` instead of `'senza toccarla'`) and the 2-bar *quinta parte* motto incipit (`MIDI 33, 36, 36, 35, 40, 33`, matching `notes.tsv` 100%); MXL emits plain `F/4` at m. 1 (no `clef-octave-change="-1"`) plus a redundant `F/4` at m. 3.

## Verification

- **Strict check report:** `artifacts/repertoire/frescobaldi-fiori-musicali-nc/checks-strict.jsonl` (`30/30` exit 0, `0` parse errors, `0` ornament issues, `30/30` unique `pitchHash`/`eventHash`, `0` collisions vs existing catalog hashes).
