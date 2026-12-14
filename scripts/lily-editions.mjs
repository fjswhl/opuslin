import { readFile } from 'node:fs/promises';

// Only distribute the public LilyPond editions checked into this repository.
export async function* lilyEditions() {
  for (const dir of ['catalog/seed', 'catalog/works/editions']) {
    const { scores } = JSON.parse(await readFile(dir + '/manifest.json', 'utf8'));
    for (const { file, id } of scores) {
      if (!file.endsWith('.ly')) continue;
      const path = dir + (dir === 'catalog/seed' ? '/files/' : '/') + file;
      yield { file, id, seed: dir === 'catalog/seed', source: (await readFile(path, 'utf8')).trim() };
    }
  }
}
