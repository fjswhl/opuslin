// Validate CURATED_SETS and CURATED_GUIDES against catalog/works/albums.json,
// catalog/works/openings.json, and catalog/editorial-i18n.json, then generate
// catalog/works/sets.json and catalog/works/guides.json.
// Usage:
//   node --experimental-strip-types scripts/build-editorial.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { CURATED_GUIDES, CURATED_SETS } from '../catalog/curatedEditorial.ts';
import { writeEditorialRevision } from './editorial-revision.mjs';

const REQUIRED_LOCALES = ['en', 'zh-TW', 'ja', 'ko', 'de', 'fr'];
const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
const GENRE_PATTERN = /^[a-z0-9-]{1,32}$/;

const albums = JSON.parse(readFileSync('catalog/works/albums.json', 'utf8'));
const openings = JSON.parse(readFileSync('catalog/works/openings.json', 'utf8'));
const editorialI18n = JSON.parse(readFileSync('catalog/editorial-i18n.json', 'utf8'));

const albumsById = new Map(albums.map((a) => [a.id, a]));
const byScore = new Map();
for (const album of albums) {
  album.tracks.forEach((track, i) => {
    for (const [id] of track.scores) {
      byScore.set(id, { album, position: i + 1, track });
    }
  });
}

function coverFor(albumId) {
  const album = albumsById.get(albumId);
  if (!album) throw new Error('Missing cover album: ' + albumId);
  const art = openings[album.id];
  if (!art) throw new Error('Missing opening cover art for album: ' + albumId);
  return {
    albumId: album.id,
    title: album.composer,
    subtitle: album.en || album.name,
    art,
  };
}

function resolveSetI18n(spec) {
  const dict = editorialI18n?.sets?.[spec.id];
  if (!dict || typeof dict !== 'object') {
    throw new Error(`Missing catalog/editorial-i18n.json sets entry for ${spec.id}`);
  }
  const out = {};
  for (const locale of REQUIRED_LOCALES) {
    const entry = dict[locale];
    const title = typeof entry?.title === 'string' ? entry.title.trim() : '';
    const caption = typeof entry?.caption === 'string' ? entry.caption.trim() : '';
    if (!title || !caption) {
      throw new Error(`Incomplete sets i18n for ${spec.id} (${locale}): title and caption are required`);
    }
    out[locale] = { title, caption };
  }
  return out;
}

function resolveGuideI18n(spec) {
  const dict = editorialI18n?.guides?.[spec.id];
  if (!dict || typeof dict !== 'object') {
    throw new Error(`Missing catalog/editorial-i18n.json guides entry for ${spec.id}`);
  }
  const out = {};
  for (const locale of REQUIRED_LOCALES) {
    const entry = dict[locale];
    const title = typeof entry?.title === 'string' ? entry.title.trim() : '';
    const note = typeof entry?.note === 'string' ? entry.note.trim() : '';
    const piece = typeof entry?.piece === 'string' ? entry.piece.trim() : '';
    if (!title || !note || !piece) {
      throw new Error(
        `Incomplete guides i18n for ${spec.id} (${locale}): title, note, and piece are required`,
      );
    }
    out[locale] = { title, note, piece };
  }
  return out;
}

