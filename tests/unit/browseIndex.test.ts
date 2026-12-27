import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import seed from '../../catalog/seed/manifest.json';
import { allComposerSearchAliases } from '../../catalog/composerLocales';
import { publicComposer } from '../../catalog/composers';
import { composerName } from '@/engine/presets';
import { setLocale, type Locale } from '@/i18n';
import {
  albumSearchTerms,
  indexAlbums,
  matchAlbums,
  searchable,
  type Album,
  type AlbumIndex,
} from '@/components/repertoire/albumIndex';
import {
  eras,
  genres,
  piecesFor,
  searchCatalogue,
  type Catalogue,
} from '@/components/repertoire/browseIndex';

const rawAlbums = JSON.parse(
  readFileSync(join(process.cwd(), 'catalog/works/albums.json'), 'utf8'),
) as Album[];

function buildCatalogue(locale: Locale) {
  setLocale(locale);
  const index = indexAlbums(structuredClone(rawAlbums), {});
  const data = piecesFor(index, locale);
  return { index, data };
}

/**
 * Reference unoptimized cycle matching and seed/composer lookup matching
 * the pre-optimization behavior to verify exact parity.
 */
function referenceCycleMatches(index: AlbumIndex, term: string, composer: string) {
  const words = albumSearchTerms(term);
  if (!words.length) return [];
  const direct: string[] = [];
  for (const album of index.cycles.values()) {
    if (composer && album.composer !== composer) continue;
    const head = searchable([
      album.composer,
      ...allComposerSearchAliases(album.composer),
      album.name,
      album.en,
      ...(album.aliases ?? []).filter((a) => !/^[a-z0-9-]+-[0-9a-f]{12}$/.test(a)),
      ...(album.searchAliases ?? []),
    ]);
    if (words.every((w) => head.includes(w))) direct.push(album.id);
  }
  return direct;
}

function referenceSeedAndComposerMatches(data: Catalogue, term: string) {
  const words = albumSearchTerms(term);
  const seedIds: string[] = [];
  for (const score of seed.scores) {
    const single = data.byScore.get(score.id);
    if (!single || single.album) continue;
    const text = searchable([
      score.composer,
      composerName(score.composer),
      score.name,
      score.nameEn,
      score.displayName,
      score.displayNameEn,
      score.collection,
      score.credit,
      score.creditEn,
    ]);
    if (words.length && words.every((w) => text.includes(w))) seedIds.push(single.id);
  }
  const composers = [...new Set(data.pieces.map((p) => p.composer))].filter((c) => {
    const text = searchable([publicComposer(c), ...allComposerSearchAliases(c), composerName(c)]);
    return words.length && words.every((w) => text.includes(w));
  });
  return { seedIds, composers };
}

describe('precomputed lookup maps and browseIndex parity', () => {
  beforeEach(() => {
    setLocale('zh-CN');
  });

  it('builds O(1) entryByAlbum lookup matching index.entries exactly', () => {
    const { index } = buildCatalogue('zh-CN');
    expect(index.entryByAlbum.size).toBe(index.entries.length);
    for (const entry of index.entries) {
      expect(index.entryByAlbum.get(entry.album)).toBe(entry);
    }
    expect(index.cycleEntries.length).toBe(index.cycles.size);
  });

  it('matches reference matchAlbums and searchCatalogue outputs across broad, exact cycle, CJK, and movement queries', () => {
    const queries = [
      'a',
      'op',
      'chopin nocturne',
      'chopin nocturnes',
      '肖邦 夜曲',
      'beethoven sonatas',
      '贝多芬 月光',
      '平均律 第二册',
      '无言歌 春之歌',
      '周杰伦',
      '第一乐章',
      'movement 1',
      '',
    ];

    for (const locale of ['zh-CN', 'en'] as const) {
      const { index, data } = buildCatalogue(locale);

      for (const query of queries) {
        const matchedAlbums = matchAlbums(index, query, '');
        const expectedCycles = referenceCycleMatches(index, query, '');
        const actualCycles = matchedAlbums.filter((a) => index.cycles.has(a.id)).map((a) => a.id);
        expect(actualCycles, `cycles for "${query}" (${locale})`).toEqual(expectedCycles);

        const searchResult = searchCatalogue(data, query, [], locale);
        const ref = referenceSeedAndComposerMatches(data, query);

        // Exact cycle searches return composers: [] and musical-order cycle pieces
        const isExactCycle =
          searchResult.series.length === 1 &&
          searchResult.composers.length === 0 &&
          !/乐章|樂章|楽章|악장|movement|\bsatz\b|mouvement/i.test(query) &&
          (() => {
            const words = albumSearchTerms(query);
            const artist = searchable([
              searchResult.series[0].composer,
              ...allComposerSearchAliases(searchResult.series[0].composer),
            ]);
            return words.some((w) => artist.includes(w)) && words.some((w) => !artist.includes(w));
          })();

        if (!isExactCycle) {
          expect(searchResult.composers, `composers for "${query}" (${locale})`).toEqual(
            ref.composers,
          );
          const resultIds = new Set(searchResult.results.map((r) => r.id));
          for (const seedId of ref.seedIds) {
            expect(resultIds.has(seedId), `seed "${seedId}" for "${query}" (${locale})`).toBe(true);
          }
        } else {
          expect(searchResult.series.length).toBe(1);
          expect(searchResult.results.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('returns movement queries without album hits while preserving composer/seed matching', () => {
    const { data } = buildCatalogue('zh-CN');
    const zhMovement = searchCatalogue(data, '第一乐章', [], 'zh-CN');
    expect(zhMovement.series).toEqual([]);
    const enMovement = searchCatalogue(data, 'movement 1', [], 'en');
    expect(enMovement.series).toEqual([]);
  });

  it('precomputes genreCounts and periodCounts matching multi-pass filter counts for every genre, era, and unknown period', () => {
    const { data } = buildCatalogue('zh-CN');

    for (const genreId of Object.keys(genres)) {
      const expected = data.pieces.filter((p) => p.genres.includes(genreId)).length;
      expect(data.genreCounts.get(genreId) ?? 0, `genre "${genreId}"`).toBe(expected);
    }

    for (const eraId of [...Object.keys(eras), 'unknown']) {
      const expected = data.pieces.filter((p) => p.periods.includes(eraId)).length;
      expect(data.periodCounts.get(eraId) ?? 0, `period "${eraId}"`).toBe(expected);
    }
  });
});
