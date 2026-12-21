# Grieg Lyric Pieces (noncommercial DCML batch) verification

The 49 editions in [grieg-nc.json](../../../catalog/collections/grieg-nc.json) were restored from the checked-in MXL files under `catalog/editions/grieg-nc/` and passed the local MusicXML importer and playback fingerprint check (`npm run --silent scores:check -- catalog/editions/grieg-nc/*.mxl`, recorded in [checks.jsonl](checks.jsonl)).

Together with the 17 retained open editions (Book I Op. 12 8/8, Book III Op. 43 6/6, Op. 47 No. 2 `pdmx_3490086`, Op. 54 No. 3 `pdmx_5864574` and Op. 65 No. 6 `lib_e2701a8ee4c4dd`), all ten books of Grieg’s *Lyric Pieces* are now covered across 66/66 positions and linked in the unified `grieg-lyric-pieces` cycle, closing all five previous gaps in Book VIII Op. 65 while preserving the legacy album URL `grieg-51dc1754a9d4` as an alias.

The strict ornament check ([checks-strict.jsonl](checks-strict.jsonl)) completed all 49 files with 48 clean passes and one retained source-level notice for `grieg_op62_05.mxl`, where the upstream DCML MusicXML places trills on tied-note continuations (bars 18 and 42). No import or playback error occurred.

`python3 scripts/restore-collection.py catalog/collections/grieg-nc.json`, `node scripts/import-catalog.mjs --plan --manifest catalog/collections/grieg-nc.json`, `python3 scripts/repertoire/match.py`, `python3 scripts/repertoire/coverage.py`, `python3 scripts/repertoire/database.py`, `npm run catalog:works`, `npm run typecheck`, `npm run build` and local Chrome browser verification ([local.json](local.json)) passed.
