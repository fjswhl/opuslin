# Open Scores Classics (`madrisan/open-scores`, CC BY-NC-SA 4.0)

The 61 standalone LilyPond 2.26.0 editions in this directory come from the pinned [madrisan/open-scores](https://github.com/madrisan/open-scores/tree/ae12fa76bb26014b91df036662feea458eb4e6b7) repository (commit `ae12fa76bb26014b91df036662feea458eb4e6b7`, typeset by Davide Madrisan) and are distributed separately for confirmed noncommercial display use under **CC BY-NC-SA 4.0** (`https://creativecommons.org/licenses/by-nc-sa/4.0/`). All included compositions are by public-domain composers (J. S. Bach d. 1750, D. Scarlatti d. 1757, F. Liszt d. 1886, K. Szymanowski d. 1937).

- **J. S. Bach — *Die Kunst der Fuge*, BWV 1080 (`20/20` complete, IMSLP `5843`):** Contrapunctus I–XIV (including XII & XIII rectus/inversus) plus all four Canons. Existing Mutopia editions (`mutopia_693`, `mutopia_749`, `mutopia_748`, `mutopia_750`) are retained as alternate editions at positions `1, 18, 19, 20`. Source: *Leipzig: Breitkopf & Härtel, 1885*.
- **J. S. Bach — *4 Preludes & Fughettas* (`BWV 899–902`) and *2 Fantasias & Fugues* (`BWV 904, 944`) (`12` movements / `6` complete pairs):** IMSLP `180464`, `180465`, `180467`, `180470`, `179286`, `180809`.
- **Karol Szymanowski — *Nine Preludes*, Op. 1 (`9/9` complete, IMSLP `22385`):** source *Warsaw: Gebethner and Wolff, 1906*.
- **Domenico Scarlatti — *K. 141* (`472479`) & *K. 387* (`536238`):** *K. 141* closes `scarlatti-f2884ee50a28` (`K. 141–150`) to `10/10`; *K. 387* opens `K. 381–390`.
- **Franz Liszt — *Late Piano Works* (`18` editions, skipping `S. 199` already held as `pdmx_6320132`):** *S. 197, 198, 200, 201, 202, 203, 204, 207, 208* (expanding `liszt-65953464d1b5` to `10` pieces), *Historische ungarische Bildnisse*, S. 205 (`7/7`, IMSLP `20907`), and *Trauervorspiel und Trauermarsch*, S. 206 (`2/2`, IMSLP `17127`).

## Changes & Verification

- Extracted each movement/piece as a standalone LilyPond 2.26.0 file without cover `\bookpart` pages or PDF book `\label` markers; inlined `global.ly` (and `ossiasetup.ly` where used).
- For *BWV 1080* and *BWV 904*, replaced analytical colored-notehead macros with monochrome pass-through functions and turned analytical markup annotations (`\subject`, `\ieyeglasses`, fugue structure boxes, etc.) into empty stencils while keeping all musical content, repeats, dynamics, pedaling, and ornaments verbatim.
- Strict check report: `artifacts/repertoire/open-scores-classics-nc/checks-strict.jsonl` (`61/61` parsed with `0` errors and `0` ornament issues).
