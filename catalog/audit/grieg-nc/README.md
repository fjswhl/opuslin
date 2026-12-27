# Grieg Lyric Pieces (noncommercial DCML batch) verification

The 49 editions in [grieg-nc.json](../../../catalog/collections/grieg-nc.json) were restored from the checked-in MXL files under `catalog/editions/grieg-nc/` and passed the local MusicXML importer and playback fingerprint check (`npm run --silent scores:check -- catalog/editions/grieg-nc/*.mxl`, recorded in [checks.jsonl](checks.jsonl)).

Together with the 17 retained open editions (Book I Op. 12 8/8, Book III Op. 43 6/6, Op. 47 No. 2 `pdmx_3490086`, Op. 54 No. 3 `pdmx_5864574` and Op. 65 No. 6 `lib_e2701a8ee4c4dd`), all ten books of Grieg’s *Lyric Pieces* are now covered across 66/66 positions and linked in the unified `grieg-lyric-pieces` cycle, closing all five previous gaps in Book VIII Op. 65 while preserving the legacy album URL `grieg-51dc1754a9d4` as an alias.

The strict ornament check ([checks-strict.jsonl](checks-strict.jsonl)) completed all 49 files with 48 clean passes and one retained source-level notice for `grieg_op62_05.mxl`, where the upstream DCML MusicXML places trills on tied-note continuations (bars 18 and 42). No import or playback error occurred.

`python3 scripts/restore-collection.py catalog/collections/grieg-nc.json`, `node scripts/import-catalog.mjs --plan --manifest catalog/collections/grieg-nc.json`, `python3 scripts/repertoire/match.py`, `python3 scripts/repertoire/coverage.py`, `python3 scripts/repertoire/database.py`, `npm run catalog:works`, `npm run typecheck`, `npm run build` and local Chrome browser verification ([local.json](local.json)) passed.

## Production verification (2026-12-21)

Published to R2 (`catalog-objects` run `50826158193`, 49/49 objects verified, 603,186 bytes) and D1 (`CATALOG --remote`, 98 queries, 392 rows written). Live verification on `https://opuslin.uk` ([production.json](production.json)) confirmed 49/49 R2 SHA-256 readbacks, 49/49 D1 `/api/catalog/scores` rows, all 10 books + legacy Op. 65 alias (`grieg-51dc1754a9d4`) + 66-piece cycle (`grieg-lyric-pieces`), Chinese search, real Chrome engraving & playback of `grieg_op65_01` directly from live R2, and zero horizontal overflow at `390px`/`320px` with zero console/page errors.
