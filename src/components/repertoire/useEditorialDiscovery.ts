import { useCallback, useEffect, useState } from 'react';
import showcase from '../../../catalog/works/discover-showcase.json';
import { useLocale } from '../../i18n';
import type { AlbumPlayback } from '../../store/useScoreStore';
import {
  fetchCuratedGuides,
  fetchCuratedSetDetail,
  fetchCuratedSets,
  type CuratedGuideItem,
  type CuratedGuideListQuery,
  type CuratedSetDetail,
  type CuratedSetKind,
  type CuratedSetListQuery,
  type CuratedSetSummary,
  type EditorialGuideI18nEntry,
  type EditorialSetI18nEntry,
  type PlaylistCover,
} from './editorialCatalog';

type OpenScoreCallback = (id: string, play: boolean, playback?: AlbumPlayback) => void;

interface ShowcaseCycleRaw {
  id: string;
  kind?: CuratedSetKind;
  albumId?: string;
  composer: string;
  genre?: string;
  name?: string;
  title?: string;
  en?: string;
  enTitle?: string;
  caption?: string;
  i18n?: Record<string, EditorialSetI18nEntry>;
  tracks?: number;
  trackCount?: number;
  volumes?: number;
  volumeCount?: number;
  daCapo?: boolean;
  covers: PlaylistCover[];
}

interface ShowcaseGuideRaw {
  id?: string;
  scoreId: string;
  composer: string;
  albumId: string;
  position: number;
  title: string;
  note: string;
  pieceZh: string;
  pieceEn: string;
  i18n?: Record<string, EditorialGuideI18nEntry>;
  cover: PlaylistCover;
}

function normalizeShowcaseSet(raw: ShowcaseCycleRaw, index: number): CuratedSetSummary {
  const trackCount = raw.trackCount ?? raw.tracks ?? 0;
  const volumeCount = raw.volumeCount ?? raw.volumes ?? 1;
  const caption =
    raw.caption ||
    (raw.id === 'chopin-nocturnes'
      ? '从 Op. 9 到遗作'
      : raw.id.endsWith('-sonatas')
        ? `${volumeCount} 部 · ${trackCount} 个乐章`
        : `${volumeCount} 辑 · ${trackCount} 首`);
  return {
    id: raw.id,
    kind: raw.kind === 'album' ? 'album' : 'cycle',
    albumId: raw.albumId || raw.id,
    composer: raw.composer,
    genre: raw.genre || '',
    featured: true,
    sortOrder: (index + 1) * 10,
    title: raw.title || raw.name || raw.enTitle || raw.en || raw.id,
    enTitle: raw.enTitle || raw.en || raw.title || raw.name || raw.id,
    caption,
    ...(raw.i18n ? { i18n: raw.i18n } : {}),
    covers: raw.covers,
    volumeCount,
    trackCount,
    ...(raw.daCapo ? { daCapo: true } : {}),
  };
}

function normalizeShowcaseGuide(raw: ShowcaseGuideRaw, index: number): CuratedGuideItem {
  return {
    id: raw.id || raw.scoreId,
    scoreId: raw.scoreId,
    composer: raw.composer,
    albumId: raw.albumId,
    position: raw.position,
    featured: true,
    sortOrder: (index + 1) * 10,
    pieceZh: raw.pieceZh,
    pieceEn: raw.pieceEn,
    title: raw.title,
    note: raw.note,
    ...(raw.i18n ? { i18n: raw.i18n } : {}),
    cover: raw.cover,
  };
}

const showcaseStats = showcase.stats as {
  playlists: number;
  sets?: number;
  guides?: number;
};

export const SHOWCASE_FEATURED_SETS: readonly CuratedSetSummary[] = (
  showcase.cycles as unknown as readonly ShowcaseCycleRaw[]
).map(normalizeShowcaseSet);

export const SHOWCASE_FEATURED_GUIDES: readonly CuratedGuideItem[] = (
  showcase.guides as unknown as readonly ShowcaseGuideRaw[]
).map(normalizeShowcaseGuide);

export const SHOWCASE_TOTAL_SETS = showcaseStats.sets ?? SHOWCASE_FEATURED_SETS.length;
export const SHOWCASE_TOTAL_GUIDES = showcaseStats.guides ?? SHOWCASE_FEATURED_GUIDES.length;

export function useFeaturedSets() {
  const locale = useLocale();
  const [sets, setSets] = useState<readonly CuratedSetSummary[]>(SHOWCASE_FEATURED_SETS);
  const [totalSets, setTotalSets] = useState<number>(SHOWCASE_TOTAL_SETS);

  useEffect(() => {
    const abort = new AbortController();
    fetchCuratedSets({ featured: true, lang: locale }, abort.signal)
      .then((res) => {
        if (abort.signal.aborted) return;
        if (res.items.length > 0) {
          setSets(res.items);
          if (res.total > 0) setTotalSets(res.total);
        }
      })
      .catch(() => {
        /* Keep offline showcase snapshot if server is unreachable. */
      });
    return () => abort.abort();
  }, [locale]);

  return { sets, totalSets };
}

export function useFeaturedGuides() {
  const locale = useLocale();
  const [guides, setGuides] = useState<readonly CuratedGuideItem[]>(SHOWCASE_FEATURED_GUIDES);
  const [totalGuides, setTotalGuides] = useState<number>(SHOWCASE_TOTAL_GUIDES);

  useEffect(() => {
    const abort = new AbortController();
    fetchCuratedGuides({ featured: true, lang: locale }, abort.signal)
      .then((res) => {
        if (abort.signal.aborted) return;
        if (res.items.length > 0) {
          setGuides(res.items);
          if (res.total > 0) setTotalGuides(res.total);
        }
      })
      .catch(() => {
        /* Keep offline showcase snapshot if server is unreachable. */
      });
    return () => abort.abort();
  }, [locale]);

  return { guides, totalGuides };
}

