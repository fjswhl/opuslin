import { editionCredit } from '../../catalog/composers';
import { displayComposerName, localizeCatalogText } from '../../catalog/composerLocales';
import { scoreTitleRevision } from '../../catalog/scoreTitleRevision';
import { ensureScoreTitles, localizeScore } from '../../catalog/search';
import type { Selections } from '../../catalog/discovery';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getLocale, isChineseLocale, t } from '../i18n';
import editions from '../../catalog/works/editions/manifest.json';

export interface ScorePreset {
  number: number;
  id: string;
  file: string;
  name: string;
  subtitle?: string;
  displayName?: string;
  credit?: string;
  nameEn?: string;
  subtitleEn?: string;
  displayNameEn?: string;
  creditEn?: string;
  title?: string;
  bars?: number;
  art?: string;
  composer: string;
  url: string;
  scoreType?: string;
  collection?: string;
  sourceName?: string;
  sourceUrl?: string;
  transcriber?: string;
  uploader?: string;
  license?: string;
  licenseUrl?: string;
}
export function label(
  p: ScorePreset,
  key: 'name' | 'subtitle' | 'displayName' | 'credit' | 'transcriber',
) {
  if (key === 'transcriber') return editionCredit(p.transcriber || '');
  const locale = getLocale();
  const chinese = isChineseLocale(locale);
  const raw = (!chinese && p[`${key}En`]) || p[key] || '';
  const text = chinese ? localizeCatalogText(raw, locale) : raw;
  // Public editions and saved favorites can contain credits from before the rename.
  return key === 'credit' || key === 'subtitle' ? editionCredit(text) : text;
}
export function composerName(composer: string) {
  if (composer === '周杰伦' || composer === '林俊杰') return t(composer);
  return displayComposerName(composer, getLocale());
}

async function read<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal });
  if (!response.ok) throw Error('Catalog HTTP ' + response.status);
  return response.json();
}
const known = new Map<string, { score: ScorePreset; expires: number }>();
const warmedSingleScore = new Set<string>();

function markSingleScoreWarmed(id: string) {
  warmedSingleScore.delete(id);
  warmedSingleScore.add(id);
  if (warmedSingleScore.size > 160) {
    warmedSingleScore.delete(warmedSingleScore.values().next().value!);
  }
}

export function clearPresetCache() {
  known.clear();
  warmedSingleScore.clear();
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('pianora:sw-updated', clearPresetCache);
}

export function rememberPreset(item: ScorePreset) {
  return remember(item);
}

function remember(item: ScorePreset) {
  // The offline cache may hold metadata from before a title was translated.
  const score = localizeScore(item);
  known.delete(score.id);
  known.set(score.id, { score, expires: Date.now() + 600_000 });
  if (known.size > 160) known.delete(known.keys().next().value!);
  return score;
}
const editionUrls = import.meta.glob<string>('../../catalog/works/editions/*.ly', {
  query: '?url&no-inline', import: 'default', eager: true,
});

export const bundledScores: ScorePreset[] = editions.scores.map(edition => ({
  ...edition, url: editionUrls['../../catalog/works/editions/' + edition.file],
}));

export async function getPreset(id: string, signal?: AbortSignal): Promise<ScorePreset> {
  const edition = bundledScores.find(score => score.id === id);
  if (edition) return edition;
  const cached = known.get(id);
  const path = '/api/catalog/scores/' + encodeURIComponent(id);
  if (cached && cached.expires > Date.now()) {
    // Promote on hit for true LRU order.
    known.delete(id);
    known.set(id, cached);
    // The editor and stand can open from list data, but a reload requests
    // the single-score URL. Warm it once per score per session.
    if (
      !warmedSingleScore.has(id) &&
      typeof navigator !== 'undefined' &&
      navigator.onLine &&
      'serviceWorker' in navigator
    ) {
      markSingleScoreWarmed(id);
      void fetch(path, { priority: 'low' })
        .then((res) => {
          if (!res.ok) warmedSingleScore.delete(id);
        })
        .catch(() => {
          warmedSingleScore.delete(id);
        });
    }
    return cached.score;
  }
  const [score] = await Promise.all([
    read<ScorePreset>(path, signal),
    ensureScoreTitles().catch(() => undefined),
  ]);
  markSingleScoreWarmed(score.id);
  return remember(score);
}

