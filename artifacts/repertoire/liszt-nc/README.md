# Liszt noncommercial batch verification

The 20 editions in `catalog/collections/liszt-nc.json` were restored from the checked-in MXL files and passed the local MusicXML importer and playback fingerprint check. The repeatable command was `npm run --silent scores:check -- catalog/editions/liszt-nc/*.mxl`, with output in `checks.jsonl`.

The strict ornament pass also completed all 20 files. It retained two source-level review notices for `liszt_s160_01.mxl` and `liszt_s178.mxl`, where the imported source contains unlinked MusicXML ornament or tremolo markers. No import or playback failure occurred.

`npm run typecheck`, `npm run build`, `npm run --silent catalog:works`, `python3 scripts/restore-collection.py catalog/collections/liszt-nc.json /tmp/liszt-restore`, `python3 scripts/repertoire/match.py` and `python3 scripts/repertoire/coverage.py` passed.
