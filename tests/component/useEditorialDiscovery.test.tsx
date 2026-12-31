import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import showcase from '../../catalog/works/discover-showcase.json';
import setsSeed from '../../catalog/works/sets.json';
import guidesSeed from '../../catalog/works/guides.json';
import { setLocale } from '@/i18n';
import {
  clearEditorialClientCache,
  curatedSetsHeading,
  fetchCuratedGuides,
  fetchCuratedSetDetail,
  fetchCuratedSets,
  guideHref,
  localizeGuideText,
  localizeSetText,
  setHref,
  type CuratedGuideItem,
  type CuratedSetDetail,
  type CuratedSetSummary,
} from '@/components/repertoire/editorialCatalog';
import {
  useCuratedGuides,
  useCuratedSetStarter,
  useCuratedSets,
  useFeaturedGuides,
  useFeaturedSets,
} from '@/components/repertoire/useEditorialDiscovery';

const mockLoadAlbumIndex = vi.fn();
const mockUseAlbumIndex = vi.fn();

vi.mock('@/components/repertoire/albumIndex', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/repertoire/albumIndex')>();
  return {
    ...actual,
    loadAlbumIndex: () => mockLoadAlbumIndex(),
    useAlbumIndex: () => mockUseAlbumIndex(),
  };
});

import DiscoverShowcase from '@/components/records/DiscoverShowcase';
import Browse from '@/components/repertoire/Browse';

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const SAMPLE_SET: CuratedSetSummary = {
  id: 'bach-goldberg',
  kind: 'album',
  albumId: 'bach-goldberg',
  composer: 'Bach',
  genre: 'variation',
  featured: true,
  sortOrder: 40,
  title: '哥德堡变奏曲 · BWV 988',
  enTitle: 'Goldberg Variations · BWV 988',
  caption: '咏叹调与 30 段变奏',
  i18n: {
    en: { title: 'Goldberg Variations · BWV 988', caption: 'Aria & 30 Variations' },
    'zh-TW': { title: '郭德堡變奏曲 · BWV 988', caption: '詠嘆調與 30 段變奏' },
    ja: { title: 'ゴルトベルク変奏曲 · BWV 988', caption: 'アリアと30の変奏' },
  },
  covers: [
    {
      albumId: 'bach-goldberg',
      title: 'Bach',
      subtitle: 'Goldberg Variations · BWV 988',
    },
  ],
  volumeCount: 1,
  trackCount: 31,
  daCapo: true,
};

const SAMPLE_GUIDE: CuratedGuideItem = {
  id: 'mozart-k545-key-return',
  scoreId: 'mozart_sonata_k545_1',
  composer: 'Mozart',
  albumId: 'mozart-730674284269',
  position: 1,
  featured: true,
  sortOrder: 30,
  pieceZh: 'C 大调奏鸣曲 · K. 545 第一乐章',
  pieceEn: 'Sonata in C Major · K. 545, I',
  title: '听主旋律如何换调重来',
  note: '记住开头的三个音，听它们怎样在 F 大调里重现。',
  i18n: {
    en: {
      title: 'How a theme returns in a new key',
      note: 'Remember the first three notes and listen for them returning in F major.',
      piece: 'Sonata in C Major · K. 545, I',
    },
    'zh-TW': {
      title: '聽主旋律如何換調重來',
      note: '記住開頭的三個音，聽它們怎樣在 F 大調裡重現。',
      piece: 'C 大調奏鳴曲 · K. 545 第一樂章',
    },
    ja: {
      title: '主題が調を変えて戻ってくる瞬間',
      note: '冒頭の3つの音を覚えて、F長調で再び現れる響きを聴いてみましょう。',
      piece: 'ソナタ ハ長調 K. 545 第1楽章',
    },
  },
  cover: {
    albumId: 'mozart-730674284269',
    title: 'Mozart',
    subtitle: 'Piano Sonata No.16 in C major, K.545',
  },
};

