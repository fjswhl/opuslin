# Liszt noncommercial batch verification

The 20 editions in `catalog/collections/liszt-nc.json` were restored from the checked-in MXL files and passed the local MusicXML importer and playback fingerprint check. The repeatable command was `npm run --silent scores:check -- catalog/editions/liszt-nc/*.mxl`, with output in `checks.jsonl`.

The strict ornament pass also completed all 20 files. It retained two source-level review notices for `liszt_s160_01.mxl` and `liszt_s178.mxl`, where the imported source contains unlinked MusicXML ornament or tremolo markers. No import or playback failure occurred.

`npm run typecheck`, `npm run build`, `npm run --silent catalog:works`, `python3 scripts/restore-collection.py catalog/collections/liszt-nc.json /tmp/liszt-restore`, `python3 scripts/repertoire/match.py` and `python3 scripts/repertoire/coverage.py` passed.

## Live production verification (2026-12-21)

Verified all 20 published `liszt-nc` objects on `https://opuslin.uk` in real Chrome (recorded in [production.json](production.json)):

- **R2 & D1 integrity:** All 20 scores read back from production with exact SHA-256, `license` (`CC BY-NC-SA 4.0`) and `sourceUrl` matches.
- **Albums & notices:** All five albums (`S. 160` 9/9, `S. 161` 7/7, `S. 162` 3/3, `S. 178` 1/1, `S. 514` 1/1) rendered in order with noncommercial licence notices visible and zero page errors.
- **Search, playback & mobile:** All five Chinese queries hit in `/browse`, representative tracks opened in `/editor`, rendered `.follow-system` and played past `0.4s`, and the `390px` mobile album view had zero horizontal overflow.
