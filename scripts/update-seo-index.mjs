// Generate compact catalog/works/seo-index.json for edge HTML metadata injection
// and build-time XML sitemap generation without bloating the browser bundle.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { chineseComposerNames, publicComposer } from '../catalog/composers.ts';

const albums = JSON.parse(readFileSync('catalog/works/albums.json', 'utf8'));
const works = JSON.parse(gunzipSync(readFileSync('catalog/works/index.json.gz')));
const playlists = JSON.parse(readFileSync('catalog/works/playlists.json', 'utf8'));

function parseTsvPairs(path) {
  return readFileSync(path, 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((row) => {
      const [key, value] = row.split('\t');
      return [key, value];
    });
}

const authorRows = parseTsvPairs('catalog/works/composers.tsv');
const authorByKey = new Map(authorRows);
const keyByAuthor = new Map(authorRows.map(([key, value]) => [value, key]));
const zhByAuthor = new Map(parseTsvPairs('catalog/works/composer-zh.tsv'));

function canonicalComposerKey(raw) {
  const author = authorByKey.get(raw);
  const key = author ? (keyByAuthor.get(author) ?? raw) : raw;
  return publicComposer(key);
}

function fullAuthorName(author) {
  if (!author) return '';
  return author.includes(', ') ? author.split(', ').reverse().join(' ') : author;
}

function composerFullAndZh(rawKey, authorOverride) {
  const author = authorOverride ?? authorByKey.get(rawKey);
  const full = author ? fullAuthorName(author) : publicComposer(rawKey);
  const zh = chineseComposerNames[rawKey] ?? (author ? zhByAuthor.get(author) : undefined) ?? '';
  return { full, zh };
}

// 1. Composers (aggregated across curated albums)
const composerStats = new Map();
const composerAliases = {};

for (const [key, author] of authorRows) {
  const canonical = publicComposer(keyByAuthor.get(author) ?? key);
  const pubKey = publicComposer(key);
  if (pubKey !== canonical) {
    composerAliases[pubKey] = canonical;
  }
}

for (const album of albums) {
  const rawComposer = album.composer;
  const canonical = canonicalComposerKey(rawComposer);
  const pubRaw = publicComposer(rawComposer);
  if (pubRaw !== canonical) {
    composerAliases[pubRaw] = canonical;
  }
  const playable = album.tracks.filter((tr) => tr.scores.length > 0).length;
  let entry = composerStats.get(canonical);
  if (!entry) {
    const { full, zh } = composerFullAndZh(canonical);
    entry = { full, zh, albums: 0, pieces: 0 };
    composerStats.set(canonical, entry);
  }
  entry.albums += 1;
  entry.pieces += playable;
}

const composers = {};
for (const key of [...composerStats.keys()].sort((a, b) => a.localeCompare(b))) {
  const { full, zh, albums: albumCount, pieces } = composerStats.get(key);
  if (pieces > 0) {
    composers[key] = [full, zh, albumCount, pieces];
  }
}

// 2. Albums (940 curated albums + 15 cycles + alias redirects)
const albumEntries = {};
const albumAliases = {};
const cycleMap = new Map();

for (const album of albums) {
  const playable = album.tracks.filter((tr) => tr.scores.length > 0).length;
  const composer = canonicalComposerKey(album.composer);
  albumEntries[album.id] = [composer, album.name, album.en || '', playable, album.tracks.length];
  for (const alias of album.aliases ?? []) {
    if (alias !== album.id) {
      albumAliases[alias] = album.id;
    }
  }
  if (album.cycle) {
    const { id, name, en, members } = album.cycle;
    let cyc = cycleMap.get(id);
    if (!cyc) {
      cyc = { id, composer, name, en: en || '', playable: 0, total: 0 };
      cycleMap.set(id, cyc);
    }
    for (const { position } of members) {
      const tr = album.tracks[position - 1];
      if (!tr) continue;
      cyc.total += 1;
      if (tr.scores.length > 0) cyc.playable += 1;
    }
  }
}

for (const id of [...cycleMap.keys()].sort((a, b) => a.localeCompare(b))) {
  const cyc = cycleMap.get(id);
  albumEntries[id] = [cyc.composer, cyc.name, cyc.en, cyc.playable, cyc.total, 1];
}

// Sort albums deterministically for minimal git diffs
const sortedAlbums = {};
for (const id of Object.keys(albumEntries).sort((a, b) => a.localeCompare(b))) {
  sortedAlbums[id] = albumEntries[id];
}

const sortedAlbumAliases = {};
for (const alias of Object.keys(albumAliases).sort((a, b) => a.localeCompare(b))) {
  sortedAlbumAliases[alias] = albumAliases[alias];
}

// 3. Playable works only (exclude ~72k unplayable stubs from sitemap and index)
const playableWorks = works
  .filter((w) => Array.isArray(w.scores) && w.scores.length > 0)
  .sort((a, b) => a.id - b.id);

const workEntries = {};
for (const w of playableWorks) {
  const rawKey = keyByAuthor.get(w.author) ?? '';
  const composerKey = rawKey ? canonicalComposerKey(rawKey) : '';
  const fullAuthor = fullAuthorName(w.author);
  const zhComposer = w.zh || (rawKey ? (chineseComposerNames[rawKey] ?? zhByAuthor.get(w.author) ?? '') : '');
  workEntries[String(w.id)] = [
    fullAuthor,
    composerKey,
    zhComposer,
    w.title || '',
    w.cn || '',
    w.opus || '',
    w.key || '',
    w.year || '',
    w.style || '',
    w.scores.length,
  ];
}

const seoIndex = {
  stats: {
    playablePieces: Object.values(composers).reduce((n, [, , , pieces]) => n + pieces, 0),
    albums: albums.length,
    cycles: cycleMap.size,
    composers: Object.keys(composers).length,
    playlists: playlists.length,
    playableWorks: playableWorks.length,
  },
  composers,
  composerAliases,
  albums: sortedAlbums,
  albumAliases: sortedAlbumAliases,
  works: workEntries,
};

const output = JSON.stringify(seoIndex) + '\n';
writeFileSync('catalog/works/seo-index.json', output);
console.log(
  `Wrote catalog/works/seo-index.json (${Buffer.byteLength(output)} bytes)`,
  seoIndex.stats,
);