describe('editorialCatalog localization and fetchers', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearEditorialClientCache();
    mockLoadAlbumIndex.mockReset();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('localizes set and guide copy across zh-CN, en, zh-TW, and ja with server i18n and clean fallbacks', () => {
    // Server-delivered i18n
    expect(localizeSetText(SAMPLE_SET, 'title', 'zh-CN')).toBe('哥德堡变奏曲 · BWV 988');
    expect(localizeSetText(SAMPLE_SET, 'caption', 'zh-CN')).toBe('咏叹调与 30 段变奏');
    expect(localizeSetText(SAMPLE_SET, 'title', 'en')).toBe('Goldberg Variations · BWV 988');
    expect(localizeSetText(SAMPLE_SET, 'caption', 'en')).toBe('Aria & 30 Variations');
    expect(localizeSetText(SAMPLE_SET, 'title', 'zh-TW')).toBe('郭德堡變奏曲 · BWV 988');
    expect(localizeSetText(SAMPLE_SET, 'caption', 'zh-TW')).toBe('詠嘆調與 30 段變奏');
    expect(localizeSetText(SAMPLE_SET, 'title', 'ja')).toBe('ゴルトベルク変奏曲 · BWV 988');
    expect(localizeSetText(SAMPLE_SET, 'caption', 'ja')).toBe('アリアと30の変奏');

    expect(localizeGuideText(SAMPLE_GUIDE, 'title', 'zh-CN')).toBe('听主旋律如何换调重来');
    expect(localizeGuideText(SAMPLE_GUIDE, 'piece', 'zh-CN')).toBe('C 大调奏鸣曲 · K. 545 第一乐章');
    expect(localizeGuideText(SAMPLE_GUIDE, 'title', 'en')).toBe('How a theme returns in a new key');
    expect(localizeGuideText(SAMPLE_GUIDE, 'note', 'en')).toContain('returning in F major');
    expect(localizeGuideText(SAMPLE_GUIDE, 'piece', 'en')).toBe('Sonata in C Major · K. 545, I');
    expect(localizeGuideText(SAMPLE_GUIDE, 'title', 'zh-TW')).toBe('聽主旋律如何換調重來');
    expect(localizeGuideText(SAMPLE_GUIDE, 'piece', 'zh-TW')).toBe('C 大調奏鳴曲 · K. 545 第一樂章');
    expect(localizeGuideText(SAMPLE_GUIDE, 'title', 'ja')).toBe('主題が調を変えて戻ってくる瞬間');
    expect(localizeGuideText(SAMPLE_GUIDE, 'piece', 'ja')).toBe('ソナタ ハ長調 K. 545 第1楽章');

    // Fallbacks when server i18n is absent or partial
    const noI18nSet: CuratedSetSummary = {
      ...SAMPLE_SET,
      title: '32 首钢琴奏鸣曲',
      enTitle: '32 Piano Sonatas',
      caption: '32 部 · 102 个乐章',
      i18n: { en: { caption: '32 Sonatas · 102 Movements' } },
    };
    expect(localizeSetText(noI18nSet, 'title', 'zh-TW')).toBe('32 首鋼琴奏鳴曲');
    expect(localizeSetText(noI18nSet, 'caption', 'zh-TW')).toBe('32 部 · 102 個樂章');
    expect(localizeSetText(noI18nSet, 'title', 'ja')).toBe('32 Piano Sonatas');
    expect(localizeSetText(noI18nSet, 'caption', 'ja')).toBe('32 Sonatas · 102 Movements');

    const noI18nGuide: CuratedGuideItem = {
      ...SAMPLE_GUIDE,
      i18n: undefined,
    };
    expect(localizeGuideText(noI18nGuide, 'piece', 'zh-TW')).toBe('C 大調奏鳴曲 · K. 545 第一樂章');
    expect(localizeGuideText(noI18nGuide, 'piece', 'ja')).toBe('Sonata in C Major · K. 545, I');

    // Curated section heading & href helpers
    expect(curatedSetsHeading('zh-CN')).toBe('精选套曲');
    expect(curatedSetsHeading('en')).toBe('Curated Complete Sets');
    expect(curatedSetsHeading('zh-TW')).toBe('精選套曲');
    expect(curatedSetsHeading('ja')).toBe('厳選全曲集');
    expect(setHref(SAMPLE_SET)).toBe('/albums/bach-goldberg');
    expect(guideHref(SAMPLE_GUIDE)).toBe('/albums/mozart-730674284269?track=1');
  });

  it('deduplicates inflight requests, caches responses, honors AbortSignal, and rejects wrong-shape JSON', async () => {
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/catalog/sets/missing')) {
        return Promise.resolve(new Response(null, { status: 404 }));
      }
      if (url.startsWith('/api/catalog/sets')) {
        return Promise.resolve(
          jsonResponse({ items: [SAMPLE_SET], total: 24, filteredTotal: 1, source: 'd1' }),
        );
      }
      if (url.startsWith('/api/catalog/guides')) {
        return Promise.resolve(
          jsonResponse({ items: [SAMPLE_GUIDE], total: 20, filteredTotal: 1, source: 'd1' }),
        );
      }
      return Promise.reject(new Error('unexpected url: ' + url));
    });
    globalThis.fetch = fetchMock as typeof fetch;

    // Inflight deduplication + cache hit
    const [a, b] = await Promise.all([
      fetchCuratedSets({ featured: true }),
      fetchCuratedSets({ featured: true }),
    ]);
    expect(a.items).toHaveLength(1);
    expect(b.items).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/api/catalog/sets?featured=1');

    // Cached second call makes no extra fetch
    await fetchCuratedSets({ featured: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // 404 on detail returns null
    expect(await fetchCuratedSetDetail('missing')).toBeNull();

    // Pre-aborted signal throws without touching network
    const aborted = new AbortController();
    aborted.abort();
    await expect(fetchCuratedGuides({ featured: true }, aborted.signal)).rejects.toThrow();

    // Reject playlist-shaped JSON payloads cleanly
    clearEditorialClientCache();
    globalThis.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve(
        jsonResponse({
          items: [{ id: 'classical-essentials', title: 'Test', covers: [] }],
          total: 64,
          filteredTotal: 1,
          categories: [{ id: 'essentials', count: 16 }],
          uniqueTracks: 979,
          source: 'd1',
        }),
      ),
    ) as typeof fetch;
    await expect(fetchCuratedSets({ featured: true })).rejects.toThrow('Invalid sets payload');
    await expect(fetchCuratedGuides({ featured: true })).rejects.toThrow('Invalid guides payload');
  });

  it('does not cache 404 details, supports bypassCache with reload, true LRU, and pianora:sw-updated invalidation', async () => {
    const detail: CuratedSetDetail = {
      ...SAMPLE_SET,
      scoreIds: ['bach_goldberg_aria'],
    };

    // 1. 404 on detail is NOT cached -> retry fetches fresh response
    let detailCalls = 0;
    const detailFetch = vi.fn().mockImplementation(() => {
      detailCalls += 1;
      if (detailCalls === 1) return Promise.resolve(new Response(null, { status: 404 }));
      return Promise.resolve(jsonResponse(detail));
    });
    globalThis.fetch = detailFetch as typeof fetch;

    expect(await fetchCuratedSetDetail('bach-goldberg')).toBeNull();
    const recovered = await fetchCuratedSetDetail('bach-goldberg');
    expect(recovered?.id).toBe('bach-goldberg');
    expect(detailFetch).toHaveBeenCalledTimes(2);
    expect(detailFetch).toHaveBeenNthCalledWith(1, '/api/catalog/sets/bach-goldberg');

    // 2. bypassCache skips in-memory cache and uses { cache: 'reload' }
    await fetchCuratedSetDetail('bach-goldberg', undefined, { bypassCache: true });
    expect(detailFetch).toHaveBeenCalledTimes(3);
    expect(detailFetch).toHaveBeenLastCalledWith('/api/catalog/sets/bach-goldberg', {
      cache: 'reload',
    });

    // 3. pianora:sw-updated invalidates sets, details, and guides caches
    const multiFetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/catalog/guides')) {
        return Promise.resolve(jsonResponse({ items: [SAMPLE_GUIDE], total: 20, filteredTotal: 1 }));
      }
      return Promise.resolve(jsonResponse({ items: [SAMPLE_SET], total: 24, filteredTotal: 1 }));
    });
    globalThis.fetch = multiFetch as typeof fetch;

    await fetchCuratedSets({ featured: true });
    await fetchCuratedGuides({ featured: true });
    expect(multiFetch).toHaveBeenCalledTimes(2);

    // bypassCache on list endpoints
    await fetchCuratedSets({ featured: true }, undefined, { bypassCache: true });
    expect(multiFetch).toHaveBeenLastCalledWith('/api/catalog/sets?featured=1', {
      cache: 'reload',
    });
    await fetchCuratedGuides({ featured: true }, undefined, { bypassCache: true });
    expect(multiFetch).toHaveBeenLastCalledWith('/api/catalog/guides?featured=1', {
      cache: 'reload',
    });

    // SW update event clears cached lists
    window.dispatchEvent(new CustomEvent('pianora:sw-updated'));
    await fetchCuratedSets({ featured: true });
    await fetchCuratedGuides({ featured: true });
    expect(multiFetch).toHaveBeenCalledTimes(6);

    // 4. True LRU keeps recently-accessed set list query across 32-entry overflow
    clearEditorialClientCache();
    const lruFetch = vi.fn().mockImplementation(() =>
      Promise.resolve(jsonResponse({ items: [SAMPLE_SET], total: 24, filteredTotal: 1 })),
    );
    globalThis.fetch = lruFetch as typeof fetch;

    for (let i = 0; i < 32; i++) {
      await fetchCuratedSets({ q: `set${i}` });
    }
    expect(lruFetch).toHaveBeenCalledTimes(32);

    // Hit set0 -> promotes set0 to MRU
    await fetchCuratedSets({ q: 'set0' });
    expect(lruFetch).toHaveBeenCalledTimes(32);

    // Insert set32 -> evicts set1 (LRU), preserving set0
    await fetchCuratedSets({ q: 'set32' });
    expect(lruFetch).toHaveBeenCalledTimes(33);

    await fetchCuratedSets({ q: 'set0' });
    expect(lruFetch).toHaveBeenCalledTimes(33);

    await fetchCuratedSets({ q: 'set1' });
    expect(lruFetch).toHaveBeenCalledTimes(34);
  });
});