const seenSetIds = new Set();
const resolvedSets = CURATED_SETS.map((spec) => {
  if (!ID_PATTERN.test(spec.id) || seenSetIds.has(spec.id)) {
    throw new Error('Invalid or duplicate set id: ' + spec.id);
  }
  seenSetIds.add(spec.id);

  if (spec.kind !== 'cycle' && spec.kind !== 'album') {
    throw new Error(`Invalid set kind for ${spec.id}: ${spec.kind}`);
  }
  if (!GENRE_PATTERN.test(spec.genre)) {
    throw new Error(`Invalid set genre for ${spec.id}: ${spec.genre}`);
  }
  if (!Array.isArray(spec.coverAlbumIds) || spec.coverAlbumIds.length === 0) {
    throw new Error(`Missing coverAlbumIds for ${spec.id}`);
  }

  let volumeCount = 1;
  let scoreIds = [];
  let daCapo = Boolean(spec.daCapo);

  if (spec.kind === 'cycle') {
    const parts = albums
      .filter((a) => a.cycle?.id === spec.albumId)
      .sort((a, b) => a.cycle.order - b.cycle.order);
    if (!parts.length) {
      throw new Error(`Missing cycle in albums.json: ${spec.albumId} (set ${spec.id})`);
    }
    if (parts[0].composer !== spec.composer) {
      throw new Error(
        `Composer mismatch for cycle ${spec.id}: spec=${spec.composer}, albums.json=${parts[0].composer}`,
      );
    }
    volumeCount = parts.length;
    scoreIds = parts.flatMap((part) =>
      part.cycle.members.map((member) => {
        const track = part.tracks[member.position - 1];
        const scoreId = track?.scores?.[0]?.[0];
        if (!scoreId) {
          throw new Error(
            `Missing playable score for cycle ${spec.id} album ${part.id} position ${member.position}`,
          );
        }
        return scoreId;
      }),
    );
  } else {
    const album = albumsById.get(spec.albumId);
    if (!album) {
      throw new Error(`Missing album in albums.json: ${spec.albumId} (set ${spec.id})`);
    }
    if (album.composer !== spec.composer) {
      throw new Error(
        `Composer mismatch for album ${spec.id}: spec=${spec.composer}, albums.json=${album.composer}`,
      );
    }
    volumeCount = 1;
    scoreIds = album.tracks
      .filter((track) => Array.isArray(track.scores) && track.scores.length > 0)
      .map((track) => track.scores[0][0]);
    if (!scoreIds.length) {
      throw new Error(`Album ${spec.albumId} has no playable scores (set ${spec.id})`);
    }
    if (album.daCapo) daCapo = true;
  }

  const covers = spec.coverAlbumIds.map((albumId) => coverFor(albumId));
  const i18n = resolveSetI18n(spec);

  return {
    id: spec.id,
    kind: spec.kind,
    albumId: spec.albumId,
    composer: spec.composer,
    genre: spec.genre,
    featured: Boolean(spec.featured),
    sortOrder: spec.sortOrder,
    title: spec.title,
    enTitle: spec.enTitle,
    caption: spec.caption,
    i18n,
    covers,
    volumeCount,
    trackCount: scoreIds.length,
    ...(daCapo ? { daCapo: true } : {}),
    scoreIds,
  };
});

const seenGuideIds = new Set();
const seenGuideScores = new Set();
const resolvedGuides = CURATED_GUIDES.map((spec) => {
  if (!ID_PATTERN.test(spec.id) || seenGuideIds.has(spec.id)) {
    throw new Error('Invalid or duplicate guide id: ' + spec.id);
  }
  seenGuideIds.add(spec.id);

  if (!spec.scoreId || seenGuideScores.has(spec.scoreId)) {
    throw new Error('Invalid or duplicate guide scoreId: ' + spec.scoreId);
  }
  seenGuideScores.add(spec.scoreId);

  const hit = byScore.get(spec.scoreId);
  if (!hit) {
    throw new Error(`Missing guide score in albums.json: ${spec.scoreId} (guide ${spec.id})`);
  }
  if (hit.album.composer !== spec.composer) {
    throw new Error(
      `Composer mismatch for guide ${spec.id}: spec=${spec.composer}, albums.json=${hit.album.composer}`,
    );
  }

  const i18n = resolveGuideI18n(spec);

  return {
    id: spec.id,
    scoreId: spec.scoreId,
    composer: hit.album.composer,
    albumId: hit.album.id,
    position: hit.position,
    featured: Boolean(spec.featured),
    sortOrder: spec.sortOrder,
    pieceZh: spec.pieceZh,
    pieceEn: spec.pieceEn,
    title: spec.title,
    note: spec.note,
    i18n,
    cover: coverFor(hit.album.id),
  };
});

const setsOutput = JSON.stringify(resolvedSets) + '\n';
const guidesOutput = JSON.stringify(resolvedGuides) + '\n';

writeFileSync('catalog/works/sets.json', setsOutput, 'utf8');
writeFileSync('catalog/works/guides.json', guidesOutput, 'utf8');
const editorialRev = writeEditorialRevision();

const totalSetTracks = resolvedSets.reduce((sum, s) => sum + s.trackCount, 0);
console.log(
  `Wrote catalog/works/sets.json (${Buffer.byteLength(setsOutput)} bytes, ${resolvedSets.length} sets, ${resolvedSets.filter((s) => s.featured).length} featured, ${totalSetTracks} tracks)`,
);
console.log(
  `Wrote catalog/works/guides.json (${Buffer.byteLength(guidesOutput)} bytes, ${resolvedGuides.length} guides, ${resolvedGuides.filter((g) => g.featured).length} featured, editorialRevision=${editorialRev})`,
);
