import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { albums } from '../src/store/featured.ts';

// Only distribute the public LilyPond editions checked into this repository.
export async function* lilyEditions() {
  for (const dir of ['catalog/seed', 'catalog/works/editions']) {
    const { scores } = JSON.parse(await readFile(dir + '/manifest.json', 'utf8'));
    for (const { file, id } of scores) {
      if (!file.endsWith('.ly')) continue;
      const path = dir + (dir === 'catalog/seed' ? '/files/' : '/') + file;
      yield {
        file,
        id,
        seed: dir === 'catalog/seed',
        source: (await readFile(path, 'utf8')).replace(/\r\n/g, '\n').trim(),
      };
    }
  }

  // Pin featured catalog files locally for reproducible offline builds. The
  // original catalog ID and checksum still own the edition and its album links.
  const { scores } = JSON.parse(
    await readFile('catalog/collections/keyboard-editions.json', 'utf8'),
  );
  for (const { id, file, sha256 } of scores) {
    if (!file.endsWith('.ly') || !albums.some((album) => album.score === id)) continue;
    let bytes = await readFile('catalog/seed/featured/' + basename(file));
    if (createHash('sha256').update(bytes).digest('hex') !== sha256) {
      bytes = Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
      if (createHash('sha256').update(bytes).digest('hex') !== sha256)
        throw Error('Wrong edition for ' + id);
    }
    yield { file, id, seed: false, source: bytes.toString('utf8').trim() };
  }
}