export interface CuratedListState<T> {
  items: readonly T[];
  total: number;
  filteredTotal: number;
  loading: boolean;
  error: boolean;
  retry: () => void;
}

export function useCuratedSets(query?: CuratedSetListQuery): CuratedListState<CuratedSetSummary> {
  const locale = useLocale();
  const featured = query?.featured;
  const genre = query?.genre || '';
  const composer = query?.composer || '';
  const kind = query?.kind;
  const q = query?.q?.trim() || '';
  const lang = query?.lang ?? locale;

  const [items, setItems] = useState<readonly CuratedSetSummary[]>([]);
  const [total, setTotal] = useState<number>(SHOWCASE_TOTAL_SETS);
  const [filteredTotal, setFilteredTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);
  const [attempt, setAttempt] = useState<number>(0);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setError(false);
    fetchCuratedSets(
      {
        ...(featured ? { featured: true } : {}),
        ...(genre ? { genre } : {}),
        ...(composer ? { composer } : {}),
        ...(kind ? { kind } : {}),
        ...(q ? { q } : {}),
        lang,
      },
      abort.signal,
      attempt > 0 ? { bypassCache: true } : undefined,
    )
      .then((res) => {
        if (abort.signal.aborted) return;
        setItems(res.items);
        setTotal(res.total);
        setFilteredTotal(res.filteredTotal);
        setLoading(false);
        setError(false);
      })
      .catch(() => {
        if (abort.signal.aborted) return;
        setLoading(false);
        setError(true);
      });
    return () => abort.abort();
  }, [featured, genre, composer, kind, q, lang, attempt]);

  return { items, total, filteredTotal, loading, error, retry };
}

export function useCuratedGuides(
  query?: CuratedGuideListQuery,
): CuratedListState<CuratedGuideItem> {
  const locale = useLocale();
  const featured = query?.featured;
  const composer = query?.composer || '';
  const q = query?.q?.trim() || '';
  const lang = query?.lang ?? locale;

  const [items, setItems] = useState<readonly CuratedGuideItem[]>([]);
  const [total, setTotal] = useState<number>(SHOWCASE_TOTAL_GUIDES);
  const [filteredTotal, setFilteredTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);
  const [attempt, setAttempt] = useState<number>(0);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setError(false);
    fetchCuratedGuides(
      {
        ...(featured ? { featured: true } : {}),
        ...(composer ? { composer } : {}),
        ...(q ? { q } : {}),
        lang,
      },
      abort.signal,
      attempt > 0 ? { bypassCache: true } : undefined,
    )
      .then((res) => {
        if (abort.signal.aborted) return;
        setItems(res.items);
        setTotal(res.total);
        setFilteredTotal(res.filteredTotal);
        setLoading(false);
        setError(false);
      })
      .catch(() => {
        if (abort.signal.aborted) return;
        setLoading(false);
        setError(true);
      });
    return () => abort.abort();
  }, [featured, composer, q, lang, attempt]);

  return { items, total, filteredTotal, loading, error, retry };
}

export interface CuratedSetError {
  setId: string;
  albumId?: string;
  cause?: unknown;
}

export interface CuratedSetStarterOptions {
  onStart?: () => void;
  onError?: (error: CuratedSetError) => void;
}

export function useCuratedSetStarter(
  openScore: OpenScoreCallback,
  options?: CuratedSetStarterOptions,
) {
  const [startingSet, setStartingSet] = useState('');
  const [setError, setSetError] = useState<CuratedSetError | null>(null);

  const clearSetError = useCallback(() => {
    setSetError(null);
  }, []);

  async function startSet(
    setId: string,
    albumId?: string,
    startOptions?: { bypassCache?: boolean },
  ) {
    if (startingSet) return;
    setStartingSet(setId);
    setSetError(null);
    options?.onStart?.();
    try {
      let detail: CuratedSetDetail | null = null;
      try {
        detail = await fetchCuratedSetDetail(
          setId,
          undefined,
          startOptions?.bypassCache ? { bypassCache: true } : undefined,
        );
      } catch {
        detail = null;
      }

      if (detail && detail.scoreIds.length > 0) {
        openScore(detail.scoreIds[0], true, {
          albumId: detail.albumId,
          ids: detail.scoreIds,
          continuous: true,
          daCapo: Boolean(detail.daCapo),
        });
        return;
      }

      const { loadAlbumIndex } = await import('./albumIndex');
      const index = await loadAlbumIndex();
      const lookupId = albumId || setId;
      const album =
        index.cycles?.get(lookupId) ??
        index.byId?.get(lookupId) ??
        index.cycles?.get(setId) ??
        index.byId?.get(setId);
      if (!album) {
        throw new Error('Curated set not found: ' + setId);
      }
      const ids = album.tracks.flatMap((track) =>
        track.scores.length ? [track.scores[0][0]] : [],
      );
      if (!ids.length) {
        throw new Error('Curated set has no playable tracks: ' + setId);
      }
      openScore(ids[0], true, {
        albumId: album.id,
        ids,
        continuous: true,
        daCapo: Boolean(album.daCapo),
      });
    } catch (error) {
      const nextError: CuratedSetError = {
        setId,
        albumId,
        cause: error,
      };
      setSetError(nextError);
      options?.onError?.(nextError);
    } finally {
      setStartingSet((current) => (current === setId ? '' : current));
    }
  }

  function retrySet() {
    if (!setError) return Promise.resolve();
    return startSet(setError.setId, setError.albumId, { bypassCache: true });
  }

  return {
    startingSet,
    startSet,
    retrySet,
    setError,
    clearSetError,
  };
}
