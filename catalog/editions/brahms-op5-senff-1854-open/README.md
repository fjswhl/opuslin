# Brahms *Piano Sonata No. 3 in F minor, Op. 5* (`brahms-op5-senff-1854-open`, Public Domain)

Standalone absolute-pitch **LilyPond 2.26.0** visual transcription from the globally public-domain **1854 Bartholf Senff first edition** (plate `101`, Röder'sche Officin, Leipzig) of **Johannes Brahms** (d. 1897), *Piano Sonata No. 3 in F minor, Op. 5*. Editorial fingerings omitted; dynamics, hairpins, slurs, ties, articulations, pedal, ottava, and clef transitions transcribed directly from the print.

## Source & License

- **License:** **Public Domain** (Public Domain Mark 1.0, `https://creativecommons.org/publicdomain/mark/1.0/`; composer d. 1897, published 1854)
- **Source scan:** *Sonate (F moll) für das Pianoforte*, Op. 5, First Edition, Bartholf Senff, Leipzig, 1854 (plate `101`; Röder'sche Officin), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Piano_Sonata_No.3,_Op.5_(IA_imslp-sonata-no3-op5-brahms-johannes).pdf)
- **Source PDF URL:** `https://upload.wikimedia.org/wikipedia/commons/2/27/Piano_Sonata_No.3%2C_Op.5_%28IA_imslp-sonata-no3-op5-brahms-johannes%29.pdf`
- **Source PDF SHA-256:** `8ce4c05247d0ba928c2ba0b3305000cd7a43aee8e59837e65b962af2d96ed663`

## Included Movements (`2` Editions, `3,628` Notes, `0` Ornaments)

1. **`brahms_op5_3_scherzo` — *III. Scherzo (+ Trio)*** (work `1657`, album `F 小调第三钢琴奏鸣曲 · Op. 5` / `brahms-47527a31bf97`; PDF pp. 22–26 / printed pp. 20–24, `25` systems; `216` written / `343` unfolded bars via `\repeat segno 2` full `D.S. al Fine`, `2,874` notes, `402.89s`, `0` ornaments, `0` issues).
   - **`.ly` SHA-256:** `2bace27089f3b76571246306ded5aefa37622c4999507c85f49a7f722f4ade02` (frozen `draft1.ly`: `e8bb76f149e7548e2f6c3c231e4f074a09d50601f2dfab2b4e5aef7b021e5a0d`).
   - **Editorial/plate notes:** Uses `\repeat segno 2 { ... \volta 2 \fine \volta 1 { ... } }` so unfolded MIDI plays full Trio repeat + Scherzo return (`343` bars). Preserves Senff 1854 plate readings at `m. 20` RH (`ees'`), `mm. 80/82` 64th grace sweeps in sounding octave under `\ottava #1`, `m. 85` LH (`d`), and `m. 91` RH (`a`).

2. **`brahms_op5_4_intermezzo` — *IV. Intermezzo (Rückblick)*** (work `1657`, album `F 小调第三钢琴奏鸣曲 · Op. 5` / `brahms-47527a31bf97`; PDF pp. 27–28 / printed pp. 25–26, `10` systems; pickup + `53` bars [final bar `3/8` completes `\partial 8`], `754` notes, `96.36s`, `0` ornaments, `0` issues).
   - **`.ly` SHA-256:** `d8e8cb7ce8db4e0c3a378b601150b55a6af9ec6aa6dc85c9a608c42b69d58221` (frozen `draft1.ly`: `9193b93750bbfd2572dee2861a9edd57a4bb8b16d0204b9d9d13b61dd5a82ba7`).
   - **Editorial/plate notes:** `m. 17` LH preserves the engraved 64th-note figure (`f'8. f'64 f' f' f' f'4->~`); `mm. 38–39` hold bass clef in the RH across `m. 39` returning to treble before `m. 40`; `m. 43` beat 4 & `m. 44` preserve the restored octave and 2-head chord voicings.

## Verification

- **Strict check report:** `artifacts/repertoire/brahms-op5-senff-1854-open/checks-strict.jsonl` (`2/2` exit `0`, `0` ornaments, `0` issues).
- **Independent visual sign-offs:** III. *Scherzo* v2 `PASS` (`#350`) and IV. *Intermezzo* v2 `PASS` (`#245`), `0` remaining pitch/accidental/octave/clef/rhythm/engraving defects.
