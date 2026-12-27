import { dimensions, matchesFacet, type Selections } from '../../../catalog/discovery';
import { genres } from './browseIndex';
import { groups } from './WorkInfo';

export const WORK_STATES = {
  available: '有谱可听',
  complete: '分曲已齐',
  partial: '部分收录',
  missing: '待补谱',
} as const;

export type WorkState = keyof typeof WORK_STATES;
export type ComposerOrder = 'size' | 'name';

const MAX_QUERY_LEN = 100;
const MAX_COLLECTION_LEN = 160;
const MAX_SCORE_PAGES = 20;
const MAX_ALBUM_OFFSET = 10_000;
const MAX_WORK_OFFSET = 100_000;
const DEFAULT_COMPOSER_COUNT = 24;
const MAX_COMPOSER_COUNT = 2000;

function hasControlChar(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function cleanText(raw: string | null, maxLen: number): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > maxLen || hasControlChar(trimmed)) return '';
  return trimmed;
}

function parseIntInRange(raw: string | null, min: number, max: number, fallback: number): number {
  if (!raw || !/^\d+$/.test(raw)) return fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < min || value > max) return fallback;
  return value;
}

function buildQueryUrl(pathname: string, entries: readonly (readonly [string, string])[]): string {
  const params = new URLSearchParams();
  for (const [key, value] of entries) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

export interface ScoresQueryState {
  composer: string;
  collection: string;
  selected: Selections;
  term: string;
  pages: number;
}

export function parseScoresQuery(search: string): ScoresQueryState {
  const params = new URLSearchParams(search);
  const selected: Selections = {};
  for (const dim of dimensions) {
    const val = params.get(dim);
    if (val && matchesFacet(dim, val)) {
      selected[dim] = val;
    }
  }
  const composer = cleanText(params.get('composer'), MAX_QUERY_LEN);
  const collection = composer ? cleanText(params.get('collection'), MAX_COLLECTION_LEN) : '';
  const term = cleanText(params.get('q'), MAX_QUERY_LEN);
  const pages = parseIntInRange(params.get('pages'), 1, MAX_SCORE_PAGES, 1);
  return { composer, collection, selected, term, pages };
}

export function formatScoresUrl(state: ScoresQueryState): string {
  const entries: [string, string][] = [];
  for (const dim of dimensions) {
    const val = state.selected[dim];
    if (val && matchesFacet(dim, val)) entries.push([dim, val]);
  }
  if (state.composer) entries.push(['composer', state.composer]);
  if (state.composer && state.collection) entries.push(['collection', state.collection]);
  const term = state.term.trim();
  if (term) entries.push(['q', term.slice(0, MAX_QUERY_LEN)]);
  if (state.pages > 1) entries.push(['pages', String(Math.min(state.pages, MAX_SCORE_PAGES))]);
  return buildQueryUrl('/browse/scores', entries);
}

export interface AlbumsQueryState {
  genre: string;
  artist: string;
  offset: number;
  search: string;
}

export function parseAlbumsQuery(search: string): AlbumsQueryState {
  const params = new URLSearchParams(search);
  const rawGenre = params.get('genre') ?? '';
  const genre = Object.hasOwn(genres, rawGenre) ? rawGenre : '';
  const artist = cleanText(params.get('artist'), MAX_QUERY_LEN);
  const offset = parseIntInRange(params.get('offset'), 0, MAX_ALBUM_OFFSET, 0);
  const term = cleanText(params.get('q'), MAX_QUERY_LEN);
  return { genre, artist, offset, search: term };
}

export function formatAlbumsUrl(state: AlbumsQueryState): string {
  const term = state.search.trim();
  return buildQueryUrl('/albums', [
    ['genre', Object.hasOwn(genres, state.genre) ? state.genre : ''],
    ['artist', state.artist],
    ['q', term ? term.slice(0, MAX_QUERY_LEN) : ''],
    ['offset', state.offset > 0 ? String(Math.min(state.offset, MAX_ALBUM_OFFSET)) : ''],
  ]);
}

export interface WorksQueryState {
  group: string;
  state: string;
  offset: number;
  search: string;
}

const VALID_GROUPS = new Set<string>(groups);

export function parseWorksQuery(search: string): WorksQueryState {
  const params = new URLSearchParams(search);
  const rawGroup = params.get('group') ?? '';
  const group = VALID_GROUPS.has(rawGroup) ? rawGroup : '';
  const rawState = params.get('state') ?? '';
  const state = Object.hasOwn(WORK_STATES, rawState) ? rawState : '';
  const offset = parseIntInRange(params.get('offset'), 0, MAX_WORK_OFFSET, 0);
  const term = cleanText(params.get('q'), MAX_QUERY_LEN);
  return { group, state, offset, search: term };
}

export function formatWorksUrl(state: WorksQueryState): string {
  const term = state.search.trim();
  return buildQueryUrl('/works', [
    ['group', VALID_GROUPS.has(state.group) ? state.group : ''],
    ['state', Object.hasOwn(WORK_STATES, state.state) ? state.state : ''],
    ['q', term ? term.slice(0, MAX_QUERY_LEN) : ''],
    ['offset', state.offset > 0 ? String(Math.min(state.offset, MAX_WORK_OFFSET)) : ''],
  ]);
}

export interface ComposersQueryState {
  order: ComposerOrder;
  count: number;
  search: string;
}

export function parseComposersQuery(search: string): ComposersQueryState {
  const params = new URLSearchParams(search);
  const rawOrder = params.get('order');
  const order: ComposerOrder = rawOrder === 'name' ? 'name' : 'size';
  const count = parseIntInRange(
    params.get('count'),
    DEFAULT_COMPOSER_COUNT,
    MAX_COMPOSER_COUNT,
    DEFAULT_COMPOSER_COUNT,
  );
  const term = cleanText(params.get('q'), MAX_QUERY_LEN);
  return { order, count, search: term };
}

export function formatComposersUrl(state: ComposersQueryState): string {
  const term = state.search.trim();
  return buildQueryUrl('/composers', [
    ['order', state.order === 'name' ? 'name' : ''],
    ['q', term ? term.slice(0, MAX_QUERY_LEN) : ''],
    [
      'count',
      state.count > DEFAULT_COMPOSER_COUNT ? String(Math.min(state.count, MAX_COMPOSER_COUNT)) : '',
    ],
  ]);
}
