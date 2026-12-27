// Generate catalog/works/discover-showcase.json and catalog/works/playlists.json
// so Discover and /playlists render rich curated shelves without fetching albums.json or openings.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { periods } from '../catalog/classification.ts';
import { chineseComposerNames, publicComposer } from '../catalog/composers.ts';
import { CURATED_PLAYLISTS } from '../catalog/curatedPlaylists.ts';
import { albums as recordings } from '../src/store/featured.ts';

const albums = JSON.parse(readFileSync('catalog/works/albums.json', 'utf8'));
const openings = JSON.parse(readFileSync('catalog/works/openings.json', 'utf8'));
const seed = JSON.parse(readFileSync('catalog/seed/manifest.json', 'utf8'));
const scoreFacts = JSON.parse(readFileSync('catalog/score-facts.json', 'utf8'));
const recordDurations = JSON.parse(readFileSync('src/assets/records/full/durations.json', 'utf8'));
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
  return author ? (keyByAuthor.get(author) ?? id) : id;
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

// 1. Curated listening cycles / complete sets (prefers server-delivered catalog/works/sets.json)
const cycleIds = [
  'chopin-nocturnes',
  'beethoven-sonatas',
  'mozart-sonatas',
  'schubert-impromptus',
  'rachmaninoff-preludes',
];

const setsPath = 'catalog/works/sets.json';
const allSets = existsSync(setsPath) ? JSON.parse(readFileSync(setsPath, 'utf8')) : null;
const cycles = allSets
  ? allSets
      .filter((s) => s.featured)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((s) => ({
        id: s.id,
        kind: s.kind,
        albumId: s.albumId,
        composer: s.composer,
        genre: s.genre,
        name: s.title,
        en: s.enTitle,
        caption: s.caption,
        i18n: s.i18n,
        tracks: s.trackCount,
        volumes: s.volumeCount,
        ...(s.daCapo ? { daCapo: true } : {}),
        covers: s.covers,
      }))
  : cycleIds.map((cid) => {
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
        covers: (parts.length === 2 ? [first.id, last.id] : [first.id, middle.id, last.id]).map(
          coverFor,
        ),
      };
    });

// 2. Curated score-following listening guides (prefers server-delivered catalog/works/guides.json)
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

