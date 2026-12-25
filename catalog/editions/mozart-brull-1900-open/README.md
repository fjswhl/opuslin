# Mozart U.E. 238 Visual Transcriptions (`mozart-brull-1900-open`, Public Domain)

Four standalone absolute-pitch **LilyPond 2.26.0** visual transcriptions of **Wolfgang Amadeus Mozart** (d. 1791) prepared strictly visually from the globally public-domain **Ignaz Brüll (1846–1907)** Universal Edition volume (**U.E. 238**, Wien–Leipzig, 1900) — completing **7/7 U.E. 238** coverage across the catalog alongside already-held `K. 397`, `K. 485`, and `K. 616`. Editorial fingerings omitted; Mozart's printed dynamics, hairpins, slurs, ties, articulations, pedal markings, grace notes, ornaments, repeats, and key/clef transitions preserved.

## Source & License

- **License:** **Public Domain** (Public Domain Mark 1.0, `https://creativecommons.org/publicdomain/mark/1.0/`)
- **Source scan:** *Fantasien und Rondos für Pianoforte*, Universal Edition U.E. 238 (plate `U.E. 238. 339`), Wien–Leipzig, 1900, ed. Ignaz Brüll, via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Fantasien_und_Rondos_-_fur_Pianoforte(1900)_--_BY-NLB-br0000219474_--_6344826.pdf)
- **Source PDF URL:** `https://upload.wikimedia.org/wikipedia/commons/f/f7/Fantasien_und_Rondos_-_fur_Pianoforte%281900%29_--_BY-NLB-br0000219474_--_6344826.pdf`
- **Source PDF SHA-256:** `bd4c37dec8304ffaf99bee77a98f41aab35934bbafc7a051b55dfd3b3f3dc459`

## Included Works (`4` Editions, `14,567` Notes, `46` Ornaments)

1. **`mozart_k475` — *Fantasia in C minor, K. 475*** (work `1868`, album `C 小调幻想曲 · K. 475`; PDF pp. 6–15 / printed pp. 2–11; `179` bars + `1` cadenza = `180` entries, `3,771` notes, `649s`, `2` ornaments, `0` issues).
   - **`.ly` SHA-256:** `b1bd22e66b6dd1c4cf37a9b0bb1fc4f0705f1e1e055a3e47ec8abe2bed3070e1` (frozen `draft1.ly`: `b7e24d7dc102187da56e6ee7b6bd153a907851d4a5df44af6097b4fcc09d64ae`).
   - **Zero ASAP XML consulted:** transcribed strictly visually from the Brüll 1900 PD scan (ASAP `Mozart/Fantasie_475` remained on rights hold).
   - **Editorial/plate notes:** `p14 m. 167` LH beat 2.5 preserves U.E. 238's literal `fes'16` (flat belly printed in `F4` space); `p07 m. 20` RH run 1 (`g32 a b c' d' c' | a16`) reflects tight engraving around `C4`/`A3` ledgers.

2. **`mozart_k511` — *Rondo in A minor, K. 511*** (work `116942`, album `A 小调回旋曲 · K. 511`; PDF pp. 46–53 / printed pp. 42–49, `53` systems; `182` bars + pickups, `3,616` notes, `713.44s`, `19` ornaments, `0` issues).
   - **`.ly` SHA-256:** `c61c2beaa380933e8c0006912ba53fb90603764dad186e322b395de3dfabd2ae` (frozen `draft1.ly`: `dfa7200194a52735e3e330fecd59336e09439d57fd9a4ec02538bbc42b3ae41f`).
   - **Editorial/plate notes:** Includes `\repeat volta 2` around `mm. 89–97` in the A-major episode (`:||` dots verified at 4x on `page-50.png`); F-major episode uses 0 sharps/flats with explicit accidentals per Brüll 1900; turns place `#` below `~` where printed.

3. **`mozart_k396` — *Fantasia in C minor, K. 396*** (work `105980`, album `C 小调幻想曲 · K. 396` / `mozart-ae52a49f808f`; PDF pp. 20–25, `42` systems; `73` complete `4/4` bars, `2,797` notes, `336.35s`, `22` ornaments, `0` issues).
   - **`.ly` SHA-256:** `ed1e1e0245378bd6d40e2b01c05f147a5c8b5a9b9bccda0f650a00b9f674bb57` (frozen `draft1.ly`: `b551626ab3cbd7122d2f6bd4dd6a94b465fc5b441f965071f889634e92618b4a`).
   - **Editorial/plate notes:** v3 independent sign-off (`#344`) verifies all 8 patches (`mm. 24, 31, 39, 42, 47, 49, 59, 71`) with `0` LilyPond errors/warnings and `7/7` byte-identical SVGs.

4. **`mozart_k394` — *Fantasia and Fugue in C major, K. 394*** (work `100291`, album `C 大调幻想曲与赋格 · K. 394` / `mozart-1f06ca761568`; PDF pp. 26–33 / printed pp. 22–29, `54` systems; `132` bar entries, `4,383` notes, `573.21s`, `3` ornaments, `0` issues).
   - **`.ly` SHA-256:** `6a7265f7bf4ae5eb0ec2e10766b849e5225de1dce070d36f0cfdabf45401d984` (frozen `draft1.ly`: `f029a45143cabcad331c7f8bdce67397c370072835acfeac9bbb25d2e3a1a47d`).
   - **Editorial/plate notes:** v3 independent sign-off (`#371`) verifies all 17 patches with `0` LilyPond errors/warnings/barchecks across all 13 SVGs.

## Verification

- **Strict check report:** `artifacts/repertoire/mozart-brull-1900-open/checks-strict.jsonl` (`4/4` exit `0`, `0` parse errors, `0` ornament issues).
- **Independent visual sign-offs:** K. 475 v2 (`#180`), K. 511 v3 (`#187`), K. 396 v3 (`#344`), and K. 394 v3 (`#371`), all `PASS` with `0` LilyPond errors/warnings.
