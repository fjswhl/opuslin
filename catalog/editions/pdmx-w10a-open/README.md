# PDMX Wave 10A Open Selection (`pdmx-w10a-open`, 8 `CC0 1.0` + 1 `Public Domain Mark 1.0`)

Nine verified MusicXML (`.mxl`) editions extracted from [PDMX (`Zenodo 15571083`)](https://zenodo.org/records/15571083) and deterministically repackaged (`zip dt 2026-12-25 00:00:00`). All composers are globally public domain (`Schumann` d. 1856, `Granados` d. 1916, `Frescobaldi` d. 1643). Clean uploader handles; `0` XML copyright leaks; `0` hash collisions across the existing catalog.

## Included Works (`9` Editions, `5,251` Unfolded Notes, `2` Ornaments)

### `CC0 1.0` (`https://creativecommons.org/publicdomain/zero/1.0/`, 8 editions)

1. **Robert Schumann** — *Carnaval* Op. 9 No. 12 *Chopin* (`pdmx_1116201`, uploader `hmscomp`, `15` printed / `28` played bars via repeat barlines + 1st/2nd endings, `440` notes, `70.37s`). Aligned to `"collection": "狂欢节 · Op. 9"` to merge with existing `pdmx_5461563` (*Pause*) inside `schumann-405c5e22017b` (ordered `No. 12 Chopin → Pause`).
2. **Robert Schumann** — *Fantasiestücke* Op. 12 No. 1 *Des Abends* (`pdmx_6371395`, uploader `naosetuh`, `89` printed / `105` played bars, `1,020` notes, `178.29s`). **Conflict audit cleared:** PDMX `license_conflict=True` audited against MuseScore metadata (`cc-zero`, `is_public_domain=True`, `copyright_details=[]`, `opened_dispute=False`) and XML `<rights>Public Domain</rights>`. Duplicate secondary 8th-note stems from the Breitkopf & Härtel IMSLP print were omitted by the uploader; m. 89 is an intentional silent final rest measure after the m. 88 fermata. Opens new 1-track album `幻想曲集 · Fantasiestücke, Op. 12`.
3. **Enrique Granados** — *8 Valses poéticos* (`6` net-new `OpenScore (CC0)` editions from IMSLP #529726, 1900; uploader `OpenScore Transcriptions (transcribed by KiwiDalang)`), joining held `pdmx_5367167` (No. 5), `pdmx_5368220` (No. 7), and `pdmx_5379928` (Coda) to complete **`9/9`** inside `granados-8d54eb269ea3` (`诗意圆舞曲`, ordered `引子 → 1–7 → 尾声` via `scripts/repertoire/albums.py`):
   - `pdmx_5402615` (*Introducción*, `62` bars, `863` notes) — **stripped 3 stray non-musical MuseScore forum URL `<words>`** (`https://musescore.org/en/node/280969` at mm. 10, 16, 38); zero musical content altered.
   - `pdmx_5402631` (No. 1 *Melodico*, `48` bars, `448` notes) — verified genuine A-major opening (`A4-A4-B4-C#5-D5 | E5-E5-F#5`); unverified commenter note disclosed (m. 17 beat 3 LH rest, mm. 18–20 bass downbeats), left unaltered pending print scan.
   - `pdmx_5402632` (No. 2 *Tempo de Vals noble*, `64` bars, `487` notes).
   - `pdmx_5402634` (No. 3 *Tempo de Vals lento*, `40` bars, `286` notes).
   - `pdmx_5402637` (No. 4 *Allegro humoristico*, `32` bars, `288` notes).
   - `pdmx_5402641` (No. 6 *Quasi ad libitum (sentimental)*, `48` bars, `307` notes) — unverified commenter note disclosed (m. 28 beat 1 RH top note is `G#5` in XML; commenter suggests `F#5`), left unaltered pending print scan.

### `Public Domain Mark 1.0` (`https://creativecommons.org/publicdomain/mark/1.0/`, 1 edition)

4. **Girolamo Frescobaldi** — *Toccata terza* (`pdmx_4803757`, uploader `MrHalfstep`, `32` breve-length bars = `64` `4/4` bars, `1,112` notes, `2` ornaments, `213.33s`). Corrected catalogue identification from *Secondo libro* (`F 3.03`, D major) to **`Il primo libro di toccate` (1615, rev. 1637, `F 2.03`)**, G Dorian (1 flat) opening `G-B♭-D` to G-major Picardy cadence. Preserves 2 braced unnamed 1-staff organ parts (`prog 17`, forced to piano with `drawPartNames: false` at render time) and `light-light` final barline. Merges with `pdmx_5702951` (`CC0 1.0`) inside `frescobaldi-a3c069bf9258` (`键盘作品选 · Frescobaldi`, per-track `notices`).

### Added in Wave 10B (`CC0 1.0`, unblocked by `f33beb0`)

5. **Girolamo Frescobaldi** — *Messa della Domenica* XIV. *Canzon dopo l'Epistola*, `F 12.14` (`pdmx_4712961`, uploader `SpaceGuru5`, `59` bars, `761` notes, `1` ornament / `8` extraAttacks, `131.08s`). License conflict audit cleared (`cc-zero`, `copyright_details=[]`, `opened_dispute=False`, XML `<rights>1635</rights>`). Preserves 3-staff pipe-organ layout (`8` optional organ-pedal octave-doubling notes `E1–F2` on staff 3: `m.17 D2, m.36 F2/D2, m.37 E2, m.38 E2/E1, m.39 A1, m.59 D2`). Unblocked by commit `f33beb0` (`src/engine/scoreStructure.ts:17,27`), which now assigns staff-3 organ pedal notes to `'left'` hand. Opens `音乐之花：主日弥撒 · F 12.01–12.17`.

## Held / Excluded

- **Excluded (5):** `5608925` (exact dup of `lib_cc3cb88051e620`), `5402640` (exact `pitchHash` dup of `pdmx_5367167`), `5402642` (dup of `pdmx_5368220`), `5402644` (dup of `pdmx_5379928`), `5915573` (brass quintet Trumpet 2 arrangement).
- **Held (`asap-dataset` `Haydn/Keyboard_Sonatas/50-1_no_repeat`):** Omits exposition/closing repeats and lacks verifiable rights/provenance (`Plantin MT Std` Sibelius→MuseScore import signature, no `<rights>` or uploader).

## Verification

- **Strict check report:** `artifacts/repertoire/pdmx-w10a-open/checks-strict.jsonl` (`9/9` exit 0, `0` errors, `0` ornament issues, `0` hash collisions).
