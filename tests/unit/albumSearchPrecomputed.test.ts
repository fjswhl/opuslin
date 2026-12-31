import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '@/i18n';
import {
  indexAlbums,
  matchAlbums,
  type Album,
  type PrecomputedAlbumSearchIndex,
} from '@/components/repertoire/albumIndex';
import * as albumSearchNormalize from '@/components/repertoire/albumSearchNormalize';
import { piecesFor, searchCatalogue } from '@/components/repertoire/browseIndex';
import type { EditionArt } from '@/components/records/coverDesign';
import { computeBuildAlbumSearchIndex } from '../../scripts/album-search-index.mjs';

const rawAlbums = JSON.parse(
  readFileSync(join(process.cwd(), 'catalog/works/albums.json'), 'utf8'),
) as Album[];
const rawOpenings = JSON.parse(
  readFileSync(join(process.cwd(), 'catalog/works/openings.json'), 'utf8'),
) as Record<string, EditionArt>;

const precomputedIndex = computeBuildAlbumSearchIndex(process.cwd()) as PrecomputedAlbumSearchIndex;

// All queries from tests/unit/albumSearch.test.ts and scripts/benchmark-browse.mjs:L114-L126
// plus cold-search benchmark queries.
const PARITY_QUERIES = [
  // scripts/benchmark-browse.mjs:L114-L126
  'a',
  'op',
  'chopin nocturne',
  'chopin nocturnes',
  '肖邦 夜曲',
  '贝多芬 月光',
  '平均律 第二册',
  '第一乐章',
  'movement 1',
  '无言歌 春之歌',
  '周杰伦',
  // Cold-search benchmark queries
  'c',
  'chopin',
  'moonlight',
  'xyznotfound',
  '',
  // tests/unit/albumSearch.test.ts
  '希曼诺夫斯基 Op. 1',
  '希曼諾夫斯基 Op. 1',
  '席曼诺夫斯基 Op. 1',
  '巴赫 第二帕蒂塔',
  '巴赫 第一帕蒂塔',
  '巴赫 第五法国组曲',
  '贝多芬 第十四钢琴奏鸣曲',
  '肖邦 Op. 9',
  '巴赫 六首帕蒂塔',
  'Paradisi Toccata',
  '帕拉迪西 托卡塔',
  'Paradies',
  '布索尼 BV 289',
  '加卢皮 T. 27',
  '斯韦林克 半音幻想曲',
  '布克斯特胡德 BuxWV 225',
  '巴赫 BWV 998',
  '基特尔 BWV 898',
  'Solfeggietto',
  '格林卡 1828 夜曲',
  '克拉拉·舒曼 音乐晚会',
  '赋格的艺术',
  '卡尔·尼尔森 CNW 85',
  '达坎 杜鹃',
  '雷斯皮基',
  '科森科 Op. 19',
  '布卢门费尔德 Op. 23',
  '法朗克 Op. 50',
  '赖因贝格尔 Op. 14',
  '弗雷斯科巴尔迪',
  '弗罗伯格',
  '塞萨斯 托卡塔',
  '戈多夫斯基 左手',
  '雅凯 1687',
  '戈特沙尔克 Op. 69',
  '库普兰 触键',
  '弗雷斯科巴尔迪 音乐之花',
  '阿尔坎 Op. 31',
  '阿爾坎 Op. 31',
  'K. 475',
  'K. 511',
  'Op. 5',
  'Rückblick',
  '谐谑曲',
  '维也纳狂欢节',
  'Faschingsschwank',
  '为什么',
  'Grillen',
  'Scherzino',
  'K. 396',
  'Finale',
  'K. 394',
];

