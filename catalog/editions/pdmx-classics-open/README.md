# PDMX Classics Open (`Zenodo 15571083`, CC0 1.0)

The 63 verified MusicXML (`.mxl`) editions in this directory were extracted from the revised [PDMX dataset](https://zenodo.org/records/15571083) (`cc-zero` / **CC0 1.0**, `https://creativecommons.org/publicdomain/zero/1.0/`). All 19 composers are globally public domain (died `<= 1938`), and early-20th-century works have confirmed pre-1931 first publication dates (Kosenko Op. 19 pub. 1930 Kyiv, Godowsky Study on Chopin Op. 25/1 pub. 1899/1903, Respighi *Tre preludi* pub. 1922 UE, Carl Nielsen CNW 85 pub. 1905, Blumenfeld Op. 23 pub. 1897, Lyapunov Opp. 6/26/27 pub. 1896/1906/1908). Zero modern copyright claims or lyrics appear in any packaged `.mxl`.

## Included Works (63 Editions, `83,009` Total Notes)

- **Main selection (`33` editions, `73,073` notes):**
  - **Sergey Lyapunov** (4): *Piano Sonata in F minor*, Op. 27 (`pdmx_3667071`, IMSLP `4878`), *Chant d'automne*, Op. 26 (`pdmx_5072469`, IMSLP `25233`), *7 Préludes*, Op. 6 Nos. 1 & 6 (`pdmx_3777426`, `pdmx_5327706`).
  - **Mily Balakirev** (1): *Tarantella in B minor* (`pdmx_5853040`, IMSLP `29800`; sparse dynamics noted).
  - **Ottorino Respighi** (1): *Three Preludes on Gregorian Melodies* (`pdmx_3577301`; genuine 3-staff `m.d.`/`m.s.` notation).
  - **Enrique Granados** (1): *8 Valses poéticos — Coda* (`pdmx_5379928`, joins `granados-8d54eb269ea3`).
  - **Viktor Kosenko** (3): *11 Études in the Form of Old Dances*, Op. 19 Nos. 2, 9 & 10 (`pdmx_6114103`, `pdmx_6119666` genuine 3-staff C1–C2 pedal bass mm. 82–88, `pdmx_6119786`).
  - **Felix Blumenfeld** (2): *Suite Polonaise No. 1*, Op. 23 Nos. 3 & 4 (`pdmx_6210150`, `pdmx_6258536`).
  - **Élisabeth Jacquet de La Guerre** (9): *Suite in D minor* (1687, `EJG.01`, 7 mvts `pdmx_5960244..5954695`, IMSLP `1652733`), plus *Sarabande en la mineur* (`pdmx_5943073`) and *Menuet en sol mineur* (`pdmx_5940285`).
  - **Carlos Seixas** (1): *Toccata in G minor* (`pdmx_5516968`).
  - **Girolamo Frescobaldi** (1): *Partite sopra Folia*, F 2.16 (`pdmx_5702951`).
  - **Johann Jakob Froberger** (1): *Lamento Ferdinand III*, FbWV 633 (`pdmx_5540620`).
  - **Louis-Claude Daquin** (1): *Le Coucou* in E minor (`pdmx_5909342`, IMSLP `1408142`; embedded typesetting credit `"Transcribed by Daniel Antat"`).
  - **Dietrich Buxtehude** (1): *Canzonetta in D minor*, BuxWV 168 (`pdmx_5712756`; manualiter lowest note G2, XML part-name `"Pipe Organ"`).
  - **Jean-Philippe Rameau** (1): *Premier Livre* (1706), *1. Prélude* (`pdmx_5628851`, joins `rameau-1216b6a3169c`).
  - **C. P. E. Bach** (1): *Solo per il cembalo*, H. 16 / BWV Anh. 129 (`pdmx_5719823`).
  - **Louise Farrenc** (1): *Étude No. 2 in A minor*, Op. 50 (`pdmx_6231265`).
  - **Carl Nielsen** (1): *Dream About "Silent Night"*, CNW 85 (`pdmx_5340526`, IMSLP `698335`; distinct from `Ludolf Nielsen`).
  - **Josef Rheinberger** (1): *Präludium*, Op. 14 No. 1 (`pdmx_5687010`).
  - **Franz Schubert** (1): *Five German Dances / Ländler*, D. 366 (`pdmx_1104476`).
  - **Leopold Godowsky** (1): *Study No. 4 on Chopin's Étude Op. 25 No. 1 (LH)* (`pdmx_2448231`; cue-sized accompaniment notes mm. 1–47 resolving cleanly mm. 48–49, no double-sounding ossia).
- **Bonus variation cycle (`30` editions, `9,936` notes):**
  - **Dietrich Buxtehude** — *Aria "La Capricciosa" and Variations*, BuxWV 250 (`pdmx_5791456..5917172`, IMSLP `1091063`, G major `+1` key signature): Aria + 29 of 32 variations (**missing Var. I, XI, XII**; ordered numerically, not tracked as a complete 32-variation series).

## Redaction, Template Typos & Excluded Items

- **Uploader redaction:** `pdmx_5516968`, `pdmx_5540620`, `pdmx_5712756`, and all 30 `BuxWV 250` files had an offensive upstream MuseScore handle; manifest metadata stores `"MuseScore CC0 contributor"` and clean canonical URLs (`https://musescore.com/scores/<id>`). All 63 `.mxl` XML zips were deep-scanned and contain zero leaks.
- **Curated titles preserved over embedded XML template typos:** `BuxWV 250` (`"in G Minor"`), `BuxWV 168` (`"Chaconne in C Minor"`), Seixas (`"G Major"`), Godowsky (`"Op. 10 No. 25"`), Jacquet de La Guerre mvts 5–7 (`"Courante"`), Blumenfeld Op. 23/4 (`"Krakovienne"`), Lyapunov Op. 6/6 (`"Op.6-5"`).
- **Duplicates skipped (5, already in `catalog/seed/manifest.json`):** Satie `5472726`, `6319492`, `6319493` (*Gymnopédies 1–3*), `6113833` (*Gnossienne 1*); Liszt `6346858` (*Consolation 4*).
- **Rejected (1):** Galuppi `5889228` (*Sonata VI, T. 27 Andante* — uploader altered score with personalised ornamentation).
- **Held for review (14, not packaged):** 7 ossia multi-staff scores (`5220385`, `5413794`, `5965664`, `5976041`, `6114129`, `6119664`, `6253463`), Seixas `5240137` (36 stacked ornament warnings), Soler `5023258` (key-sig bug), Mussorgsky `6293606` (WIP), Haydn `5310389` (overlaps existing Mvt I `pdmx_6112463`), Telemann `6281176`/`6281761`/`6281302` (mislabeled single mvts).
- **Strict check report:** `artifacts/repertoire/pdmx-classics-open/checks-strict.jsonl` (`63/63` exit 0, `0` issues, `63/63` unique `pitchHash`/`eventHash`, `0` collisions vs existing catalog hashes).
