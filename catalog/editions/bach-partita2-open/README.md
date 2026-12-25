# Bach Partita No. 2 in C minor, BWV 826 — Movement II (Mutopia Public Domain)

`bach_bwv826_02.ly` (*II. Allemande*) is assembled as a self-contained LilyPond 2.26.0 file from the Public Domain [Mutopia Project](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=602) edition (`Mutopia-2006/08/21-602`, archive `2-Partita-lys.zip`, SHA-256 `17b45df84a7459f425f624b2030a713740ecb3dc98246904ff1e4848020fc30d`), typeset by Carl M. Bolstad after *Bach-Gesellschaft*.

- **License:** Public Domain (`https://creativecommons.org/publicdomain/mark/1.0/`).
- **Changes:** Merged `22hub.ly`, `22right.ly`, and `22left.ly` into one self-contained file; upgraded `\version "2.8.4"` + `english.ly` + legacy `override-auto-beam-setting` / `\bar ":..:"` / `\clef G` syntax to LilyPond 2.26.0 (`\language "english"`, modern `Staff.beamExceptions` / `baseMoment` / `beatStructure`, `\bar ":|.|:"`, `\clef treble`).
- **Verification:** Strict `--strict-ornaments` check passed (`0` issues, `5` ornaments). Exact `846/846` match on `pitchHash`, `eventHash`, `pitchOnset` and `pitchOnsetDuration` against the publisher MIDI `22title-hub.mid` (SHA-256 `e98de775b5da42f370a61b60d6ef8399ca711be1c343703608175204e08e9fea`).
- **Pairing:** Combined with existing Public Domain Movement I (`lib_fdf68815526b31`, 91 bars from the same Mutopia `id=602` source) and Movements III–VI in `bach-open-scores-nc` (`CC BY-NC-SA 4.0`) to complete Partita No. 2 (6/6) and the unified `bach-partitas` cycle (6 sets / 39 movements).
