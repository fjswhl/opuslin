// Node-only local dev/preview helpers for vite.config.ts previewPlaylistsApi().
// Reads catalog/works/{playlists,sets,guides}.json lazily from disk so neither
// the Cloudflare Worker nor `vite build` bundles or parses editorial seed JSON.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type {
  CuratedGuideItem,
  CuratedGuideListResponse,
  CuratedSetDetail,
  CuratedSetListResponse,
  CuratedSetSummary,
} from '../catalog/editorialTypes';
import type {
  PlaylistCover,
  PlaylistDetail,
  PlaylistI18nEntry,
  PlaylistListResponse,
  PlaylistSummary,
  PlaylistTrack,
} from '../catalog/playlistTypes';
import {
  filterGuides,
  filterSets,
  type GuideListQuery,
  type SetListQuery,
} from '../worker/editorial';
import {
  buildCategoryCounts,
  matchesPlaylistQuery,
  tokenizeSearch,
  type PlaylistListQuery,
} from '../worker/playlists';

interface SeedPlaylistRaw {
  id: string;
  category: string;
  featured: boolean;
  sortOrder?: number;
  accent: string;
  title: string;
  tagline: string;
  description: string;
  i18n?: Record<string, PlaylistI18nEntry>;
  covers: PlaylistCover[];
  trackCount: number;
  composerCount: number;
  estimatedMinutes: number;
  tracks: PlaylistTrack[];
}

interface SeedPlaylistRecord {
  summary: PlaylistSummary;
  description: string;
  tracks: PlaylistTrack[];
}

interface SeedSetRecord {
  summary: CuratedSetSummary;
  scoreIds: string[];
}

let cachedPlaylists: SeedPlaylistRecord[] | null = null;
let cachedSets: SeedSetRecord[] | null = null;
let cachedGuides: CuratedGuideItem[] | null = null;

function loadSeedPlaylists(): SeedPlaylistRecord[] {
  if (cachedPlaylists) return cachedPlaylists;
  const raw = JSON.parse(
    readFileSync(resolve('catalog/works/playlists.json'), 'utf8'),
  ) as SeedPlaylistRaw[];
  cachedPlaylists = raw.map((item, idx) => ({
    summary: {
      id: item.id,
      category: item.category,
      featured: Boolean(item.featured),
      sortOrder: item.sortOrder ?? (idx + 1) * 10,
      accent: item.accent,
      title: item.title,
      tagline: item.tagline,
      i18n: item.i18n ?? {},
      covers: item.covers,
      trackCount: item.trackCount,
      composerCount: item.composerCount,
      estimatedMinutes: item.estimatedMinutes,
      updatedAt: 0,
    },
    description: item.description,
    tracks: item.tracks,
  }));
  return cachedPlaylists;
}

function loadSeedSets(): SeedSetRecord[] {
  if (cachedSets) return cachedSets;
  const raw = JSON.parse(
    readFileSync(resolve('catalog/works/sets.json'), 'utf8'),
  ) as CuratedSetDetail[];
  cachedSets = raw.map((item, idx) => ({
    summary: {
      id: item.id,
      kind: item.kind === 'album' ? 'album' : 'cycle',
      albumId: item.albumId,
      composer: item.composer,
      genre: item.genre,
      featured: Boolean(item.featured),
      sortOrder: item.sortOrder ?? (idx + 1) * 10,
      title: item.title,
      enTitle: item.enTitle,
      caption: item.caption,
      i18n: item.i18n ?? {},
      covers: item.covers,
      volumeCount: item.volumeCount,
      trackCount: item.trackCount,
      ...(item.daCapo ? { daCapo: true } : {}),
      updatedAt: 0,
    },
    scoreIds: item.scoreIds,
  }));
  return cachedSets;
}

function loadSeedGuides(): CuratedGuideItem[] {
  if (cachedGuides) return cachedGuides;
  const raw = JSON.parse(
    readFileSync(resolve('catalog/works/guides.json'), 'utf8'),
  ) as CuratedGuideItem[];
  cachedGuides = raw.map((item, idx) => ({
    id: item.id,
    scoreId: item.scoreId,
    composer: item.composer,
    albumId: item.albumId,
    position: item.position,
    featured: Boolean(item.featured),
    sortOrder: item.sortOrder ?? (idx + 1) * 10,
    pieceZh: item.pieceZh,
    pieceEn: item.pieceEn,
    title: item.title,
    note: item.note,
    i18n: item.i18n ?? {},
    cover: item.cover,
    updatedAt: 0,
  }));
  return cachedGuides;
}

function selectRelated(
  target: { id: string; category: string },
  allPublished: readonly PlaylistSummary[],
): PlaylistSummary[] {
  const same = allPublished.filter((p) => p.id !== target.id && p.category === target.category);
  const featuredOthers = allPublished.filter(
    (p) => p.id !== target.id && p.category !== target.category && p.featured,
  );
  const rest = allPublished.filter(
    (p) => p.id !== target.id && p.category !== target.category && !p.featured,
  );
  return [...same, ...featuredOthers, ...rest].slice(0, 3);
}

export function queryPreviewPlaylistsList(query: PlaylistListQuery): PlaylistListResponse {
  const records = loadSeedPlaylists();
  const words = query.q ? tokenizeSearch(query.q) : [];
  const uniqueTracks = new Set(records.flatMap((r) => r.tracks.map((tr) => tr.id))).size;
  const filtered = records.filter((rec) => {
    if (query.featured && !rec.summary.featured) return false;
    if (query.category && rec.summary.category !== query.category) return false;
    return matchesPlaylistQuery(rec.summary, rec.description, rec.tracks, words);
  });
  return {
    items: filtered.map((r) => r.summary),
    total: records.length,
    filteredTotal: filtered.length,
    categories: buildCategoryCounts(records.map((r) => r.summary)),
    uniqueTracks,
    source: 'seed',
  };
}

export function queryPreviewPlaylistDetail(id: string): PlaylistDetail | null {
  const records = loadSeedPlaylists();
  const found = records.find((r) => r.summary.id === id);
  if (!found) return null;
  return {
    ...found.summary,
    description: found.description,
    tracks: found.tracks,
    related: selectRelated(
      found.summary,
      records.map((r) => r.summary),
    ),
  };
}

export function queryPreviewSetsList(query: SetListQuery): CuratedSetListResponse {
  const summaries = loadSeedSets().map((r) => r.summary);
  const filtered = filterSets(summaries, query);
  return {
    items: filtered,
    total: summaries.length,
    filteredTotal: filtered.length,
    source: 'seed',
  };
}

export function queryPreviewSetDetail(id: string): CuratedSetDetail | null {
  const found = loadSeedSets().find((r) => r.summary.id === id);
  if (!found) return null;
  return {
    ...found.summary,
    scoreIds: [...found.scoreIds],
  };
}

export function queryPreviewGuidesList(query: GuideListQuery): CuratedGuideListResponse {
  const records = loadSeedGuides();
  const filtered = filterGuides(records, query);
  return {
    items: filtered,
    total: records.length,
    filteredTotal: filtered.length,
    source: 'seed',
  };
}
