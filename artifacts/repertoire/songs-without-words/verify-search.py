"""Audit Songs Without Words against an existing local Vite server and its checkout."""
import argparse
import csv
import hashlib
import gzip
import json
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("origin", help="Local Vite origin, e.g. http://127.0.0.1:5173")
cli.add_argument("--cases", type=Path, default=Path(__file__).with_name("all.tsv"))
cli.add_argument("--output", type=Path)
args = cli.parse_args()
assert urlsplit(args.origin).hostname in {"127.0.0.1", "localhost", "::1"}
catalogue = Path("artifacts/repertoire/songs-without-words/catalogue.tsv")
files = ["catalog/score-titles.json", "catalog/collections/songs-without-words.json",
         "catalog/works/albums.json", "catalog/works/index.json.gz"]
hashes = {p: hashlib.sha256(Path(p).read_bytes()).hexdigest() for p in files}
decoded = {p: hashlib.sha256(gzip.decompress(Path(p).read_bytes())).hexdigest() if p.endswith(".gz")
           else digest for p, digest in hashes.items()}
with catalogue.open(encoding="utf-8") as f:
    rows = sorted(csv.DictReader(f, delimiter="\t"), key=lambda x: (int(x["page"]), int(x["position"])))
assert [(int(r["page"]), int(r["position"])) for r in rows] == [
    (2671 + n // 6, n % 6 + 1) for n in range(48)]
numbers = {r["score_id"]: i for i, r in enumerate(rows, 1)}
assert len(numbers) == 48
cases = {}
with args.cases.open(encoding="utf-8") as f:
    for q, value in csv.reader(f, delimiter="\t"):
        ids = [int(i) for i in value.split(",")]
        assert q.strip() == q and q and q not in cases and ids == sorted(set(ids))
        assert ids and min(ids) > 0 and max(ids) <= 48
        cases[q] = ids
assert all(cases[r["query"]] == [i] for i, r in enumerate(rows, 1))
negative = ["MWV U 1", "MWV U 19", "MWV U 10", "MWV U 1030", "无词歌第49首", "无词歌第0首",
            "无词歌第九册", "Op. 102 No. 7", "Op. 19a No. 3", "作品102第7首", "无词歌 Op.30 No.7",
            "门德尔松 MWV U 136", "门德尔松 Op. 109", "威尼斯船歌第四首"]
assert not cases.keys() & set(negative)
report = {"queries": len(cases), "negative": len(negative), "sha256": hashes,
          "casesSha256": hashlib.sha256(args.cases.read_bytes()).hexdigest(), "errors": [], "failed": []}
cases.update((q, []) for q in negative)

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    report["chrome"] = browser.version
    page = browser.new_page(locale="zh-CN", service_workers="block")
    page.on("pageerror", lambda error: report["errors"].append(str(error)[:300]))
    page.goto(args.origin.rstrip("/") + "/" + files[0], wait_until="domcontentloaded")
    report["index"] = page.evaluate(r"""async ({numbers, hashes}) => {
      // Load the actual files and refuse to audit a stale server.
      for (const [path, digest] of Object.entries(hashes)) {
        let bytes = await (await fetch('/' + path)).arrayBuffer();
        if (path.endsWith('.gz') && new Uint8Array(bytes)[0] === 31)
          bytes = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
        if (Array.from(hash, n => n.toString(16).padStart(2, '0')).join('') !== digest)
          throw Error('Working copy differs from Vite: ' + path);
      }
      const {loadAlbumIndex, albumSearchTerms, searchable, matchAlbums} = await import('/src/components/repertoire/albumIndex.ts');
      const {piecesFor, searchCatalogue} = await import('/src/components/repertoire/browseIndex.ts');
      const {scoreFilter} = await import('/catalog/filterScores.ts');
      const {editionSearchNames, matchSong} = await import('/catalog/search.ts');
      const index = await loadAlbumIndex();
      const data = piecesFor(index, true);
      const cycle = index.cycles.get('mendelssohn-songs-without-words');
      if (cycle?.tracks.length !== 48 || cycle.tracks.some((t,i) => numbers[t.scores[0][0]] !== i+1))
        throw Error('Invalid 48-piece cycle order');
      const books = new Map(cycle.tracks.map((t,i) => [t.source.id, Math.floor(i/6)+1]));
      const tracks = cycle.tracks.map(t => ({id:t.scores[0][0],
        text:searchable([t.name, t.en, t.source.name, t.source.en, ...t.scores.flatMap(editionSearchNames)])}));
      const {scores} = await (await fetch('/catalog/collections/songs-without-words.json')).json();
      const rows = scores.map(s => ({...s,
        aliases:JSON.stringify([s.displayName, s.displayNameEn, s.nameEn, s.credit, s.creditEn])}));
      if (books.size !== 8 || rows.length !== 48 || rows.some(s => !numbers[s.id]))
        throw Error('Unmapped book or score');
      const worker = new Worker('/src/components/repertoire/works.worker.ts', {type:'module'});
      let serial = 0;
      window.checkSearch = async batch => {
        const failures = [];
        for (const [term, want] of batch) {
          const result = await new Promise((resolve,reject) => {
            const timer = setTimeout(() => reject(Error('Timeout: '+term)), 30000);
            worker.onerror = e => reject(Error(e.message));
            worker.onmessage = e => {
              clearTimeout(timer);
              if (e.data.error) reject(Error('Search error: '+term));
              else resolve(e.data);
            };
            worker.postMessage({term,serial:++serial,id:0,group:'',state:'',offset:0,limit:120});
          });
          const byBook = new Map();
          for (const n of want) {
            const b = Math.ceil(n/6);
            if (!byBook.has(b)) byBook.set(b, []);
            byBook.get(b).push(n);
          }
          const compare = (scope, actual, expected) => {
            const sort = a => [...a].sort((a,b) => a-b);
            if (JSON.stringify(sort(actual)) !== JSON.stringify(sort(expected)))
              failures.push({term,scope,actual,expected});
          };
          compare('scoreFilter', rows.filter(scoreFilter({},term)).map(s => numbers[s.id]), want);
          const words = albumSearchTerms(term);
          const song = matchSong(term);
          const artist = tracks.filter(t => song?.(t.id) ?? words.every(w => t.text.includes(w)));
          compare('composer', artist.map(t => numbers[t.id]), want);
          const albums = matchAlbums(index,term,'').map(a => books.get(a.id)).filter(Boolean);
          compare('albums', albums, [...byBook.keys()]);
          // The work view highlights a position only when it is unique within that book.
          const works = result.rows.filter(w => w.id >= 2671 && w.id <= 2678);
          compare('works', works.map(w => (w.id-2670)*10 + (w.matchedPart || 0)),
            [...byBook].map(([book,ns]) => book*10 + (ns.length === 1 ? (ns[0]-1)%6+1 : 0)));
          const found = searchCatalogue(data,term,result.rows,true).results.filter(x => numbers[x.id]);
          // Full books can be one row. Same-title subsets must keep their separate track links.
          compare('browse', found.flatMap(x => x.position ? [numbers[x.id]] :
            x.album.tracks.map(t => numbers[t.scores[0][0]])), want);
        }
        return failures;
      };
      return {songs:rows.length, books:books.size, catalogueAlbums:index.entries.length};
    }""", {"numbers": numbers, "hashes": decoded})
    items = list(cases.items())
    for n in range(0, len(items), 100):
        report["failed"].extend(page.evaluate("qs => window.checkSearch(qs)", items[n:n+100]))
    browser.close()

report["passed"] = len(cases) - len({x["term"] for x in report["failed"]})
if args.output:
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(json.dumps({**report, "failed": report["failed"][:5]}, ensure_ascii=False))
if report["errors"] or report["failed"]:
    raise SystemExit(1)
