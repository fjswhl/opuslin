import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { beforeEach, describe, expect, it } from 'vitest';
import { CURATED_GUIDES, CURATED_SETS } from '../../catalog/curatedEditorial';
import type {
  CuratedGuideListResponse,
  CuratedSetDetail,
  CuratedSetListResponse,
} from '../../catalog/editorialTypes';
import type { PlaylistListResponse } from '../../catalog/playlistTypes';
import { catalogApi } from '../../worker/catalog';
import {
  buildGuideListQuery,
  buildSetListQuery,
  listGuidesFromD1,
  listSetsFromD1,
  querySeedGuidesList,
  querySeedSetsList,
} from '../../worker/editorial';
import {
  buildPlaylistListQuery,
  listPlaylistsFromD1,
  querySeedPlaylistsList,
} from '../../worker/playlists';
import { createCatalogD1, createExecutionContext, createMemoryR2 } from '../helpers/cloudflare';
import { clearWorkerCache } from '../setup/worker';

function instrumentEditorialD1(db: D1Database) {
  let rowsRead = 0;
  let batchCalls = 0;
  let standaloneQueries = 0;
  const queries: string[] = [];
  const unwrapped = new WeakMap<D1PreparedStatement, D1PreparedStatement>();

  const wrapStmt = (stmt: D1PreparedStatement): D1PreparedStatement => {
    const wrappedStmt: D1PreparedStatement = {
      bind(...values: unknown[]) {
        return wrapStmt(stmt.bind(...values));
      },
      async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
        standaloneQueries += 1;
        const result = colName !== undefined ? await stmt.first<T>(colName) : await stmt.first<T>();
        if (result !== null) rowsRead += 1;
        return result;
      },
      async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        standaloneQueries += 1;
        const res = await stmt.run<T>();
        rowsRead += res.meta?.rows_read ?? 0;
        return res;
      },
      async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        standaloneQueries += 1;
        const res = await stmt.all<T>();
        rowsRead += res.meta?.rows_read ?? 0;
        return res;
      },
      async raw<T = unknown[]>(options?: { columnNames?: boolean }): Promise<T[]> {
        standaloneQueries += 1;
        const rows = options?.columnNames
          ? ((await stmt.raw<T>({ columnNames: true })) as unknown as T[])
          : await stmt.raw<T>({ columnNames: false });
        rowsRead += rows.length;
        return rows;
      },
    } as D1PreparedStatement;
    unwrapped.set(wrappedStmt, stmt);
    return wrappedStmt;
  };

  const wrapped: D1Database = {
    prepare(query: string) {
      queries.push(query);
      return wrapStmt(db.prepare(query));
    },
    async batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
      batchCalls += 1;
      const results = await db.batch<T>(statements.map((stmt) => unwrapped.get(stmt) ?? stmt));
      for (const res of results) {
        rowsRead += res.meta?.rows_read ?? 0;
      }
      return results;
    },
    exec: db.exec.bind(db),
    dump: db.dump.bind(db),
    withSession: db.withSession.bind(db),
  };

  return {
    db: wrapped,
    reset() {
      rowsRead = 0;
      batchCalls = 0;
      standaloneQueries = 0;
      queries.length = 0;
    },
    get rowsRead() {
      return rowsRead;
    },
    get batchCalls() {
      return batchCalls;
    },
    get standaloneQueries() {
      return standaloneQueries;
    },
    get queries() {
      return [...queries];
    },
  };
}

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

const REQUIRED_LOCALES = ['en', 'zh-TW', 'ja', 'ko', 'de', 'fr'] as const;

