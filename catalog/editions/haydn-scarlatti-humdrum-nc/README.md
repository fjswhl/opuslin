# Haydn & Scarlatti Humdrum Corpora (`haydn-scarlatti-humdrum-nc`, CC BY-NC-SA 4.0)

The 39 deterministic MusicXML (`.mxl`) editions in this directory were converted from pinned Craig Stuart Sapp (`craigsapp`) Humdrum `**kern` repositories via **`verovio 6.5.0`** (`humlib` `**kern → MEI`) and **MuseScore Studio 4.7.8** (`-f`, `MEI → MusicXML 4.0`), followed by a deterministic Python post-processor (injecting `<sound tempo>` from source `*MM`, setting `<creator>`/`<rights>`/`<work-title>`, uniform zip timestamps `(2026,12,25,0,0,0)`). Both composers are globally public domain (`Haydn` d. 1809, `Scarlatti` d. 1757). Packaged under **CC BY-NC-SA 4.0** (`https://creativecommons.org/licenses/by-nc-sa/4.0/`), matching each repository's `LICENSE.txt` and embedded `!!!YEM:` headers.

## Included Works (`39` Editions, `25` Albums, `88,363` Unfolded Notes, `1,277` Ornaments)

| Repository | Pinned Commit | Included | Complete / Merged Highlights |
| --- | --- | --- | --- |
| `craigsapp/haydn-piano-sonatas` | `299abc8f11eed4982f9fcddf2fc519b7b50b6214` (Universal Edition 1–4, 1901 PD) | **21** movements across **14** albums | Completes **4 sonatas**: `Hob. XVI:12` (`3/3`), `Hob. XVI:14` (`3/3`), `Hob. XVI:51` (`2/2`), `Hob. XVI:52` (`3/3`); merges `Hob. XVI:20` III (`haydn_hob16_20_3`) into existing `haydn-35d95745e11f` alongside Mvt I (`pdmx_6135332`, `I → III`, Mvt II still missing); adds 9 single mvts (`6 I`, `13 I`, `22 I`, `33 I`, `36 I`, `37 I`, `38 III`, `45 III`, `49 I`). |
| `craigsapp/scarlatti-keyboard-sonatas` | `567731b13020802a422bd5aa49347ee3dac3ea25` (Ricordi/Longo, 1906–1913) | **18** sonatas (`K > 400`) across **11** decade albums | `K. 406, 408, 425, 434, 442, 450, 461, 470, 476, 478, 492, 498, 502, 512, 513, 514, 525, 534`, grouped into `K. 401–410`..`K. 531–540` and merged cleanly in numeric `K.` order with existing `K. 466`, `K. 491`, `K. 526`, `K. 531`, `K. 532`. |

## Scarlatti / Longo (d. 1945) Rights Layer & Stripping Disclosure

- **Jurisdiction summary:** Underlying Scarlatti compositions (d. 1757) are globally public domain. Alessandro Longo (1864–1945) published *Opere complete per clavicembalo* (Milan: Ricordi, 1906–1913): **US PD** (pre-1931 publication); **EU/UK/Berne+70 PD** since 2016-01-01.
- **Editorial layer stripped prior to conversion (`0/18` leaks):** All `**dynam` spines (`935`), `*ped`/`*Xped` (`223`), `!LO:(PED|HP|DY|TX)` editorial text (`8`: `rall.`, `rit.`, `deciso`, `cres.`, `dim.`), parenthetical BPM strings (`20`), and visible `*MM` lines (`20`) were stripped before Verovio export (`0` source fingerings existed). `0/18` Scarlatti MXLs carry `<dynamics>`, `<wedge>`, `<pedal>`, `<fingering>`, `<metronome>`, or editorial markings. Invisible `<sound tempo>` playback speeds are retained solely for realistic playback.
- **Residual elements retained:** Slurs, articulations, ornaments, Longo textual choices, `!!!OMD:` headings (incl. `K. 478` *Andante cantabile*, `K. 534` *Cantabile*, `K. 502` *Allegro (Le crome si valutino come nel 3/8)*), and **24 lines of `+` optional-note tokens** across 7 files (`K. 434` [1], `450` [11], `470` [2], `476` [2], `513` [4], `525` [1], `534` [3]), exported as normal pitched `<note>`s (MuseScore drops `color="silver"`, `0` `<cue/>`, `0` literal `'+'`).

## Exclusions

- **Haydn (`4`):** `sonata42-3.krn` (`Hob. XVI:27` III, dup of `mutopia_187`), `sonata52-3.krn` (`Hob. XVI:39` III, dup of `haydn_hob16_39_3`), `sonata53-3.krn` (`Hob. XVI:34` III, dup of Batch 8F `pdmx_5310389_03`), `sonata45-3a.krn` (`Hob. XVI:30` III Theme-only excerpt, 17 bars without variations).
- **Scarlatti (`47`):** `L164K491.krn` (`K. 491` / `L. 164`, 87 bars, dup of **`lib_7c112e56884c56`** — **`CC BY-SA 4.0`**, Mutopia/Noctave; note D major `*k[f#c#]` despite `OTL` `"C major"` typo), plus all `46` files with `K <= 400` (100% covered by existing catalog + Wave 9A `scarlatti-k400-open`).

## Conversion Restoration & Source Notes

- **`159` trailing grace notes restored from MEI** across 17 files dropped by MuseScore Studio 4.7.8's MEI importer (`0/39` grace mismatches vs raw `.krn` and MEI, incl. `scarlatti_k514` `0→32`, `haydn_hob16_13_1` `0→14`, `haydn_hob16_45_3` `1→17`, `haydn_hob16_14_1` `26→46`; `haydn_hob16_52_2` kept all `53/53` natively).
- **3 converter ornament fixes:** `haydn_hob16_37_1` m. 34 (`trill-mark`+`wavy-line` moved from rest onto `B5`), `haydn_hob16_12_1` m. 12 (redundant tie-stop `trill-mark` removed, keeping `wavy-line`), `scarlatti_k470` m. 144 (`4→1` deduplicated `<inverted-mordent placement="below"/>` on `F#5`). `scarlatti_k425` keeps all 4 grace-tied trills (`mm. 48, 56, 126, 134`).
- **3 minor raw `.krn` multiset diffs verified musically valid:** `haydn_hob16_33_1` m. 61 (`bSSsb`/`eSSse` source typos resolved by Verovio to match parallel m. 65 `B5`/`E5`), `haydn_hob16_52_3` **`m. 34→35`** (tied `eee-` across barline kept as `E♭6`), `scarlatti_k406` m. 54 (`4.f^fT` exported as `F5` with `<accent/>`+`<trill-mark/>`).
- **Metadata typos fixed:** `Allgero.` → `Allegro.` (`sonata13-1`, `sonata59-1`), `Finale.:` → `Finale:` (`sonata12-3`).

## Verification

- **Strict check report:** `artifacts/repertoire/haydn-scarlatti-humdrum-nc/checks-strict.jsonl` (`39/39` exit 0, `0` errors, `0` ornament issues, `39/39` unique `pitchHash`/`eventHash`, `0` collisions vs existing catalog hashes).
