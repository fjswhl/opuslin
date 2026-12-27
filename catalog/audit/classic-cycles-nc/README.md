# Classical & Romantic piano cycles and cornerstones (noncommercial batch) verification

The 20 editions in [classic-cycles-nc.json](../../../catalog/collections/classic-cycles-nc.json) were restored from the checked-in MXL files under `catalog/editions/classic-cycles-nc/` and passed the local MusicXML importer and playback fingerprint check (`npm run --silent scores:check -- catalog/editions/classic-cycles-nc/*.mxl`, recorded in [checks.jsonl](checks.jsonl)).

The batch adds six complete tracked albums:

- Dvořák · *Silhouettes*, Op. 8 (12/12, DCML CC BY-NC-SA 4.0)
- Haydn · Keyboard Sonata in G major, Hob. XVI:39 (3/3, ASAP CC BY-NC-SA 4.0)
- Haydn · Keyboard Sonata in C major, Hob. XVI:48 (2/2, ASAP CC BY-NC-SA 4.0)
- Schubert · *Wanderer Fantasy* in C major, D. 760 (1/1, ASAP CC BY-NC-SA 4.0)
- Balakirev · *Islamey*, Op. 18 (1/1, ASAP CC BY-NC-SA 4.0)
- Prokofiev · *Toccata* in D minor, Op. 11 (1/1, ASAP CC BY-NC-SA 4.0; first published 1913, public domain worldwide)

The strict ornament check ([checks-strict.jsonl](checks-strict.jsonl)) completed all 20 files with 19 clean passes and one retained source-level notice for `schubert_d760.mxl` (353 extra ornament attacks expanded; upstream tremolo markers retained unchanged). No import or playback error occurred.

`python3 scripts/restore-collection.py catalog/collections/classic-cycles-nc.json`, `node scripts/import-catalog.mjs --plan --manifest catalog/collections/classic-cycles-nc.json`, `python3 scripts/repertoire/match.py`, `python3 scripts/repertoire/coverage.py`, `python3 scripts/repertoire/database.py`, `npm run catalog:works`, `npm run typecheck`, `npm run build` and local Chrome browser verification ([local.json](local.json)) passed.

## Production verification (2026-12-21)

Published to R2 (`catalog-objects` run `50826169319`, 20/20 objects verified, 670,987 bytes) and D1 (`CATALOG --remote`, 40 queries, 160 rows written). Live verification on `https://opuslin.uk` ([production.json](production.json)) confirmed 20/20 R2 SHA-256 readbacks, 20/20 D1 `/api/catalog/scores` rows, all six albums, Chinese searches (`德沃夏克 剪影`, `流浪者幻想曲`, `伊斯拉美`, `普罗科菲耶夫 托卡塔`), real Chrome engraving & playback of `dvorak_op8_01` and `prokofiev_op11` directly from live R2, and zero horizontal overflow at `390px`/`320px` with zero console/page errors.