const guidesPath = 'catalog/works/guides.json';
const allGuides = existsSync(guidesPath) ? JSON.parse(readFileSync(guidesPath, 'utf8')) : null;
const guides = allGuides
  ? allGuides
      .filter((g) => g.featured)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((g) => ({
        id: g.id,
        scoreId: g.scoreId,
        composer: g.composer,
        albumId: g.albumId,
        position: g.position,
        title: g.title,
        note: g.note,
        pieceZh: g.pieceZh,
        pieceEn: g.pieceEn,
        i18n: g.i18n,
        cover: g.cover,
      }))
  : guideSpecs.map((spec) => {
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
  if (
    byScore.has(score.id) ||
    !['原创钢琴小品', '流行钢琴改编', '圣诞特别改编'].includes(score.collection)
  )
    continue;
  seenComposers.add(canonical(score.composer));
  playablePieces++;
  const matched = periods(score.composer, score.displayName || score.name);
  for (const era of matched) {
    if (era in eraCounts) eraCounts[era]++;
  }
}

const seedById = new Map(seed.scores.map((s) => [s.id, s]));
const localeDicts = {
  en: JSON.parse(readFileSync('src/i18n/en.json', 'utf8')),
  'zh-TW': JSON.parse(readFileSync('src/i18n/locales/zh-TW.json', 'utf8')),
  ja: JSON.parse(readFileSync('src/i18n/locales/ja.json', 'utf8')),
  ko: JSON.parse(readFileSync('src/i18n/locales/ko.json', 'utf8')),
  de: JSON.parse(readFileSync('src/i18n/locales/de.json', 'utf8')),
  fr: JSON.parse(readFileSync('src/i18n/locales/fr.json', 'utf8')),
};

const playlistI18nPath = 'catalog/playlist-i18n.json';
const playlistI18nById = existsSync(playlistI18nPath)
  ? JSON.parse(readFileSync(playlistI18nPath, 'utf8'))
  : {};

function playlistI18n(spec) {
  const byId = playlistI18nById[spec.id];
  const out = {};
  for (const [locale, dict] of Object.entries(localeDicts)) {
    const override = byId?.[locale];
    const title =
      (typeof override?.title === 'string' && override.title.trim()) || dict[spec.title];
    const tagline =
      (typeof override?.tagline === 'string' && override.tagline.trim()) || dict[spec.tagline];
    const description =
      (typeof override?.description === 'string' && override.description.trim()) ||
      dict[spec.description];
    if (title || tagline || description) {
      out[locale] = {
        ...(title ? { title } : {}),
        ...(tagline ? { tagline } : {}),
        ...(description ? { description } : {}),
      };
    }
  }
  return out;
}

// 5. Curated preset playlists (validated against albums.json and seed/manifest.json)
const seenPlaylistIds = new Set();
const resolvedPlaylists = CURATED_PLAYLISTS.map((spec, playlistIndex) => {
  if (seenPlaylistIds.has(spec.id)) {
    throw new Error('Duplicate playlist id: ' + spec.id);
  }
  seenPlaylistIds.add(spec.id);

  const seenTrackIds = new Set();
  const composersSet = new Set();
  let knownSeconds = 0;
  let knownCount = 0;

  const tracks = spec.tracks.map((item) => {
    if (seenTrackIds.has(item.id)) {
      throw new Error(`Duplicate track ${item.id} in playlist ${spec.id}`);
    }
    seenTrackIds.add(item.id);

    const hit = byScore.get(item.id);
    const seedEntry = seedById.get(item.id);
    if (!hit && !seedEntry) {
      throw new Error(`Missing score ${item.id} in playlist ${spec.id}`);
    }

    const composer = hit ? hit.album.composer : seedEntry.composer;
    composersSet.add(canonical(composer));

    const fallbackZh = hit
      ? hit.track.name || hit.track.scores[0]?.[1] || hit.album.name
      : seedEntry.displayName || seedEntry.name;
    const fallbackEn = hit
      ? hit.track.en || hit.track.scores[0]?.[2] || hit.album.en || fallbackZh
      : seedEntry.displayNameEn || seedEntry.nameEn || fallbackZh;

    const titleZh = item.titleZh || fallbackZh;
    const titleEn = item.titleEn || fallbackEn;
    const subtitleZh = item.subtitleZh ?? (hit && titleZh !== hit.album.name ? hit.album.name : '');
    const subtitleEn =
      item.subtitleEn ??
      (hit && titleEn !== (hit.album.en || hit.album.name) ? hit.album.en || hit.album.name : '');

    const secs = recordDurations[item.id] ?? scoreFacts[item.id]?.seconds;
    const seconds =
      typeof secs === 'number' && Number.isFinite(secs) && secs > 0 ? Math.round(secs) : undefined;
    if (seconds) {
      knownSeconds += seconds;
      knownCount++;
    }

    return {
      id: item.id,
      composer,
      titleZh,
      titleEn,
      ...(subtitleZh ? { subtitleZh } : {}),
      ...(subtitleEn ? { subtitleEn } : {}),
      ...(hit ? { albumId: hit.album.id, position: hit.position } : {}),
      ...(seconds ? { seconds } : {}),
    };
  });

  const covers = spec.customCovers
    ? spec.customCovers
    : spec.coverAlbumIds.map((albumId) => coverFor(albumId));

  const averageSeconds = knownCount >= 3 ? knownSeconds / knownCount : 195;
  const totalEstimatedSeconds = knownSeconds + (tracks.length - knownCount) * averageSeconds;
  const estimatedMinutes = Math.max(5, Math.round(totalEstimatedSeconds / 60));

  return {
    id: spec.id,
    category: spec.category,
    featured: Boolean(spec.featured),
    sortOrder: (playlistIndex + 1) * 10,
    title: spec.title,
    tagline: spec.tagline,
    description: spec.description,
    i18n: playlistI18n(spec),
    accent: spec.accent,
    trackCount: tracks.length,
    composerCount: composersSet.size,
    estimatedMinutes,
    covers,
    tracks,
  };
});

const playlistsOutput = JSON.stringify(resolvedPlaylists) + '\n';
writeFileSync('catalog/works/playlists.json', playlistsOutput);

const featuredPlaylists = resolvedPlaylists
  .filter((p) => p.featured)
  .map(({ tracks: _tracks, description: _description, i18n: _i18n, ...summary }) => summary);

const showcase = {
  stats: {
    playablePieces,
    albums: albums.length,
    composers: seenComposers.size,
    playlists: resolvedPlaylists.length,
    sets: allSets ? allSets.length : cycles.length,
    guides: allGuides ? allGuides.length : guides.length,
  },
  eras: eraCounts,
  playlists: featuredPlaylists,
  cycles,
  guides,
  composers,
};

const output = JSON.stringify(showcase) + '\n';
writeFileSync('catalog/works/discover-showcase.json', output);
console.log(
  `Wrote catalog/works/playlists.json (${Buffer.byteLength(playlistsOutput)} bytes, ${resolvedPlaylists.length} playlists)`,
);
console.log(
  `Wrote catalog/works/discover-showcase.json (${Buffer.byteLength(output)} bytes)`,
  showcase.stats,
  showcase.eras,
);