describe('useEditorialDiscovery hooks', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearEditorialClientCache();
    mockLoadAlbumIndex.mockReset();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('useFeaturedSets initializes from discover-showcase.json and hydrates from /api/catalog/sets?featured=1', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      jsonResponse({
        items: [SAMPLE_SET],
        total: 24,
        filteredTotal: 1,
        source: 'd1',
      }),
    ) as typeof fetch;

    const { result } = renderHook(() => useFeaturedSets());
    expect(result.current.sets.length).toBe(showcase.cycles.length);
    expect(result.current.totalSets).toBe(
      (showcase.stats as { sets?: number }).sets ?? showcase.cycles.length,
    );

    await waitFor(() => {
      expect(result.current.sets).toHaveLength(1);
    });
    expect(result.current.sets[0].id).toBe('bach-goldberg');
    expect(result.current.totalSets).toBe(24);
  });

  it('useFeaturedSets and useFeaturedGuides pass active locale as lang and refetch on locale switch', async () => {
    setLocale('zh-CN');
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      const lang = new URL(url, 'https://opuslin.uk').searchParams.get('lang');
      if (url.startsWith('/api/catalog/guides')) {
        return Promise.resolve(
          jsonResponse({
            items: [{ ...SAMPLE_GUIDE, id: `guide-${lang}` }],
            total: 20,
            filteredTotal: 1,
            source: 'd1',
          }),
        );
      }
      return Promise.resolve(
        jsonResponse({
          items: [{ ...SAMPLE_SET, id: `set-${lang}` }],
          total: 24,
          filteredTotal: 1,
          source: 'd1',
        }),
      );
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const { result: setsRes } = renderHook(() => useFeaturedSets());
    const { result: guidesRes } = renderHook(() => useFeaturedGuides());

    await waitFor(() => {
      expect(setsRes.current.sets[0].id).toBe('set-zh-CN');
      expect(guidesRes.current.guides[0].id).toBe('guide-zh-CN');
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/catalog/sets?featured=1&lang=zh-CN');
    expect(fetchMock).toHaveBeenCalledWith('/api/catalog/guides?featured=1&lang=zh-CN');

    act(() => {
      setLocale('ja');
    });
    await waitFor(() => {
      expect(setsRes.current.sets[0].id).toBe('set-ja');
      expect(guidesRes.current.guides[0].id).toBe('guide-ja');
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/catalog/sets?featured=1&lang=ja');
    expect(fetchMock).toHaveBeenCalledWith('/api/catalog/guides?featured=1&lang=ja');
    setLocale('zh-CN');
  });

  it('useFeaturedSets silently keeps showcase snapshot when API fails', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline')) as typeof fetch;

    const { result } = renderHook(() => useFeaturedSets());
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });
    expect(result.current.sets.length).toBe(showcase.cycles.length);
  });

  it('useFeaturedGuides initializes from discover-showcase.json and hydrates from /api/catalog/guides?featured=1', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      jsonResponse({
        items: [SAMPLE_GUIDE],
        total: 20,
        filteredTotal: 1,
        source: 'd1',
      }),
    ) as typeof fetch;

    const { result } = renderHook(() => useFeaturedGuides());
    expect(result.current.guides.length).toBe(showcase.guides.length);
    expect(result.current.totalGuides).toBe(
      (showcase.stats as { guides?: number }).guides ?? showcase.guides.length,
    );

    await waitFor(() => {
      expect(result.current.guides).toHaveLength(1);
    });
    expect(result.current.guides[0].id).toBe('mozart-k545-key-return');
    expect(result.current.totalGuides).toBe(20);
  });

  it('useFeaturedGuides silently keeps showcase snapshot when API fails', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('offline')) as typeof fetch;

    const { result } = renderHook(() => useFeaturedGuides());
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    });
    expect(result.current.guides.length).toBe(showcase.guides.length);
  });

  it('useFeaturedSets and useFeaturedGuides preserve non-empty showcase snapshots when API returns empty items', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      jsonResponse({
        items: [],
        total: 0,
        filteredTotal: 0,
        source: 'd1',
      }),
    ) as typeof fetch;

    const { result: setsRes } = renderHook(() => useFeaturedSets());
    const { result: guidesRes } = renderHook(() => useFeaturedGuides());

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    });
    expect(setsRes.current.sets.length).toBe(showcase.cycles.length);
    expect(setsRes.current.totalSets).toBe(
      (showcase.stats as { sets?: number }).sets ?? showcase.cycles.length,
    );
    expect(guidesRes.current.guides.length).toBe(showcase.guides.length);
    expect(guidesRes.current.totalGuides).toBe(
      (showcase.stats as { guides?: number }).guides ?? showcase.guides.length,
    );
  });

  it('useCuratedSets and useCuratedGuides expose loading, error, and retry recovery states', async () => {
    let setCalls = 0;
    let guideCalls = 0;
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.startsWith('/api/catalog/sets')) {
        setCalls += 1;
        if (setCalls === 1) return Promise.reject(new Error('sets offline'));
        return Promise.resolve(
          jsonResponse({ items: [SAMPLE_SET], total: 24, filteredTotal: 1, source: 'd1' }),
        );
      }
      if (url.startsWith('/api/catalog/guides')) {
        guideCalls += 1;
        if (guideCalls === 1) return Promise.reject(new Error('guides offline'));
        return Promise.resolve(
          jsonResponse({ items: [SAMPLE_GUIDE], total: 20, filteredTotal: 1, source: 'd1' }),
        );
      }
      return Promise.reject(new Error('unexpected url: ' + url));
    }) as typeof fetch;

    const { result: setsResult } = renderHook(() =>
      useCuratedSets({ composer: 'Bach', genre: 'variation' }),
    );
    await waitFor(() => {
      expect(setsResult.current.loading).toBe(false);
    });
    expect(setsResult.current.error).toBe(true);
    expect(setsResult.current.items).toHaveLength(0);

    act(() => {
      setsResult.current.retry();
    });
    await waitFor(() => {
      expect(setsResult.current.items).toHaveLength(1);
    });
    expect(setsResult.current.error).toBe(false);
    expect(setsResult.current.total).toBe(24);

    const { result: guidesResult } = renderHook(() => useCuratedGuides());
    await waitFor(() => {
      expect(guidesResult.current.loading).toBe(false);
    });
    expect(guidesResult.current.error).toBe(true);

    act(() => {
      guidesResult.current.retry();
    });
    await waitFor(() => {
      expect(guidesResult.current.items).toHaveLength(1);
    });
    expect(guidesResult.current.error).toBe(false);
    expect(guidesResult.current.total).toBe(20);
  });

  it('useCuratedSetStarter plays via /api/catalog/sets/:id without loading albums.json and preserves daCapo', async () => {
    const detail: CuratedSetDetail = {
      ...SAMPLE_SET,
      scoreIds: ['bach_goldberg_aria', 'bach_goldberg_v01', 'bach_goldberg_v02'],
    };
    globalThis.fetch = vi.fn().mockResolvedValue(jsonResponse(detail)) as typeof fetch;
    const openScore = vi.fn();

    const { result } = renderHook(() => useCuratedSetStarter(openScore));
    await act(async () => {
      await result.current.startSet('bach-goldberg', 'bach-goldberg');
    });

    expect(globalThis.fetch).toHaveBeenCalledWith('/api/catalog/sets/bach-goldberg');
    expect(mockLoadAlbumIndex).not.toHaveBeenCalled();
    expect(openScore).toHaveBeenCalledWith('bach_goldberg_aria', true, {
      albumId: 'bach-goldberg',
      ids: ['bach_goldberg_aria', 'bach_goldberg_v01', 'bach_goldberg_v02'],
      continuous: true,
      daCapo: true,
    });
    expect(result.current.startingSet).toBe('');
    expect(result.current.setError).toBeNull();
  });

  it('useCuratedSetStarter falls back to loadAlbumIndex when API fails and exposes retry/clear on double failure', async () => {
    const openScore = vi.fn();
    const onError = vi.fn();
    const fallbackAlbum = {
      id: 'chopin-nocturnes',
      daCapo: false,
      tracks: [
        { scores: [['chopin_op9_1', 'Nocturne Op. 9 No. 1']] },
        { scores: [['chopin_op9_2', 'Nocturne Op. 9 No. 2']] },
      ],
    };

    // First attempt: API fails AND loadAlbumIndex fails -> sets setError
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('api offline')) as typeof fetch;
    mockLoadAlbumIndex
      .mockRejectedValueOnce(new Error('index offline'))
      .mockResolvedValueOnce({
        cycles: new Map([['chopin-nocturnes', fallbackAlbum]]),
        byId: new Map(),
      });

    const { result } = renderHook(() => useCuratedSetStarter(openScore, { onError }));
    await act(async () => {
      await result.current.startSet('chopin-nocturnes');
    });

    expect(openScore).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(result.current.setError).toEqual(
      expect.objectContaining({ setId: 'chopin-nocturnes', cause: expect.any(Error) }),
    );
    expect(result.current.startingSet).toBe('');

    // Retry: API still fails, fallback loadAlbumIndex succeeds -> starts continuous playback
    await act(async () => {
      await result.current.retrySet();
    });

    expect(result.current.setError).toBeNull();
    expect(openScore).toHaveBeenCalledWith('chopin_op9_1', true, {
      albumId: 'chopin-nocturnes',
      ids: ['chopin_op9_1', 'chopin_op9_2'],
      continuous: true,
      daCapo: false,
    });

    // Trigger error again and verify clearSetError
    mockLoadAlbumIndex.mockRejectedValueOnce(new Error('still offline'));
    await act(async () => {
      await result.current.startSet('chopin-nocturnes');
    });
    expect(result.current.setError).not.toBeNull();
    act(() => {
      result.current.clearSetError();
    });
    expect(result.current.setError).toBeNull();
  });
});

