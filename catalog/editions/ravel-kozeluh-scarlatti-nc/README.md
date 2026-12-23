# Ravel *Miroirs*, Koželuch *Piano Sonatas* & Scarlatti *K. 40 / K. 94* (DCML noncommercial batch)

All 55 MusicXML (`.mxl`) editions in [`ravel-kozeluh-scarlatti-nc.json`](../../collections/ravel-kozeluh-scarlatti-nc.json) are sourced from three pinned [DCML](https://github.com/DCMLab/dcml_corpora) repositories under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) (for the project's confirmed noncommercial display use), with analytical `<Harmony>` Roman-numeral tags stripped and converted to MusicXML 4.0 via MuseScore Studio 4.7.8 as deterministic MXL:

- **Maurice Ravel · *Miroirs*, M. 43 (Nos. I–IV, 4/5 movements, IMSLP `4225`):** from [`DCMLab/ravel_piano`](https://github.com/DCMLab/ravel_piano/tree/5a97ccee5383a87dc38688733a59dba499ef44d9) (v2.3, Zenodo DOI `10.5281/zenodo.14997064`; upstream transcriber PhilTA, annotations Adrian Nagel). Movement V (*La vallée des cloches*) is missing upstream.
- **Leopold Koželuch · 18 Keyboard Sonatas (49 movements, Opp. 8, 10/13, 15, 17, 20, 26 & 30; debuts composer #232):** from [`DCMLab/kozeluh_sonatas`](https://github.com/DCMLab/kozeluh_sonatas/tree/23c1983a48809647af1a08d54b1fade39ec93995) (v2.4, Zenodo DOI `10.5281/zenodo.14997015`; upstream typesetter Daniel Bernhardsson, annotations Adrian Nagel).
- **Domenico Scarlatti · Keyboard Sonatas K. 40 (`332496`) and K. 94 (`334686`):** from [`DCMLab/scarlatti_sonatas`](https://github.com/DCMLab/scarlatti_sonatas/tree/7750a6086db69c48e5e65f71565d24bd0f68513a) (v2.4, Zenodo DOI `10.5281/zenodo.13844105`; upstream typesetter Tom Schreyer). Completes `K. 031–040` (`10/10`) and advances `K. 091–100` (`9/10`).

## Source-level ornament & tremolo notices

Strict checking (`scores:check --strict-ornaments`) parsed all 55 files with 0 errors, 55/55 unique `pitchHash` fingerprints (`180,741` notes) and 48 clean strict passes; 7 upstream notations were preserved verbatim:

- `kozeluh_09op08no1a.mxl` (9 bars) & `kozeluh_14op13no2b.mxl` (1 bar): stacked `<inverted-mordent />` + `<trill-mark />`.
- `kozeluh_11op10no1a.mxl` & `kozeluh_25op26no1c.mxl`: single-note eighth tremolo abbreviations (`<tremolo type="single">1</tremolo>`).
- `kozeluh_16op15no1b.mxl`: `<turn />` with cautionary upper/lower accidentals.
- `ravel_miroirs_1.mxl` & `ravel_miroirs_3.mxl`: fingered 32nd-note `<tremolo type="start/stop">3</tremolo>` passages.

All source SHA-256 and final MXL SHA-256 digests are recorded in the manifest.
