# One hundred repertoire searches

[The table](search-100.tsv) preserves the 100 terms in the 2026-12-16 plan and the first results checked after adding both Chinese nicknames for Chopin’s Étude Op. 25 No. 12. Run [the check](verify-100.py) with Python 3, Playwright for Python and Google Chrome. Only the script and its adjacent TSV are required.

```sh
scope=artifacts/repertoire/classic-titles/ocean
site=http://127.0.0.1:4318
out=$(mktemp -d)
python3 "$scope/verify-100.py" "$site" "$out/ui" --exact
python3 "$scope/verify-100.py" "${CATALOGUE_ORIGIN:?Set the full catalogue origin}" "$out/catalogue" --api
```

Set `site` to the preview origin and `CATALOGUE_ORIGIN` to a site with the complete catalogue API. A partial local database can pass all 300 index checks while failing the optional score check. Each run uses a fresh Chinese touch viewport at 390 × 844. It enters every term in Browse, Works and Albums. The table stores the first page in display order, up to 24 Browse rows, 24 Works rows and 20 Albums rows. Work IDs carry `/position` where the page names a matching movement. A dash means no result. A single Browse row may open an entire album.

With `--api`, Chrome also searches the score list and follows its pagination. Catalogue requests run at most once a second. The script compares every returned ID with the rendered online rows, compares the set with `online` in the table and records built-in scores separately. The initial list must include both Chopin Op. 9 nocturnes, both Bach BWV 893 editions and Joplin’s *Bethena*. The search 肖邦 夜曲 needs all 21 nocturnes, including the two built-in ones.

Read `results.json` and the screenshots in the chosen output directory. The snapshot has 88 `target` terms. 蓝色多瑙河 reaches an `excerpt`. 云雀 has only Tchaikovsky namesakes in Works, while the other lists include the Glinka–Balakirev score (`namesake-work`). Ten `unresolved` terms currently have no hits. Several terms can refer to one work. 少女的祈祷 must reach 29277. 离别曲 must retain both Chopin and Roncal in Browse. For 大海练习曲, 1970/12 precedes the unrelated 587750.

Default mode allows additions in the same relative order and marks changed cases for review. A new hit on an unresolved term does not prove coverage. Lost or reordered results fail, except for a trailing item displaced on an already full first page. Use `--exact` to fail on any difference, including new hits.