describe('Editorial discovery UI integration (DiscoverShowcase & Browse)', () => {
  const originalFetch = globalThis.fetch;
  const allSets = setsSeed as unknown as CuratedSetDetail[];
  const featuredSets = allSets.filter((s) => s.featured);
  const allGuides = guidesSeed as unknown as CuratedGuideItem[];
  const featuredGuides = allGuides.filter((g) => g.featured);

  function fakeAlbumIndex() {
    const albumA = {
      id: 'bach-goldberg',
      composer: 'Bach',
      name: '哥德堡变奏曲 · BWV 988',
      en: 'Goldberg Variations · BWV 988',
      tracked: true,
      tracks: [
        {
          name: '咏叹调',
          en: 'Aria',
          scores: [['bach_goldberg_aria', '咏叹调', 'Aria']],
        },
        {
          name: '变奏一',
          en: 'Variation 1',
          scores: [['bach_goldberg_v01', '变奏一', 'Variation 1']],
        },
      ],
    };
    return {
      entries: [{ album: albumA, head: ' bach goldberg ', tracks: [' aria ', ' variation 1 '] }],
      entryByAlbum: new Map(),
      cycles: new Map(),
      cycleEntries: [],
      composers: new Map([['Bach', 1]]),
      byId: new Map([['bach-goldberg', albumA]]),
      byScore: new Map([
        ['bach_goldberg_aria', albumA],
        ['bach_goldberg_v01', albumA],
      ]),
    };
  }

  beforeEach(() => {
    setLocale('zh-CN');
    clearEditorialClientCache();
    mockLoadAlbumIndex.mockReset();
    mockUseAlbumIndex.mockReset();
    mockUseAlbumIndex.mockReturnValue({ index: fakeAlbumIndex(), failed: false, retry: vi.fn() });
    (globalThis as Record<string, unknown>).__CATALOGUE_TOTALS__ = [3900, 940, 230];
  });

  afterEach(() => {
    setLocale('zh-CN');
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('DiscoverShowcase renders 8 featured sets & 8 guides and plays via /api/catalog/sets/:id without albums.json', async () => {
    const user = userEvent.setup();
    const openScore = vi.fn();

    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/catalog/sets?featured=1&lang=zh-CN') {
        return Promise.resolve(
          jsonResponse({ items: featuredSets, total: allSets.length, filteredTotal: featuredSets.length, source: 'd1' }),
        );
      }
      if (url === '/api/catalog/guides?featured=1&lang=zh-CN') {
        return Promise.resolve(
          jsonResponse({ items: featuredGuides, total: allGuides.length, filteredTotal: featuredGuides.length, source: 'd1' }),
        );
      }
      if (url === '/api/catalog/sets/chopin-nocturnes') {
        return Promise.resolve(jsonResponse(allSets.find((s) => s.id === 'chopin-nocturnes')));
      }
      return Promise.reject(new Error('offline'));
    }) as typeof fetch;

    const { container } = render(
      <DiscoverShowcase openScore={openScore} importScore={vi.fn()} pipelineBusy={false} />,
    );

    expect(container.querySelectorAll('.discover-cycles .cycle-card')).toHaveLength(8);
    expect(container.querySelectorAll('.discover-guides .guide-card')).toHaveLength(8);

    const firstPlayBtn = screen.getAllByRole('button', { name: /^播放整套《/ })[0];
    await user.click(firstPlayBtn);

    await waitFor(() => {
      expect(openScore).toHaveBeenCalledWith(
        expect.any(String),
        true,
        expect.objectContaining({ albumId: 'chopin-nocturnes', continuous: true }),
      );
    });
    expect(mockLoadAlbumIndex).not.toHaveBeenCalled();
  });

  it('Browse renders 8 vs 8 featured columns on /browse, 24 curated sets on /browse/sets, and 20 guides on /browse/themes with retry recovery', async () => {
    const user = userEvent.setup();
    let failThemesOnce = true;

    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/catalog/sets?featured=1&lang=zh-CN') {
        return Promise.resolve(
          jsonResponse({ items: featuredSets, total: allSets.length, filteredTotal: featuredSets.length, source: 'd1' }),
        );
      }
      if (url === '/api/catalog/guides?featured=1&lang=zh-CN') {
        return Promise.resolve(
          jsonResponse({ items: featuredGuides, total: allGuides.length, filteredTotal: featuredGuides.length, source: 'd1' }),
        );
      }
      if (url === '/api/catalog/sets?lang=zh-CN') {
        return Promise.resolve(
          jsonResponse({ items: allSets, total: allSets.length, filteredTotal: allSets.length, source: 'd1' }),
        );
      }
      if (url === '/api/catalog/guides?lang=zh-CN') {
        if (failThemesOnce) {
          failThemesOnce = false;
          return Promise.reject(new Error('themes offline'));
        }
        return Promise.resolve(
          jsonResponse({ items: allGuides, total: allGuides.length, filteredTotal: allGuides.length, source: 'd1' }),
        );
      }
      return Promise.reject(new Error('offline'));
    }) as typeof fetch;

    // 1. /browse overview -> 8 sets & 8 guides
    const { container: homeContainer, unmount: unmountHome } = render(
      <Browse pathname="/browse" search="" openScore={vi.fn()} />,
    );
    expect(homeContainer.querySelectorAll('.browse-columns [data-curated-set]')).toHaveLength(8);
    expect(homeContainer.querySelectorAll('.browse-columns [data-curated-guide]')).toHaveLength(8);
    unmountHome();

    // 2. /browse/sets -> 24 curated sets and unique DOM IDs (no collision with album grid)
    const { container: setsContainer, unmount: unmountSets } = render(
      <Browse pathname="/browse/sets" search="" openScore={vi.fn()} />,
    );
    await waitFor(() => {
      expect(setsContainer.querySelectorAll('.curated-sets-section [data-curated-set]')).toHaveLength(24);
    });
    const ids = Array.from(setsContainer.querySelectorAll('[id]')).map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    unmountSets();

    // 3. /browse/themes -> shows error alert + offline 8 fallback guides, then recovers to all 20 guides on Retry
    const { container: themesContainer } = render(
      <Browse pathname="/browse/themes" search="" openScore={vi.fn()} />,
    );
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('作品目录加载失败。');
    expect(themesContainer.querySelectorAll('[data-curated-guide]')).toHaveLength(8);

    await user.click(screen.getByRole('button', { name: '重试' }));
    await waitFor(() => {
      expect(themesContainer.querySelectorAll('[data-curated-guide]')).toHaveLength(20);
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
