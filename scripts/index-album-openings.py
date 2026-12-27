"""Extract a short musical contour per album with the same score readers as Opuslin."""
import argparse
import asyncio
from base64 import b64encode
from hashlib import sha256
import json
import os
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent / 'repertoire'))
from album_shards import SHARDS_DIRNAME, write_album_shards

from playwright.async_api import async_playwright

root = Path(__file__).resolve().parents[1] / 'catalog'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('directory', type=Path, help='Restored score files and incremental build cache')
parser.add_argument('--fetch', action='store_true', help='Retrieve missing verified editions from Opuslin')
parser.add_argument('--dev-origin', default='http://127.0.0.1:5173')
parser.add_argument('--output-directory', type=Path, default=root/'works')
args = parser.parse_args()

# Use note attacks, not a claim about which voice carries the melody. For chords
# take the highest new pitch. Record spacing in sixteenth notes, independent of tempo.
extract = """async ([name, bytes]) => {
  const file = new File([Uint8Array.from(atob(bytes), c => c.charCodeAt(0))], name);
  let midi;
  if (name.endsWith('.ly')) {
    const {BrowserLilyPondEngine} = await import('/src/engine/lilypond.ts');
    const engine = window.compiler ??= new BrowserLilyPondEngine();
    midi = (await engine.compile((await file.text()).trim())).scoreMidi;
  } else {
    const {parseDirectScoreFile} = await import('/src/engine/scoreImport.ts');
    midi = (await parseDirectScoreFile(file)).midi;
  }
  const events = new Map();
  for (const track of midi.tracks) {
    for (const note of track.notes) {
      const other = events.get(note.ticks);
      if (!other || other.midi < note.midi) events.set(note.ticks, note);
    }
  }
  const notes = [...events.values()].sort((a,b) => a.ticks - b.ticks);
  return notes.slice(0,12).flatMap((note, i) => {
    const gap = notes[i+1] ? notes[i+1].ticks - note.ticks : note.durationTicks;
    return [note.midi, Math.max(1, Math.min(16, Math.round(4 * gap / midi.header.ppq)))];
  });
}"""


def inputs(albums):
    manifests = [(root/'seed/manifest.json', root/'seed/files'),
                 (root/'works/editions/manifest.json', root/'works/editions')]
    manifests.extend((f, args.directory) for f in sorted((root/'collections').glob('*.json')))
    sources = {s['id']: (folder/s['file'], s.get('sha256'))
               for f, folder in manifests for s in json.loads(f.read_text())['scores']}
    for album in albums:
        first = next(t['scores'][0][0] for t in album['tracks'] if t['scores'])
        yield album['id'], first, *sources[first]


async def restore(entries):
    import httpx
    limit = asyncio.Semaphore(5)

    async def download(path, digest):
        if not path.is_relative_to(args.directory) or not digest or path.exists():
            return
        async with limit:
            response = await client.get('https://opuslin.uk/api/catalog/files/' + digest + path.suffix)
            response.raise_for_status()
            if sha256(response.content).hexdigest() != digest:
                raise ValueError(f'Invalid edition: {path.name}')
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(response.content)

    async with httpx.AsyncClient(http2=True, timeout=40) as client:
        await asyncio.gather(*(download(path, digest) for _, _, path, digest in entries))


async def main():
    albums = json.loads((root/'works/albums.json').read_text())
    entries = list(inputs(albums))
    directory = args.output_directory
    directory.mkdir(parents=True, exist_ok=True)
    index, samples = directory/'openings.json', directory/'sample-openings.json'
    if args.fetch:
        await restore(entries)
    args.directory.mkdir(exist_ok=True, parents=True)
    cache = args.directory / 'opening-cache-v1.jsonl'
    done = dict(json.loads(line) for line in cache.read_text().splitlines()) if cache.exists() else {}
    notes, errors = {}, []
    queue = asyncio.Queue()
    for item in entries:
        queue.put_nowait(item)

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel=os.getenv('PIANORA_BROWSER', 'chrome'))
        origin = args.dev_origin.rstrip('/')

        async def module_page():
            page = await browser.new_page()
            await page.route(origin + '/', lambda r: r.fulfill(content_type='text/html', body='<title>Opuslin</title>'))
            await page.goto(origin)
            return page

        async def worker():
            page = None
            while not queue.empty():
                album, sid, path, expected = queue.get_nowait()
                try:
                    data = path.read_bytes()
                    digest = sha256(data).hexdigest()
                    if expected and digest != expected:
                        raise ValueError(f'Invalid checksum: {sid}')
                    if digest not in done:
                        if not page:
                            page = await module_page()
                        source = [path.name, b64encode(data).decode()]
                        result = await asyncio.wait_for(page.evaluate(extract, source), timeout=90)
                        if not result or not all(isinstance(v, int) for v in result):
                            raise ValueError(f'No valid attacks in {sid}')
                        done[digest] = result
                        with cache.open('a') as stream:
                            stream.write(json.dumps([digest, result]) + '\n')
                    notes[album] = done[digest]
                    if len(notes) % 100 == 0:
                        print('Read', len(notes), 'albums', flush=True)
                except Exception as exc:
                    errors.append(sid)
                    print(sid, str(exc)[:220], flush=True)
                    if page:
                        await page.close()
                        page = None
            if page:
                await page.close()

        await asyncio.gather(worker(), worker())
        if not errors:
            inputs_for_art = [dict(id=a['id'], composer=a['composer'], name=a['name'], notes=notes[a['id']])
                              for a in albums]
            previous = json.loads(index.read_text()) if index.exists() else {}
            page = await module_page()
            featured_ids = await page.evaluate('''async () => {
              const {albums} = await import('/src/store/featured.ts');
              return albums.map(a => a.score);
            }''')
            covers = await page.evaluate('''async ([albums, previous]) => {
              const {planCovers} = await import('/src/components/records/coverDesign.ts');
              return planCovers(albums, previous);
            }''', [inputs_for_art, previous])
        await browser.close()

    if errors:
        raise SystemExit(f'{len(errors)} errors. Existing index left untouched. Rerun to resume.')
    # Keep the few records needed by the home page in the initial bundle.
    # Resolve them by score, independent of the order of the featured albums.
    previews = {}
    for album in albums:
        for track in album['tracks']:
            for score_id, *_ in track['scores']:
                if score_id in featured_ids:
                    previews[score_id] = dict(albumId=album['id'], title=album['composer'],
                                              subtitle=album['en'] or album['name'], art=covers[album['id']])
    for path, items in ((index, covers), (samples, previews)):
        lines = [json.dumps(key) + ':' + json.dumps(items[key], ensure_ascii=False, separators=(',', ':'))
                 for key in sorted(items)]
        data = '{\n' + ',\n'.join(lines) + '\n}\n'
        if not path.exists() or path.read_text() != data:
            path.write_text(data)
    shard_count = write_album_shards(albums, covers, directory / SHARDS_DIRNAME)
    print(f'Wrote {len(notes)} album openings and {shard_count} lookup shards')


if __name__ == '__main__':
    asyncio.run(main())