describe('precomputed build-time album search index', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('covers every catalog album and cycle with exact head and tracks parity', () => {
    const lazyIndex = indexAlbums(structuredClone(rawAlbums), rawOpenings);
    const hydratedIndex = indexAlbums(structuredClone(rawAlbums), rawOpenings, precomputedIndex);

    expect(Object.keys(precomputedIndex.albums)).toHaveLength(rawAlbums.length);
    expect(Object.keys(precomputedIndex.cycles)).toHaveLength(lazyIndex.cycles.size);

    for (let i = 0; i < lazyIndex.entries.length; i++) {
      expect(hydratedIndex.entries[i].head).toBe(lazyIndex.entries[i].head);
      expect(hydratedIndex.entries[i].tracks).toEqual(lazyIndex.entries[i].tracks);
      expect(hydratedIndex.entryByAlbum.get(hydratedIndex.entries[i].album)).toBe(hydratedIndex.entries[i]);
    }
    for (let i = 0; i < lazyIndex.cycleEntries.length; i++) {
      expect(hydratedIndex.cycleEntries[i].head).toBe(lazyIndex.cycleEntries[i].head);
    }
  });

  it('produces zero diffs between precomputed and lazy matchAlbums and searchCatalogue across all queries', () => {
    const lazyIndex = indexAlbums(structuredClone(rawAlbums), rawOpenings);
    const hydratedIndex = indexAlbums(structuredClone(rawAlbums), rawOpenings, precomputedIndex);

    for (const locale of ['zh-CN', 'en'] as const) {
      setLocale(locale);
      const lazyCatalogue = piecesFor(lazyIndex, locale);
      const hydratedCatalogue = piecesFor(hydratedIndex, locale);

      for (const query of PARITY_QUERIES) {
        const lazyMatched = matchAlbums(lazyIndex, query, '').map((a) => a.id);
        const hydratedMatched = matchAlbums(hydratedIndex, query, '').map((a) => a.id);
        expect(hydratedMatched, `matchAlbums mismatch for "${query}" (${locale})`).toEqual(lazyMatched);

        const lazyCat = searchCatalogue(lazyCatalogue, query, [], locale);
        const hydratedCat = searchCatalogue(hydratedCatalogue, query, [], locale);
        expect(hydratedCat.composers, `composers mismatch for "${query}" (${locale})`).toEqual(lazyCat.composers);
        expect(
          hydratedCat.series.map((a) => a.id),
          `series mismatch for "${query}" (${locale})`,
        ).toEqual(lazyCat.series.map((a) => a.id));
        expect(
          hydratedCat.results.map((p) => ({ id: p.id, name: p.name, subtitle: p.subtitle, position: p.position })),
          `results mismatch for "${query}" (${locale})`,
        ).toEqual(
          lazyCat.results.map((p) => ({ id: p.id, name: p.name, subtitle: p.subtitle, position: p.position })),
        );
      }
    }
  });

  it('does not invoke buildAlbumHead, buildAlbumTracks, or buildCycleHead on cold matchAlbums with precomputed data', () => {
    const headSpy = vi.spyOn(albumSearchNormalize, 'buildAlbumHead');
    const tracksSpy = vi.spyOn(albumSearchNormalize, 'buildAlbumTracks');
    const cycleHeadSpy = vi.spyOn(albumSearchNormalize, 'buildCycleHead');

    const hydratedIndex = indexAlbums(structuredClone(rawAlbums), rawOpenings, precomputedIndex);
    for (const query of ['c', 'chopin', 'moonlight', 'xyznotfound']) {
      matchAlbums(hydratedIndex, query, '');
    }

    expect(headSpy).not.toHaveBeenCalled();
    expect(tracksSpy).not.toHaveBeenCalled();
    expect(cycleHeadSpy).not.toHaveBeenCalled();

    // Verify spies detect runtime normalization when precomputed data is omitted
    // (guarantees this test fails if the precomputed hydration optimization is reverted).
    const lazyIndex = indexAlbums(structuredClone(rawAlbums), rawOpenings);
    matchAlbums(lazyIndex, 'xyznotfound', '');
    expect(headSpy).toHaveBeenCalledTimes(rawAlbums.length);
    expect(tracksSpy).toHaveBeenCalledTimes(rawAlbums.length);
    expect(cycleHeadSpy).toHaveBeenCalledTimes(lazyIndex.cycles.size);
  });

  it('keeps cold matchAlbums under 5 ms and indexAlbums hydration under 10 ms', () => {
    // Warm up JIT once
    const warmup = indexAlbums(structuredClone(rawAlbums), rawOpenings, precomputedIndex);
    matchAlbums(warmup, 'chopin', '');

    const indexSamples: number[] = [];
    for (let i = 0; i < 9; i++) {
      const clone = structuredClone(rawAlbums);
      const start = performance.now();
      indexAlbums(clone, rawOpenings, precomputedIndex);
      indexSamples.push(performance.now() - start);
    }
    indexSamples.sort((a, b) => a - b);
    const indexMedian = indexSamples[Math.floor(indexSamples.length / 2)];
    expect(indexMedian).toBeLessThan(10);

    for (const query of ['c', 'chopin', 'moonlight', 'xyznotfound']) {
      const samples: number[] = [];
      for (let i = 0; i < 9; i++) {
        const freshIndex = indexAlbums(structuredClone(rawAlbums), rawOpenings, precomputedIndex);
        const start = performance.now();
        matchAlbums(freshIndex, query, '');
        samples.push(performance.now() - start);
      }
      samples.sort((a, b) => a - b);
      const median = samples[Math.floor(samples.length / 2)];
      expect(median, `cold matchAlbums("${query}") median ${median.toFixed(2)} ms`).toBeLessThan(5);
    }
  });

  it('falls back to lazy getters for synthetic albums or mismatched precomputed entries', () => {
    const headSpy = vi.spyOn(albumSearchNormalize, 'buildAlbumHead');
    const tracksSpy = vi.spyOn(albumSearchNormalize, 'buildAlbumTracks');

    const synthetic: Album[] = [
      {
        id: 'synthetic-album',
        composer: 'Chopin',
        name: '夜曲',
        en: 'Nocturne',
        tracked: true,
        tracks: [{ name: '第一首', en: 'No. 1', scores: [['syn_1', '第一首', 'No. 1']] }],
      },
      {
        id: 'mismatched-tracks-album',
        composer: 'Bach',
        name: '前奏曲',
        en: 'Prelude',
        tracked: true,
        tracks: [
          { name: '第一首', en: 'No. 1', scores: [['syn_2', '第一首', 'No. 1']] },
          { name: '第二首', en: 'No. 2', scores: [['syn_3', '第二首', 'No. 2']] },
        ],
      },
    ];

    const partial: PrecomputedAlbumSearchIndex = {
      albums: {
        // Track count mismatch (1 vs 2) must fall back to lazy getters
        'mismatched-tracks-album': { head: ' stale ', tracks: [' stale '] },
      },
      cycles: {},
    };

    const idx = indexAlbums(synthetic, {}, partial);
    expect(matchAlbums(idx, 'Nocturne', '').map((a) => a.id)).toEqual(['synthetic-album']);
    expect(matchAlbums(idx, 'Prelude', '').map((a) => a.id)).toEqual(['mismatched-tracks-album']);
    expect(matchAlbums(idx, 'No. 2', '').map((a) => a.id)).toEqual(['mismatched-tracks-album']);
    expect(headSpy).toHaveBeenCalledTimes(2);
    expect(tracksSpy).toHaveBeenCalled();
  });

  it('ignores fetch failures on the precomputed search index in loadAlbumIndex', async () => {
    const originalFetch = globalThis.fetch;
    try {
      vi.resetModules();
      vi.doMock('@/components/repertoire/albumSearchData', () => ({
        fetchAlbumSearchIndex: vi.fn().mockRejectedValue(new Error('network error')),
      }));
      globalThis.fetch = vi.fn(async () => new Response(JSON.stringify(rawAlbums.slice(0, 5)), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as typeof fetch;

      const freshAlbumIndex = await import('@/components/repertoire/albumIndex');
      const loaded = await freshAlbumIndex.loadAlbumIndex();
      expect(loaded.entries).toHaveLength(5);
      expect(freshAlbumIndex.matchAlbums(loaded, loaded.entries[0].album.composer, '').length).toBeGreaterThan(0);
    } finally {
      vi.doUnmock('@/components/repertoire/albumSearchData');
      globalThis.fetch = originalFetch;
    }
  });

  it('emits content-hashed album-search-index JSON asset in BUILD.assets and excludes it from entry/core/warm', () => {
    const swPath = join(process.cwd(), 'dist/sw.js');
    const assetsDir = join(process.cwd(), 'dist/assets');
    if (!existsSync(swPath) || !existsSync(assetsDir)) return;

    const searchAsset = readdirSync(assetsDir).find((name) => /^album-search-index-[^.]+\.json$/.test(name));
    expect(searchAsset).toBeDefined();

    const parsedAsset = JSON.parse(readFileSync(join(assetsDir, searchAsset!), 'utf8')) as PrecomputedAlbumSearchIndex;
    expect(Object.keys(parsedAsset.albums)).toHaveLength(rawAlbums.length);
    expect(Object.keys(parsedAsset.cycles)).toHaveLength(Object.keys(precomputedIndex.cycles).length);

    const entryFile = readdirSync(assetsDir).find(
      (name) => /^index-[^.]+\.js$/.test(name) && statSync(join(assetsDir, name)).size > 100_000,
    );
    expect(entryFile).toBeDefined();
    const entryCode = readFileSync(join(assetsDir, entryFile!), 'utf8');
    expect(entryCode).not.toContain(searchAsset!);

    const swCode = readFileSync(swPath, 'utf8');
    const match = swCode.match(/^const BUILD = (\{.*\});/m);
    expect(match).not.toBeNull();
    const build = JSON.parse(match![1]) as { core: string[]; warm: string[]; assets: string[] };

    expect(build.core.some((p) => p.includes('album-search-index-'))).toBe(false);
    expect(build.warm.some((p) => p.includes('album-search-index-'))).toBe(false);
    expect(build.assets).toContain(`/assets/${searchAsset}`);
  });
});