interface Page<T> {
  items: T[];
  next: string | number | null;
  total?: number;
  pages?: number;
}
function usePages<T>(path: string | null, mapItem?: (item: T) => T, allPages = false, initialPages = 1) {
  const [page, setPage] = useState<Page<T>>({ items: [], next: null, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const active = useRef<AbortController | null>(null);
  const targetPages = useRef(initialPages);
  targetPages.current = initialPages;
  const load = useCallback(
    async (cursor: Page<T>['next']) => {
      active.current?.abort();
      if (!path) {
        setPage({ items: [], next: null, pages: 0 });
        setLoading(false);
        setError(false);
        return;
      }
      const controller = new AbortController();
      active.current = controller;
      setLoading(true);
      setError(false);
      if (cursor === null) setPage({ items: [], next: null, pages: 0 });
      try {
        const url = new URL(path, window.location.origin);
        let next = cursor;
        let fetched = 0;
        const limit = cursor === null ? Math.max(1, targetPages.current) : 1;
        do {
          const append = next !== null;
          if (next !== null) url.searchParams.set('after', String(next));
          const [result] = await Promise.all([
            read<Page<T>>(url.toString(), controller.signal),
            mapItem ? ensureScoreTitles().catch(() => undefined) : Promise.resolve(),
          ]);
          if (controller.signal.aborted) return;
          if (mapItem) result.items = result.items.map(mapItem);
          fetched++;
          setPage(old => ({
            ...result,
            items: append ? [...old.items, ...result.items] : result.items,
            pages: append ? (old.pages ?? 0) + 1 : 1,
          }));
          next = result.next;
        } while ((allPages || fetched < limit) && next !== null);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [path, mapItem, allPages],
  );
  useEffect(() => {
    void load(null);
    return () => active.current?.abort();
  }, [load]);
  return { ...page, error, loading, more: () => load(page.next) };
}
export const useScores = (composer = '', collection = '', selections: Selections = {}, search = '', initialPages = 1) => {
  const query = new URLSearchParams();
  if (composer) query.set('composer', composer);
  if (composer && collection) query.set('collection', collection);
  for (const [dimension, value] of Object.entries(selections)) if (value) query.set(dimension, value);
  if (search) {
    query.set('q', search);
    query.set('titles', scoreTitleRevision);
  }
  return usePages<ScorePreset>(
    '/api/catalog/scores' + (query.size ? '?' + query : ''),
    remember,
    false,
    initialPages,
  );
};
export const useCollections = (composer: string) =>
  usePages<{ collection: string; pieces: number }>(
    composer
      ? '/api/catalog/collections?composer=' + encodeURIComponent(composer)
      : null,
    undefined, true,
  );
export const useComposers = (enabled = true) =>
  usePages<{ composer: string; pieces: number }>(enabled ? '/api/catalog/composers' : null, undefined, true);
export type ComposerCatalogue = ReturnType<typeof useComposers>;

export async function fetchComposersCatalogue(cursor: string | number | null, signal: AbortSignal) {
  let next = cursor;
  let items: { composer: string; pieces: number }[] = [];
  let pages = 0;
  let total: number | undefined;
  do {
    const url = new URL('/api/catalog/composers', window.location.origin);
    if (next !== null) url.searchParams.set('after', String(next));
    const res = await fetch(url.toString(), { signal });
    if (!res.ok) throw Error('Catalog HTTP ' + res.status);
    const data = (await res.json()) as {
      items: { composer: string; pieces: number }[];
      next: string | number | null;
      total?: number;
    };
    if (signal.aborted) return null;
    items = [...items, ...data.items];
    next = data.next;
    total = data.total;
    pages++;
  } while (next !== null);
  return { items, next, total, pages };
}