describe('worker/editorial — Complete Sets & Listening Guides (SQLite D1 + seed fallback)', () => {
  let catalogDb: ReturnType<typeof createCatalogD1>;
  let bigFiles: ReturnType<typeof createMemoryR2>;

  beforeEach(() => {
    catalogDb = createCatalogD1();
    bigFiles = createMemoryR2();
  });

  it('serves all 24 curated sets from D1 with lean summaries, filtering, search, detail scoreIds, and validation', async () => {
    const env = { CATALOG: catalogDb, BIG_FILES: bigFiles };
    const ctx = createExecutionContext();

    // 1. Full list returns 24 published sets in curated order with chopin-nocturnes first and no scoreIds bloat
    const listResp = await catalogApi(new Request('https://opuslin.uk/api/catalog/sets'), env, ctx);
    expect(listResp.status).toBe(200);
    expect(listResp.headers.get('cache-control')).toContain('max-age=0');
    expect(listResp.headers.get('cache-control')).toContain('s-maxage=60');
    const listBody = (await listResp.json()) as CuratedSetListResponse;
    expect(listBody.source).toBe('d1');
    expect(listBody.total).toBe(24);
    expect(listBody.filteredTotal).toBe(24);
    expect(listBody.items).toHaveLength(CURATED_SETS.length);
    expect(listBody.items[0].id).toBe('chopin-nocturnes');
    for (const item of listBody.items) {
      expect('scoreIds' in item).toBe(false);
      expect(item.covers.length).toBeGreaterThanOrEqual(2);
      expect(item.trackCount).toBeGreaterThan(0);
      for (const locale of REQUIRED_LOCALES) {
        expect(item.i18n?.[locale]?.title).toBeTruthy();
        expect(item.i18n?.[locale]?.caption).toBeTruthy();
      }
    }

    // Repeat GET hits per-D1 isolate memory cache with identical payload
    const cachedResp = await catalogApi(new Request('https://opuslin.uk/api/catalog/sets'), env, ctx);
    expect(cachedResp.status).toBe(200);
    expect(await cachedResp.json()).toEqual(listBody);

    // HEAD returns 200 with empty body and matching cache headers
    const headResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets', { method: 'HEAD' }),
      env,
      ctx,
    );
    expect(headResp.status).toBe(200);
    expect(headResp.headers.get('cache-control')).toContain('s-maxage=60');
    expect(await headResp.text()).toBe('');

    // 2. Featured filter returns 8 featured sets spanning 8 distinct composers while keeping total=24
    const featuredResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets?featured=1'),
      env,
      ctx,
    );
    expect(featuredResp.status).toBe(200);
    const featuredBody = (await featuredResp.json()) as CuratedSetListResponse;
    expect(featuredBody.total).toBe(24);
    expect(featuredBody.filteredTotal).toBe(8);
    expect(featuredBody.items).toHaveLength(8);
    expect(featuredBody.items.every((s) => s.featured)).toBe(true);
    expect(new Set(featuredBody.items.map((s) => s.composer)).size).toBe(8);

    // featured=0 returns all 24 sets; arbitrary unknown params are stripped cleanly
    const featuredZeroResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets?featured=0&utm_source=test'),
      env,
      ctx,
    );
    expect(featuredZeroResp.status).toBe(200);
    expect(((await featuredZeroResp.json()) as CuratedSetListResponse).filteredTotal).toBe(24);

    // 3. Genre, kind, composer (including diacritic-insensitive), and combined filtering
    const sonataResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets?genre=sonata'),
      env,
      ctx,
    );
    const sonataBody = (await sonataResp.json()) as CuratedSetListResponse;
    expect(sonataBody.items.map((s) => s.id)).toEqual([
      'beethoven-sonatas',
      'mozart-sonatas',
      'jc-bach-sonatas',
      'kuhlau-op55',
      'kuhlau-op20',
    ]);

    const cycleResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets?kind=cycle'),
      env,
      ctx,
    );
    expect(((await cycleResp.json()) as CuratedSetListResponse).filteredTotal).toBe(16);

    const albumResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets?kind=album'),
      env,
      ctx,
    );
    expect(((await albumResp.json()) as CuratedSetListResponse).filteredTotal).toBe(8);

    const bachSuiteResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets?composer=Bach&genre=suite'),
      env,
      ctx,
    );
    const bachSuiteBody = (await bachSuiteResp.json()) as CuratedSetListResponse;
    expect(bachSuiteBody.items.map((s) => s.id)).toEqual([
      'bach-french-suites',
      'bach-partitas',
      'bach-english-suites',
    ]);

    const burgmullerResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets?composer=Burgmuller'),
      env,
      ctx,
    );
    expect(((await burgmullerResp.json()) as CuratedSetListResponse).items.map((s) => s.id)).toEqual([
      'burgmuller-etudes',
    ]);

    // 4. Multilingual search (Chinese composer alias, English title, Russian/i18n terms)
    const searchZhResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets?q=' + encodeURIComponent('巴赫')),
      env,
      ctx,
    );
    expect(((await searchZhResp.json()) as CuratedSetListResponse).items.map((s) => s.id)).toEqual([
      'bach-goldberg',
      'bach-wtc-1',
      'bach-french-suites',
      'bach-partitas',
      'bach-english-suites',
      'jc-bach-sonatas',
    ]);

    const searchEnResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets?q=Goldberg'),
      env,
      ctx,
    );
    expect(((await searchEnResp.json()) as CuratedSetListResponse).items.map((s) => s.id)).toEqual([
      'bach-goldberg',
    ]);

    // 5. Detail endpoint returns ordered playable scoreIds and daCapo flag
    const chopinResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets/chopin-nocturnes'),
      env,
      ctx,
    );
    expect(chopinResp.status).toBe(200);
    expect(chopinResp.headers.get('cache-control')).toContain('s-maxage=60');
    const chopinDetail = (await chopinResp.json()) as CuratedSetDetail;
    expect(chopinDetail.id).toBe('chopin-nocturnes');
    expect(chopinDetail.volumeCount).toBe(10);
    expect(chopinDetail.trackCount).toBe(21);
    expect(chopinDetail.scoreIds).toHaveLength(21);
    expect(chopinDetail.scoreIds[0]).toBe('chopin_op9_1');
    expect(chopinDetail.scoreIds[1]).toBe('chopin_op9_2');
    expect(chopinDetail.daCapo).toBeUndefined();

    const goldbergResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets/bach-goldberg'),
      env,
      ctx,
    );
    expect(goldbergResp.status).toBe(200);
    const goldbergDetail = (await goldbergResp.json()) as CuratedSetDetail;
    expect(goldbergDetail.daCapo).toBe(true);
    expect(goldbergDetail.scoreIds).toHaveLength(31);
    expect(goldbergDetail.scoreIds[0]).toBe('bach_goldberg_aria');

    // 6. Query validation (400), unknown/malformed slug (404), and method guard (405)
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/sets?featured=9'), env, ctx)).status,
    ).toBe(400);
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/sets?genre=BAD_GENRE'), env, ctx)).status,
    ).toBe(400);
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/sets?kind=boxset'), env, ctx)).status,
    ).toBe(400);
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/sets?composer='), env, ctx)).status,
    ).toBe(400);
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/sets?q=' + 'a'.repeat(101)), env, ctx)).status,
    ).toBe(400);
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/sets/does-not-exist'), env, ctx)).status,
    ).toBe(404);
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/sets/BAD_SLUG!'), env, ctx)).status,
    ).toBe(404);
    const postSetsResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets', { method: 'POST' }),
      env,
      ctx,
    );
    expect(postSetsResp.status).toBe(405);
    expect(postSetsResp.headers.get('allow')).toBe('GET, HEAD');

    await ctx.flush();
  });

  it('serves all 20 curated listening guides from D1 with filtering, search, 6-locale i18n, and validation', async () => {
    const env = { CATALOG: catalogDb, BIG_FILES: bigFiles };
    const ctx = createExecutionContext();

    // 1. Full list returns 20 published guides including all 6 original guides intact
    const listResp = await catalogApi(new Request('https://opuslin.uk/api/catalog/guides'), env, ctx);
    expect(listResp.status).toBe(200);
    expect(listResp.headers.get('cache-control')).toContain('max-age=0');
    expect(listResp.headers.get('cache-control')).toContain('s-maxage=60');
    const listBody = (await listResp.json()) as CuratedGuideListResponse;
    expect(listBody.source).toBe('d1');
    expect(listBody.total).toBe(20);
    expect(listBody.filteredTotal).toBe(20);
    expect(listBody.items).toHaveLength(CURATED_GUIDES.length);

    const scoreIds = new Set(listBody.items.map((g) => g.scoreId));
    for (const legacyScore of [
      'bach_invention_01',
      'bach_goldberg_aria',
      'schumann_traumerei',
      'clair_de_lune',
      'chopin_op9_2',
      'ks_chopin_etude_op25_no1',
    ]) {
      expect(scoreIds.has(legacyScore)).toBe(true);
    }

    for (const item of listBody.items) {
      expect(item.cover.albumId).toBe(item.albumId);
      expect(item.cover.art).toBeTruthy();
      expect(item.position).toBeGreaterThanOrEqual(1);
      for (const locale of REQUIRED_LOCALES) {
        expect(item.i18n?.[locale]?.title).toBeTruthy();
        expect(item.i18n?.[locale]?.note).toBeTruthy();
        expect(item.i18n?.[locale]?.piece).toBeTruthy();
      }
    }

    // 2. Featured filter returns 8 guides while keeping total=20
    const featuredResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides?featured=1'),
      env,
      ctx,
    );
    const featuredBody = (await featuredResp.json()) as CuratedGuideListResponse;
    expect(featuredBody.total).toBe(20);
    expect(featuredBody.filteredTotal).toBe(8);
    expect(featuredBody.items).toHaveLength(8);
    expect(featuredBody.items.every((g) => g.featured)).toBe(true);

    // 3. Composer filter & multilingual search
    const chopinResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides?composer=Chopin'),
      env,
      ctx,
    );
    expect(((await chopinResp.json()) as CuratedGuideListResponse).items.map((g) => g.id)).toEqual([
      'chopin-raindrop-pedal',
      'chopin-nocturne-ornaments',
      'chopin-harp-hidden-voice',
    ]);

    const searchTripletsResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides?q=' + encodeURIComponent('三连音')),
      env,
      ctx,
    );
    expect(((await searchTripletsResp.json()) as CuratedGuideListResponse).items.map((g) => g.id)).toEqual([
      'beethoven-moonlight-triplets',
    ]);

    const searchArpeggiosResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides?q=arpeggios'),
      env,
      ctx,
    );
    const arpeggioIds = ((await searchArpeggiosResp.json()) as CuratedGuideListResponse).items.map((g) => g.id);
    expect(arpeggioIds).toContain('debussy-clair-de-lune-arpeggios');
    expect(arpeggioIds).toContain('chopin-harp-hidden-voice');

    // 4. HEAD, invalid query -> 400, POST -> 405
    const headResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides', { method: 'HEAD' }),
      env,
      ctx,
    );
    expect(headResp.status).toBe(200);
    expect(await headResp.text()).toBe('');

    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/guides?featured=2'), env, ctx)).status,
    ).toBe(400);
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/guides?composer='), env, ctx)).status,
    ).toBe(400);
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/guides?q=' + 'x'.repeat(101)), env, ctx)).status,
    ).toBe(400);
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/guides', { method: 'POST' }), env, ctx)).status,
    ).toBe(405);

    await ctx.flush();
  });

  it('supports admin draft/publish visibility and idempotent re-application of migration 0009', async () => {
    const adminDb = createCatalogD1();
    const ctx = createExecutionContext();

    // Insert unpublished draft set & guide
    adminDb.rawDb
      .prepare(
        `INSERT INTO catalog_sets (id, kind, album_id, composer, genre, featured, published, sort_order, title, en_title, caption, i18n, covers, volume_count, track_count, score_ids, da_capo)
         VALUES ('scarlatti-sonatas-draft', 'album', 'scarlatti-40f4d29f8282', 'Scarlatti', 'sonata', 1, 0, 5, '斯卡拉蒂精选', 'Scarlatti Gems', '10 首精选', '{"en":{"title":"Scarlatti Gems","caption":"10 Selected Sonatas"}}', '[]', 1, 2, '["pdmx_2180221","scarlatti_k380"]', 0)`,
      )
      .run();
    adminDb.rawDb
      .prepare(
        `INSERT INTO catalog_guides (id, score_id, composer, album_id, album_position, featured, published, sort_order, piece_zh, piece_en, title, note, i18n, cover)
         VALUES ('draft-guide', 'scarlatti_k380', 'Scarlatti', 'scarlatti-40f4d29f8282', 1, 1, 0, 5, 'E 大调奏鸣曲', 'Sonata K. 380', '听号角回声', '留意模仿号角的律动。', '{"en":{"title":"Horn echoes","note":"Listen for hunting horn calls.","piece":"Sonata K. 380"}}', '{}')`,
      )
      .run();

    // Unpublished set returns 404 on detail; unpublished guide is excluded from list
    const draftSetResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets/scarlatti-sonatas-draft'),
      { CATALOG: adminDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(draftSetResp.status).toBe(404);

    const guidesBeforeResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides?composer=Scarlatti'),
      { CATALOG: adminDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(((await guidesBeforeResp.json()) as CuratedGuideListResponse).items.map((g) => g.id)).toEqual([
      'scarlatti-k27-hand-crossing',
    ]);

    // Publishing makes set immediately visible on detail
    adminDb.rawDb.prepare("UPDATE catalog_sets SET published=1 WHERE id='scarlatti-sonatas-draft'").run();
    const publishedSetResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets/scarlatti-sonatas-draft'),
      { CATALOG: adminDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(publishedSetResp.status).toBe(200);
    const publishedSet = (await publishedSetResp.json()) as CuratedSetDetail;
    expect(publishedSet.title).toBe('斯卡拉蒂精选');
    expect(publishedSet.scoreIds).toEqual(['pdmx_2180221', 'scarlatti_k380']);
    expect(publishedSet.i18n?.en?.title).toBe('Scarlatti Gems');

    // Re-applying 0009_curated_sets_and_guides.sql is fully idempotent and preserves admin published=0 flags
    adminDb.rawDb.prepare("UPDATE catalog_sets SET published=0 WHERE id='kuhlau-op20'").run();
    const migrationSql = readFileSync(
      join(process.cwd(), 'catalog', 'migrations', '0009_curated_sets_and_guides.sql'),
      'utf8',
    );
    expect(() => adminDb.rawDb.exec(migrationSql)).not.toThrow();

    const setCount = adminDb.rawDb.prepare('SELECT COUNT(*) AS n FROM catalog_sets').get() as { n: number };
    const guideCount = adminDb.rawDb.prepare('SELECT COUNT(*) AS n FROM catalog_guides').get() as { n: number };
    const kuhlauPub = adminDb.rawDb
      .prepare("SELECT published FROM catalog_sets WHERE id='kuhlau-op20'")
      .get() as { published: number };
    expect(setCount.n).toBe(25); // 24 curated + 1 admin test row
    expect(guideCount.n).toBe(21); // 20 curated + 1 admin test row
    expect(kuhlauPub.published).toBe(0);

    await ctx.flush();
  });

  it('falls back gracefully to bundled seed JSON when D1 editorial tables are absent or empty', async () => {
    const ctx = createExecutionContext();

    // Case A: tables dropped (e.g. Worker deployed ahead of migration 0009)
    const missingTablesDb = createCatalogD1();
    missingTablesDb.rawDb.exec('DROP TABLE catalog_sets; DROP TABLE catalog_guides;');

    const setsFallbackResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets'),
      { CATALOG: missingTablesDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(setsFallbackResp.status).toBe(200);
    const setsFallback = (await setsFallbackResp.json()) as CuratedSetListResponse;
    expect(setsFallback.source).toBe('seed');
    expect(setsFallback.total).toBe(24);
    expect(setsFallback.items).toHaveLength(24);

    const detailFallbackResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets/chopin-nocturnes'),
      { CATALOG: missingTablesDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(detailFallbackResp.status).toBe(200);
    const detailFallback = (await detailFallbackResp.json()) as CuratedSetDetail;
    expect(detailFallback.scoreIds).toHaveLength(21);

    const guidesFallbackResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides?featured=1'),
      { CATALOG: missingTablesDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(guidesFallbackResp.status).toBe(200);
    const guidesFallback = (await guidesFallbackResp.json()) as CuratedGuideListResponse;
    expect(guidesFallback.source).toBe('seed');
    expect(guidesFallback.total).toBe(20);
    expect(guidesFallback.filteredTotal).toBe(8);

    // Case B: tables exist but are empty
    const emptyTablesDb = createCatalogD1();
    emptyTablesDb.rawDb.exec('DELETE FROM catalog_sets; DELETE FROM catalog_guides;');

    const emptySetsResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets?genre=variation'),
      { CATALOG: emptyTablesDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(emptySetsResp.status).toBe(200);
    const emptySets = (await emptySetsResp.json()) as CuratedSetListResponse;
    expect(emptySets.source).toBe('seed');
    expect(emptySets.items.map((s) => s.id)).toEqual(['bach-goldberg']);

    const emptyGuidesResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides'),
      { CATALOG: emptyTablesDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(emptyGuidesResp.status).toBe(200);
    const emptyGuides = (await emptyGuidesResp.json()) as CuratedGuideListResponse;
    expect(emptyGuides.source).toBe('seed');
    expect(emptyGuides.total).toBe(20);

    await ctx.flush();
  });

  it('projects i18n by ?lang=, validates unsupported locales, preserves cross-locale search and detail descriptions, and enforces payload bounds', async () => {
    const env = { CATALOG: catalogDb, BIG_FILES: bigFiles };
    const ctx = createExecutionContext();

    // 1. Playlists ?lang=en strips all i18n.*.description, includes only en, and stays within byte & isolate cache budgets
    const plEnResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists?lang=en'),
      env,
      ctx,
    );
    expect(plEnResp.status).toBe(200);
    const plEnText = await plEnResp.text();
    const plEnUtf8Bytes = Buffer.byteLength(plEnText, 'utf8');
    expect(plEnUtf8Bytes).toBeLessThan(80_000);
    expect(plEnText.length * 2).toBeLessThan(150_000);
    const plEnBody = JSON.parse(plEnText) as {
      items: Array<{ id: string; i18n?: Record<string, { title?: string; tagline?: string; description?: string }> }>;
    };
    expect(plEnBody.items.length).toBeGreaterThan(0);
    for (const item of plEnBody.items) {
      expect(Object.keys(item.i18n ?? {})).toEqual(['en']);
      expect(item.i18n?.en?.title).toBeTruthy();
      expect(item.i18n?.en?.tagline).toBeTruthy();
      expect(item.i18n?.en?.description).toBeUndefined();
    }

    // 2. Playlists without ?lang= keeps all 6 non-default locales for backward compatibility, still stripping i18n.*.description
    const plAllResp = await catalogApi(new Request('https://opuslin.uk/api/catalog/playlists'), env, ctx);
    expect(plAllResp.status).toBe(200);
    const plAllBody = (await plAllResp.json()) as {
      items: Array<{ id: string; i18n?: Record<string, { title?: string; tagline?: string; description?: string }> }>;
    };
    for (const item of plAllBody.items) {
      for (const locale of REQUIRED_LOCALES) {
        expect(item.i18n?.[locale]?.title).toBeTruthy();
        expect(item.i18n?.[locale]?.description).toBeUndefined();
      }
    }

    // 3. ?lang=zh-CN returns i18n: {} on playlists, sets, and guides and cuts payload sizes significantly
    const plZhResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists?lang=zh-CN'),
      env,
      ctx,
    );
    const plZhText = await plZhResp.text();
    const plZhBody = JSON.parse(plZhText) as { items: Array<{ i18n?: Record<string, unknown> }> };
    expect(plZhBody.items.every((item) => Object.keys(item.i18n ?? {}).length === 0)).toBe(true);
    expect(Buffer.byteLength(plZhText, 'utf8')).toBeLessThan(70_000);

    const setsFullText = await (
      await catalogApi(new Request('https://opuslin.uk/api/catalog/sets'), env, ctx)
    ).text();
    const setsZhText = await (
      await catalogApi(new Request('https://opuslin.uk/api/catalog/sets?lang=zh-CN'), env, ctx)
    ).text();
    const setsZhBody = JSON.parse(setsZhText) as CuratedSetListResponse;
    expect(setsZhBody.items.every((item) => Object.keys(item.i18n ?? {}).length === 0)).toBe(true);
    expect(Buffer.byteLength(setsZhText, 'utf8')).toBeLessThan(Buffer.byteLength(setsFullText, 'utf8') * 0.68);

    const guidesFullText = await (
      await catalogApi(new Request('https://opuslin.uk/api/catalog/guides'), env, ctx)
    ).text();
    const guidesZhText = await (
      await catalogApi(new Request('https://opuslin.uk/api/catalog/guides?lang=zh-CN'), env, ctx)
    ).text();
    const guidesZhBody = JSON.parse(guidesZhText) as CuratedGuideListResponse;
    expect(guidesZhBody.items.every((item) => Object.keys(item.i18n ?? {}).length === 0)).toBe(true);
    expect(Buffer.byteLength(guidesZhText, 'utf8')).toBeLessThan(Buffer.byteLength(guidesFullText, 'utf8') * 0.35);

    // 4. Unsupported ?lang= values return HTTP 400 with cache-control: no-store on all three list endpoints
    for (const invalidUrl of [
      'https://opuslin.uk/api/catalog/playlists?lang=xx',
      'https://opuslin.uk/api/catalog/playlists?lang=',
      'https://opuslin.uk/api/catalog/sets?lang=xx',
      'https://opuslin.uk/api/catalog/guides?lang=xx',
    ]) {
      const badResp = await catalogApi(new Request(invalidUrl), env, ctx);
      expect(badResp.status, invalidUrl).toBe(400);
      expect(badResp.headers.get('cache-control'), invalidUrl).toBe('no-store');
    }

    // 5. Cross-locale search runs before projection: ?q=<en/ja term>&lang=zh-CN matches English/Japanese title/tagline/description
    const searchEnWithZhLang = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists?q=Nocturnes&lang=zh-CN'),
      env,
      ctx,
    );
    expect(searchEnWithZhLang.status).toBe(200);
    const searchEnBody = (await searchEnWithZhLang.json()) as {
      items: Array<{ id: string; i18n?: Record<string, unknown> }>;
    };
    expect(searchEnBody.items.some((p) => p.id === 'midnight-sleep')).toBe(true);
    expect(searchEnBody.items.every((p) => Object.keys(p.i18n ?? {}).length === 0)).toBe(true);

    // Also match Japanese translation text while projecting to zh-CN
    const detailForJa = (await (
      await catalogApi(new Request('https://opuslin.uk/api/catalog/playlists/midnight-sleep'), env, ctx)
    ).json()) as {
      id: string;
      description: string;
      i18n: Record<string, { title?: string; tagline?: string; description?: string }>;
      related: Array<{ id: string; i18n?: Record<string, { title?: string; description?: string }> }>;
    };
    const jaToken = detailForJa.i18n.ja?.title?.split(/\s+/)[0] ?? '';
    expect(jaToken).toBeTruthy();
    const searchJaWithZhLang = await catalogApi(
      new Request(`https://opuslin.uk/api/catalog/playlists?q=${encodeURIComponent(jaToken)}&lang=zh-CN`),
      env,
      ctx,
    );
    expect(searchJaWithZhLang.status).toBe(200);
    const searchJaBody = (await searchJaWithZhLang.json()) as { items: Array<{ id: string }> };
    expect(searchJaBody.items.some((p) => p.id === 'midnight-sleep')).toBe(true);

    // 6. Detail endpoint preserves full description and i18n.*.description while stripping related i18n.*.description
    expect(detailForJa.description).toBeTruthy();
    for (const locale of REQUIRED_LOCALES) {
      expect(detailForJa.i18n[locale]?.description).toBeTruthy();
    }
    expect(detailForJa.related.length).toBeGreaterThan(0);
    for (const rel of detailForJa.related) {
      for (const entry of Object.values(rel.i18n ?? {})) {
        expect(entry.description).toBeUndefined();
      }
    }

    // 7. Partial non-en locale includes en fallback only when a display field is missing
    const partialDb = createCatalogD1();
    partialDb.rawDb
      .prepare(
        `INSERT INTO catalog_sets (id, kind, album_id, composer, genre, featured, published, sort_order, title, en_title, caption, i18n, covers, volume_count, track_count, score_ids, da_capo)
         VALUES ('partial-locale-set', 'album', 'alb-p', 'Bach', 'prelude', 0, 1, 999, '中文标题', 'English Title', '中文副标题', '{"en":{"title":"English Title","caption":"English Caption"},"ja":{"title":"日本語タイトル"}}', '[]', 1, 1, '["s1"]', 0)`,
      )
      .run();
    const partialJaResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets?lang=ja'),
      { CATALOG: partialDb, BIG_FILES: bigFiles },
      ctx,
    );
    const partialJaBody = (await partialJaResp.json()) as CuratedSetListResponse;
    const partialItem = partialJaBody.items.find((s) => s.id === 'partial-locale-set');
    expect(partialItem?.i18n).toEqual({
      ja: { title: '日本語タイトル' },
      en: { title: 'English Title', caption: 'English Caption' },
    });
    const fullJaItem = partialJaBody.items.find((s) => s.id === 'chopin-nocturnes');
    expect(Object.keys(fullJaItem?.i18n ?? {})).toEqual(['ja']);

    // 8. listPlaylistsFromD1 omits `description` from SELECT both with and without q (FTS5 handles search)
    const preparedSqls: string[] = [];
    const spyingDb: D1Database = {
      ...catalogDb,
      prepare(sql: string) {
        preparedSqls.push(sql);
        return catalogDb.prepare(sql);
      },
      batch: catalogDb.batch.bind(catalogDb),
      exec: catalogDb.exec.bind(catalogDb),
      dump: catalogDb.dump.bind(catalogDb),
      withSession: catalogDb.withSession.bind(catalogDb),
    };
    await listPlaylistsFromD1(spyingDb, { lang: 'en' });
    const listSqlNoQ = preparedSqls.find((s) => s.includes('FROM catalog_playlists') && s.includes('ORDER BY'));
    expect(listSqlNoQ).toBeTruthy();
    expect(listSqlNoQ).not.toMatch(/\bdescription\b/i);

    preparedSqls.length = 0;
    await listPlaylistsFromD1(spyingDb, { q: 'Nocturne', lang: 'en' });
    const listSqlWithQ = preparedSqls.find((s) => s.includes('catalog_playlist_search') && s.includes('ORDER BY'));
    expect(listSqlWithQ).toBeTruthy();
    expect(listSqlWithQ).not.toMatch(/\bdescription\b/i);

    await ctx.flush();
  });

  it('uses composite SQLite indexes and FTS5 virtual tables in EXPLAIN QUERY PLAN for filtered and search queries', () => {
    const explain = (sql: string, bindings: unknown[]) =>
      (
        catalogDb.rawDb
          .prepare(`EXPLAIN QUERY PLAN ${sql}`)
          .all(...(bindings as (string | number | null)[])) as Array<{ detail: string }>
      )
        .map((r) => r.detail)
        .join('\n');

    // Playlist list SELECT must omit description
    const plFeatured = buildPlaylistListQuery({ featured: true });
    expect(plFeatured.sql).not.toMatch(/\bdescription\b/i);
    const plFeaturedPlan = explain(plFeatured.sql, plFeatured.bindings);
    expect(plFeaturedPlan).toContain('USING INDEX catalog_playlists_featured_order');
    expect(plFeaturedPlan).not.toContain('USE TEMP B-TREE FOR ORDER BY');

    const plCategory = buildPlaylistListQuery({ category: 'mood' });
    const plCategoryPlan = explain(plCategory.sql, plCategory.bindings);
    expect(plCategoryPlan).toContain('USING INDEX catalog_playlists_category_order');
    expect(plCategoryPlan).not.toContain('USE TEMP B-TREE FOR ORDER BY');

    const plSearch = buildPlaylistListQuery({ q: 'chopin' });
    const plSearchPlan = explain(plSearch.sql, plSearch.bindings);
    expect(plSearchPlan).toContain('VIRTUAL TABLE INDEX');
    expect(plSearchPlan).not.toMatch(/\bSCAN catalog_playlists\b/);

    // Sets composite indexes & FTS5
    const setFeatured = buildSetListQuery({ featured: true });
    const setFeaturedPlan = explain(setFeatured.sql, setFeatured.bindings);
    expect(setFeaturedPlan).toContain('USING INDEX catalog_sets_featured_order');
    expect(setFeaturedPlan).not.toContain('USE TEMP B-TREE FOR ORDER BY');

    const setGenre = buildSetListQuery({ genre: 'sonata' });
    const setGenrePlan = explain(setGenre.sql, setGenre.bindings);
    expect(setGenrePlan).toContain('USING INDEX catalog_sets_genre_order');
    expect(setGenrePlan).not.toContain('USE TEMP B-TREE FOR ORDER BY');

    const setComposer = buildSetListQuery({ composer: 'Burgmuller' });
    const setComposerPlan = explain(setComposer.sql, setComposer.bindings);
    expect(setComposerPlan).toContain('USING INDEX catalog_sets_composer_order');
    expect(setComposerPlan).not.toContain('USE TEMP B-TREE FOR ORDER BY');

    const setSearch = buildSetListQuery({ q: 'Goldberg' });
    const setSearchPlan = explain(setSearch.sql, setSearch.bindings);
    expect(setSearchPlan).toContain('VIRTUAL TABLE INDEX');

    // Guides composite indexes & FTS5
    const guideFeatured = buildGuideListQuery({ featured: true });
    const guideFeaturedPlan = explain(guideFeatured.sql, guideFeatured.bindings);
    expect(guideFeaturedPlan).toContain('USING INDEX catalog_guides_featured_order');
    expect(guideFeaturedPlan).not.toContain('USE TEMP B-TREE FOR ORDER BY');

    const guideComposer = buildGuideListQuery({ composer: 'Chopin' });
    const guideComposerPlan = explain(guideComposer.sql, guideComposer.bindings);
    expect(guideComposerPlan).toContain('USING INDEX catalog_guides_composer_order');
    expect(guideComposerPlan).not.toContain('USE TEMP B-TREE FOR ORDER BY');

    const guideSearch = buildGuideListQuery({ q: 'arpeggios' });
    const guideSearchPlan = explain(guideSearch.sql, guideSearch.bindings);
    expect(guideSearchPlan).toContain('VIRTUAL TABLE INDEX');
  });

  it('bounds D1 rows_read for featured=1 requests and avoids catalog_playlist_tracks on playlist search in one batch', async () => {
    const ctx = createExecutionContext();

    // 1. /api/catalog/playlists?featured=1 reads only 6 featured rows + 4 category aggregates + 1 stats row
    clearWorkerCache();
    const plFeaturedMeter = instrumentEditorialD1(catalogDb);
    const plFeaturedResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists?featured=1'),
      { CATALOG: plFeaturedMeter.db, BIG_FILES: bigFiles },
      ctx,
    );
    expect(plFeaturedResp.status).toBe(200);
    const plFeaturedBody = (await plFeaturedResp.json()) as PlaylistListResponse;
    expect(plFeaturedBody.items).toHaveLength(6);
    expect(plFeaturedBody.total).toBe(64);
    expect(plFeaturedMeter.batchCalls).toBe(1);
    expect(plFeaturedMeter.standaloneQueries).toBe(0);
    expect(plFeaturedMeter.rowsRead).toBeLessThanOrEqual(11);
    expect(plFeaturedMeter.queries.every((q) => !/catalog_playlist_tracks/i.test(q))).toBe(true);

    // 2. /api/catalog/sets?featured=1 reads only 8 featured rows + 1 aggregate count row (never all 24 sets)
    clearWorkerCache();
    const setsFeaturedMeter = instrumentEditorialD1(catalogDb);
    const setsFeaturedResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets?featured=1'),
      { CATALOG: setsFeaturedMeter.db, BIG_FILES: bigFiles },
      ctx,
    );
    expect(setsFeaturedResp.status).toBe(200);
    const setsFeaturedBody = (await setsFeaturedResp.json()) as CuratedSetListResponse;
    expect(setsFeaturedBody.items).toHaveLength(8);
    expect(setsFeaturedBody.total).toBe(24);
    expect(setsFeaturedMeter.batchCalls).toBe(1);
    expect(setsFeaturedMeter.standaloneQueries).toBe(0);
    expect(setsFeaturedMeter.rowsRead).toBe(9);

    // 3. /api/catalog/guides?featured=1 reads only 8 featured rows + 1 aggregate count row (never all 20 guides)
    clearWorkerCache();
    const guidesFeaturedMeter = instrumentEditorialD1(catalogDb);
    const guidesFeaturedResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides?featured=1'),
      { CATALOG: guidesFeaturedMeter.db, BIG_FILES: bigFiles },
      ctx,
    );
    expect(guidesFeaturedResp.status).toBe(200);
    const guidesFeaturedBody = (await guidesFeaturedResp.json()) as CuratedGuideListResponse;
    expect(guidesFeaturedBody.items).toHaveLength(8);
    expect(guidesFeaturedBody.total).toBe(20);
    expect(guidesFeaturedMeter.batchCalls).toBe(1);
    expect(guidesFeaturedMeter.standaloneQueries).toBe(0);
    expect(guidesFeaturedMeter.rowsRead).toBe(9);

    // 4. /api/catalog/playlists?q=chopin executes in one batch and never queries catalog_playlist_tracks
    clearWorkerCache();
    const plSearchMeter = instrumentEditorialD1(catalogDb);
    const plSearchResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists?q=chopin'),
      { CATALOG: plSearchMeter.db, BIG_FILES: bigFiles },
      ctx,
    );
    expect(plSearchResp.status).toBe(200);
    const plSearchBody = (await plSearchResp.json()) as PlaylistListResponse;
    expect(plSearchBody.items.length).toBeGreaterThan(0);
    expect(plSearchMeter.batchCalls).toBe(1);
    expect(plSearchMeter.standaloneQueries).toBe(0);
    expect(plSearchMeter.queries.every((q) => !/catalog_playlist_tracks/i.test(q))).toBe(true);
    expect(plSearchMeter.rowsRead).toBe(plSearchBody.items.length + 5);

    await ctx.flush();
  });

  it('maintains 100% parity between D1 queries and seed queries across multilingual, diacritic, short-token, and multi-word filters', async () => {
    const playlistQueries = [
      {},
      { featured: true },
      { category: 'essentials' },
      { category: 'mood' },
      { category: 'style' },
      { category: 'learning' },
      { featured: true, category: 'mood' },
      { q: 'chopin' },
      { q: 'Burgmuller' },
      { q: 'Burgmüller' },
      { q: 'Dvorak' },
      { q: 'Dvořák' },
      { q: '周杰伦' },
      { q: '巴赫' },
      { q: '夜曲' },
      { q: '經典必聽' },
      { q: 'ノクターン' },
      { q: '녹턴' },
      { q: 'op 9' },
      { q: 'k 545' },
      { q: 'chopin nocturne' },
      { q: 'beethoven moon' },
      { category: 'mood', q: 'sleep' },
      { featured: true, q: 'chopin' },
      { q: '!!!' },
      { q: 'nonexistent-xyz-token' },
    ];

    for (const query of playlistQueries) {
      const [d1Res, seedRes] = [await listPlaylistsFromD1(catalogDb, query), querySeedPlaylistsList(query)];
      expect(d1Res.source).toBe('d1');
      expect(d1Res.items.map((p) => p.id), JSON.stringify(query)).toEqual(seedRes.items.map((p) => p.id));
      expect(d1Res.total, JSON.stringify(query)).toBe(seedRes.total);
      expect(d1Res.filteredTotal, JSON.stringify(query)).toBe(seedRes.filteredTotal);
      expect(d1Res.categories, JSON.stringify(query)).toEqual(seedRes.categories);
      expect(d1Res.uniqueTracks, JSON.stringify(query)).toBe(seedRes.uniqueTracks);
    }

    const setQueries = [
      {},
      { featured: true },
      { genre: 'sonata' },
      { genre: 'prelude' },
      { kind: 'cycle' as const },
      { kind: 'album' as const },
      { composer: 'Bach' },
      { composer: 'Burgmuller' },
      { composer: 'Burgmüller' },
      { composer: 'Bach', genre: 'suite' },
      { q: 'Goldberg' },
      { q: '巴赫' },
      { q: '奏鸣曲' },
      { q: '前奏曲' },
      { q: 'ノクターン' },
      { q: '녹턴' },
      { q: 'Burgmuller' },
      { q: 'op 28' },
      { q: 'bwv 988' },
      { q: 'chopin nocturnes' },
      { q: 'beethoven 32 sonatas' },
      { featured: true, q: 'chopin' },
      { kind: 'album' as const, q: 'prelude' },
      { q: '!!!' },
    ];

    for (const query of setQueries) {
      const [d1Res, seedRes] = [await listSetsFromD1(catalogDb, query), querySeedSetsList(query)];
      expect(d1Res.source).toBe('d1');
      expect(d1Res.items.map((s) => s.id), JSON.stringify(query)).toEqual(seedRes.items.map((s) => s.id));
      expect(d1Res.total, JSON.stringify(query)).toBe(seedRes.total);
      expect(d1Res.filteredTotal, JSON.stringify(query)).toBe(seedRes.filteredTotal);
    }

    const guideQueries = [
      {},
      { featured: true },
      { composer: 'Chopin' },
      { composer: 'Bach' },
      { composer: 'Scarlatti' },
      { q: 'arpeggios' },
      { q: '三连音' },
      { q: '巴赫' },
      { q: '肖邦' },
      { q: '月光' },
      { q: 'op 9' },
      { q: 'bwv' },
      { q: 'chopin pedal' },
      { featured: true, q: 'bach' },
      { composer: 'Chopin', q: 'arpeggios' },
      { q: '!!!' },
    ];

    for (const query of guideQueries) {
      const [d1Res, seedRes] = [await listGuidesFromD1(catalogDb, query), querySeedGuidesList(query)];
      expect(d1Res.source).toBe('d1');
      expect(d1Res.items.map((g) => g.id), JSON.stringify(query)).toEqual(seedRes.items.map((g) => g.id));
      expect(d1Res.total, JSON.stringify(query)).toBe(seedRes.total);
      expect(d1Res.filteredTotal, JSON.stringify(query)).toBe(seedRes.filteredTotal);
    }
  });

  it('preserves published=0 flags and search indexes when re-applying sync scripts', () => {
    const syncDb = createCatalogD1();
    syncDb.rawDb.prepare("UPDATE catalog_playlists SET published=0 WHERE id='midnight-sleep'").run();
    syncDb.rawDb.prepare("UPDATE catalog_sets SET published=0 WHERE id='kuhlau-op20'").run();
    syncDb.rawDb.prepare("UPDATE catalog_guides SET published=0 WHERE id='bach-invention-dialogue'").run();

    const playlistsSqlPath = join(tmpdir(), `opuslin-sync-playlists-${Date.now()}.sql`);
    const editorialSqlPath = join(tmpdir(), `opuslin-sync-editorial-${Date.now()}.sql`);
    execFileSync(
      process.execPath,
      ['scripts/sync-playlists-d1.mjs', '--upsert', '--sql-out', playlistsSqlPath],
      { cwd: process.cwd(), stdio: 'pipe' },
    );
    execFileSync(
      process.execPath,
      ['scripts/sync-editorial-d1.mjs', '--sql-out', editorialSqlPath],
      { cwd: process.cwd(), stdio: 'pipe' },
    );

    expect(() => syncDb.rawDb.exec(readFileSync(playlistsSqlPath, 'utf8'))).not.toThrow();
    expect(() => syncDb.rawDb.exec(readFileSync(editorialSqlPath, 'utf8'))).not.toThrow();

    expect(
      (syncDb.rawDb.prepare("SELECT published FROM catalog_playlists WHERE id='midnight-sleep'").get() as { published: number })
        .published,
    ).toBe(0);
    expect(
      (syncDb.rawDb.prepare("SELECT published FROM catalog_sets WHERE id='kuhlau-op20'").get() as { published: number })
        .published,
    ).toBe(0);
    expect(
      (syncDb.rawDb.prepare("SELECT published FROM catalog_guides WHERE id='bach-invention-dialogue'").get() as { published: number })
        .published,
    ).toBe(0);
  });

  it('records before-and-after D1 row reads, query count, and p95 latency across editorial endpoints', async () => {
    // Legacy baseline helpers mirroring pre-index sequential COUNT(*) + full-table scan + JS filtering
    const runLegacyPlaylists = async (d1: D1Database, opts: { featured?: boolean; category?: string; q?: string }) => {
      await d1.prepare('SELECT COUNT(*) AS n FROM catalog_playlists').first<number>('n');
      const [{ results: rows }, uniqueCount] = await Promise.all([
        d1
          .prepare(
            `SELECT id, category, featured, published, sort_order, accent, title, tagline, description, i18n, covers, estimated_minutes, track_count, composer_count, updated_at
             FROM catalog_playlists WHERE published = 1 ORDER BY sort_order ASC, id ASC`,
          )
          .all<{ id: string; category: string; featured: number }>(),
        d1
          .prepare(
            `SELECT COUNT(DISTINCT t.score_id) AS n FROM catalog_playlist_tracks t
             JOIN catalog_playlists p ON p.id = t.playlist_id WHERE p.published = 1`,
          )
          .first<number>('n'),
      ]);
      if (opts.q) {
        await d1
          .prepare(
            `SELECT t.playlist_id, t.position, t.score_id, t.composer, t.title_zh, t.title_en, t.subtitle_zh, t.subtitle_en, t.album_id, t.album_position, t.seconds
             FROM catalog_playlist_tracks t JOIN catalog_playlists p ON p.id = t.playlist_id
             WHERE p.published = 1 ORDER BY t.playlist_id ASC, t.position ASC`,
          )
          .all();
      }
      return { total: rows.length, uniqueTracks: uniqueCount ?? 0 };
    };

    const runLegacySets = async (d1: D1Database) => {
      await d1.prepare('SELECT COUNT(*) AS n FROM catalog_sets').first<number>('n');
      const { results } = await d1
        .prepare(
          `SELECT id, kind, album_id, composer, genre, featured, published, sort_order, title, en_title, caption, i18n, covers, volume_count, track_count, da_capo, updated_at
           FROM catalog_sets WHERE published = 1 ORDER BY sort_order ASC, id ASC`,
        )
        .all();
      return results.length;
    };

    const runLegacyGuides = async (d1: D1Database) => {
      await d1.prepare('SELECT COUNT(*) AS n FROM catalog_guides').first<number>('n');
      const { results } = await d1
        .prepare(
          `SELECT id, score_id, composer, album_id, album_position, featured, published, sort_order, piece_zh, piece_en, title, note, i18n, cover, updated_at
           FROM catalog_guides WHERE published = 1 ORDER BY sort_order ASC, id ASC`,
        )
        .all();
      return results.length;
    };

    const scenarios: Array<{
      name: string;
      url: string;
      runBaseline: (d1: D1Database) => Promise<unknown>;
    }> = [
      {
        name: 'playlists:featured=1',
        url: 'https://opuslin.uk/api/catalog/playlists?featured=1',
        runBaseline: (d1) => runLegacyPlaylists(d1, { featured: true }),
      },
      {
        name: 'playlists:category=mood',
        url: 'https://opuslin.uk/api/catalog/playlists?category=mood',
        runBaseline: (d1) => runLegacyPlaylists(d1, { category: 'mood' }),
      },
      {
        name: 'playlists:q=chopin',
        url: 'https://opuslin.uk/api/catalog/playlists?q=chopin',
        runBaseline: (d1) => runLegacyPlaylists(d1, { q: 'chopin' }),
      },
      {
        name: 'sets:featured=1',
        url: 'https://opuslin.uk/api/catalog/sets?featured=1',
        runBaseline: (d1) => runLegacySets(d1),
      },
      {
        name: 'sets:genre=sonata',
        url: 'https://opuslin.uk/api/catalog/sets?genre=sonata',
        runBaseline: (d1) => runLegacySets(d1),
      },
      {
        name: 'sets:q=Goldberg',
        url: 'https://opuslin.uk/api/catalog/sets?q=Goldberg',
        runBaseline: (d1) => runLegacySets(d1),
      },
      {
        name: 'guides:featured=1',
        url: 'https://opuslin.uk/api/catalog/guides?featured=1',
        runBaseline: (d1) => runLegacyGuides(d1),
      },
      {
        name: 'guides:composer=Chopin',
        url: 'https://opuslin.uk/api/catalog/guides?composer=Chopin',
        runBaseline: (d1) => runLegacyGuides(d1),
      },
      {
        name: 'guides:q=arpeggios',
        url: 'https://opuslin.uk/api/catalog/guides?q=arpeggios',
        runBaseline: (d1) => runLegacyGuides(d1),
      },
    ];

    const ITERATIONS = 7;
    const summary: Array<{
      scenario: string;
      baselineRowsRead: number;
      postFixRowsRead: number;
      baselineQueries: number;
      postFixBatchCalls: number;
      baselineP95Ms: number;
      postFixP95Ms: number;
    }> = [];

    for (const sc of scenarios) {
      const baselineLatencies: number[] = [];
      const postFixLatencies: number[] = [];
      let baselineRowsRead = 0;
      let postFixRowsRead = 0;
      let baselineQueries = 0;
      let postFixBatchCalls = 0;

      for (let i = 0; i < ITERATIONS; i++) {
        const baseMeter = instrumentEditorialD1(catalogDb);
        const t0 = performance.now();
        await sc.runBaseline(baseMeter.db);
        baselineLatencies.push(performance.now() - t0);
        baselineRowsRead = baseMeter.rowsRead;
        baselineQueries = baseMeter.standaloneQueries + baseMeter.batchCalls;

        clearWorkerCache();
        const postMeter = instrumentEditorialD1(catalogDb);
        const ctx = createExecutionContext();
        const t1 = performance.now();
        const resp = await catalogApi(new Request(sc.url), { CATALOG: postMeter.db, BIG_FILES: bigFiles }, ctx);
        expect(resp.status).toBe(200);
        await resp.json();
        postFixLatencies.push(performance.now() - t1);
        postFixRowsRead = postMeter.rowsRead;
        postFixBatchCalls = postMeter.batchCalls;
        await ctx.flush();
      }

      expect(postFixBatchCalls, `${sc.name} should execute in 1 db.batch call`).toBe(1);
      expect(postFixRowsRead, `${sc.name} should reduce D1 rows_read`).toBeLessThan(baselineRowsRead);

      summary.push({
        scenario: sc.name,
        baselineRowsRead,
        postFixRowsRead,
        baselineQueries,
        postFixBatchCalls,
        baselineP95Ms: Number(percentile(baselineLatencies, 95).toFixed(2)),
        postFixP95Ms: Number(percentile(postFixLatencies, 95).toFixed(2)),
      });
    }

    console.info('[editorial-d1-benchmark]', JSON.stringify(summary));
  });
});
