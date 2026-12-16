// Generate catalog/works/discover-showcase.json for the Discover homepage so it
// renders rich editorial shelves offline without fetching albums.json or openings.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { periods } from '../catalog/classification.ts';
import { chineseComposerNames, publicComposer } from '../catalog/composers.ts';
import { albums as recordings } from '../src/store/featured.ts';

const albums = JSON.parse(readFileSync('catalog/works/albums.json', 'utf8'));
const openings = JSON.parse(readFileSync('catalog/works/openings.json', 'utf8'));
const seed = JSON.parse(readFileSync('catalog/seed/manifest.json', 'utf8'));
const composerRows = readFileSync('catalog/works/composers.tsv', 'utf8')
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((row) => row.split('\t'));
const composerFull = new Map(
  composerRows.map(([key, value]) => [key, value.split(', ').reverse().join(' ')]),
);
const authorByKey = new Map(composerRows);
const keyByAuthor = new Map(composerRows.map(([key, value]) => [value, key]));
const canonical = (id) => {
  const author = authorByKey.get(id);
  return author ? keyByAuthor.get(author) ?? id : id;
};

const byId = new Map(albums.map((a) => [a.id, a]));
const byScore = new Map();
for (const album of albums) {
  album.tracks.forEach((track, i) => {
    for (const [id] of track.scores) {
      byScore.set(id, { album, position: i + 1, track });
    }
  });
}

function coverFor(albumId) {
  const album = byId.get(albumId);
  if (!album) throw new Error('Missing album: ' + albumId);
  return {
    albumId: album.id,
    title: album.composer,
    subtitle: album.en || album.name,
    art: openings[album.id],
  };
}

// 1. Five curated listening cycles (same order as browseIndex.ts)
const cycleIds = [
  'chopin-nocturnes',
  'beethoven-sonatas',
  'mozart-sonatas',
  'schubert-impromptus',
  'rachmaninoff-preludes',
];

const cycles = cycleIds.map((cid) => {
  const parts = albums
    .filter((a) => a.cycle?.id === cid)
    .sort((a, b) => a.cycle.order - b.cycle.order);
  const allTracks = parts.flatMap((a) =>
    a.cycle.members.map((m) => ({ album: a, position: m.position })),
  );
  const first = parts[0];
  const last = parts.at(-1);
  const middle =
    parts.length >= 3
      ? parts[Math.floor(parts.length / 2)]
      : allTracks[Math.floor(allTracks.length / 2)].album;
  return {
    id: cid,
    composer: first.composer,
    name: first.cycle.name,
    en: first.cycle.en,
    tracks: allTracks.length,
    volumes: parts.length,
    covers: (parts.length === 2 ? [first.id, last.id] : [first.id, middle.id, last.id]).map(coverFor),
  };
});

// 2. Four curated score-following listening guides (matching browseIndex.ts themes)
const guideSpecs = [
  {
    scoreId: 'bach_invention_01',
    title: '听两只手如何对话',
    note: '左手接过开头的短句时，右手在弹什么？',
    pieceZh: '二部创意曲第 1 首',
    pieceEn: 'Two-Part Invention No. 1 · BWV 772',
  },
  {
    scoreId: 'bach_goldberg_aria',
    title: '从咏叹调到三十个变奏',
    note: '记住开头的低音线，听它怎样支撑后面的变奏。',
    pieceZh: '哥德堡变奏曲 · 咏叹调',
    pieceEn: 'Goldberg Variations · Aria',
  },
  {
    scoreId: 'schumann_traumerei',
    title: '从《梦幻曲》听回《童年情景》',
    note: '听开头的上行旋律，留意它在不同声部里的回声。',
    pieceZh: '梦幻曲 · Op. 15 No. 7',
    pieceEn: 'Träumerei · Kinderszenen',
  },
  {
    scoreId: 'clair_de_lune',
    title: '听琶音托起旋律',
    note: recordings[3].note,
    pieceZh: '月光 · 贝加马斯克组曲',
    pieceEn: 'Clair de lune · Suite bergamasque',
  },
];

const guides = guideSpecs.map((spec) => {
  const hit = byScore.get(spec.scoreId);
  if (!hit) throw new Error('Missing guide score: ' + spec.scoreId);
  return {
    ...spec,
    composer: hit.album.composer,
    albumId: hit.album.id,
    position: hit.position,
    cover: coverFor(hit.album.id),
  };
});

// 3. Six canonical piano composers for the archive cabinet
const composerSpecs = [
  { id: 'Bach', coverAlbumId: 'bach-wtc-1' },
  { id: 'Chopin', coverAlbumId: 'chopin-nocturnes-op-9' },
  { id: 'Beethoven', coverAlbumId: 'beethoven-moonlight' },
  { id: 'Mozart', coverAlbumId: 'mozart-730674284269' },
  { id: 'Debussy', coverAlbumId: 'debussy-suite-bergamasque' },
  { id: 'Schumann', coverAlbumId: 'schumann-kinderszenen' },
];

const composers = composerSpecs.map(({ id, coverAlbumId }) => {
  const list = albums.filter((a) => a.composer === id);
  const playable = list.reduce(
    (sum, a) => sum + a.tracks.filter((tr) => tr.scores.length > 0).length,
    0,
  );
  return {
    id,
    zh: chineseComposerNames[id] ?? id,
    full: composerFull.get(id) ?? publicComposer(id),
    pieces: playable,
    albums: list.length,
    cover: coverFor(coverAlbumId),
  };
});

// 4. Era playable counts (matching browseIndex.ts piecesFor logic)
const styleMap = {
  Baroque: 'baroque',
  Classical: 'classical',
  Romantic: 'romantic',
  'Early 20th century': 'modern',
};
const eraCounts = { baroque: 0, classical: 0, romantic: 0, modern: 0 };
const seenComposers = new Set();
let playablePieces = 0;

for (const album of albums) {
  seenComposers.add(canonical(album.composer));
  for (const track of album.tracks) {
    if (!track.scores.length) continue;
    playablePieces++;
    const title = track.name || track.en || track.scores[0][1];
    const matched = periods(
      album.composer,
      [album.name, album.en, title].join(' '),
      styleMap[track.style ?? ''],
    );
    for (const era of matched) {
      if (era in eraCounts) eraCounts[era]++;
    }
  }
}

for (const score of seed.scores) {
  if (byScore.has(score.id) || !['原创钢琴小品', '流行钢琴改编'].includes(score.collection)) continue;
  seenComposers.add(canonical(score.composer));
  playablePieces++;
  const matched = periods(score.composer, score.displayName || score.name);
  for (const era of matched) {
    if (era in eraCounts) eraCounts[era]++;
  }
}

const showcase = {
  stats: {
    playablePieces,
    albums: albums.length,
    composers: seenComposers.size,
  },
  eras: eraCounts,
  cycles,
  guides,
  composers,
};

const output = JSON.stringify(showcase) + '\n';
writeFileSync('catalog/works/discover-showcase.json', output);
console.log(
  `Wrote catalog/works/discover-showcase.json (${Buffer.byteLength(output)} bytes)`,
  showcase.stats,
  showcase.eras,
);
