import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';
import { beforeEach, describe, expect, it } from 'vitest';
import { CURATED_GUIDES, CURATED_SETS } from '../../catalog/curatedEditorial';
import { editorialRevision } from '../../catalog/editorialRevision';
import type {
  CuratedGuideListResponse,
  CuratedSetDetail,
  CuratedSetListResponse,
} from '../../catalog/editorialTypes';
import { readEditorialRevisionFromDisk } from '../../scripts/editorial-revision.mjs';
import { catalogApi } from '../../worker/catalog';
import { createCatalogD1, createExecutionContext, createMemoryR2 } from '../helpers/cloudflare';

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

  it('returns empty D1 results without caching when editorial tables are absent or empty, and recovers immediately once seeded', async () => {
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
    expect(setsFallbackResp.headers.get('cache-control')).toBe('no-store');
    const setsFallback = (await setsFallbackResp.json()) as CuratedSetListResponse;
    expect(setsFallback.source).toBe('d1');
    expect(setsFallback.total).toBe(0);
    expect(setsFallback.filteredTotal).toBe(0);
    expect(setsFallback.items).toEqual([]);

    const detailFallbackResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets/chopin-nocturnes'),
      { CATALOG: missingTablesDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(detailFallbackResp.status).toBe(404);

    const guidesFallbackResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides?featured=1'),
      { CATALOG: missingTablesDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(guidesFallbackResp.status).toBe(200);
    expect(guidesFallbackResp.headers.get('cache-control')).toBe('no-store');
    const guidesFallback = (await guidesFallbackResp.json()) as CuratedGuideListResponse;
    expect(guidesFallback.source).toBe('d1');
    expect(guidesFallback.total).toBe(0);
    expect(guidesFallback.filteredTotal).toBe(0);
    expect(guidesFallback.items).toEqual([]);

    // Case B: tables exist but are empty -> immediate recovery once rows are inserted
    const emptyTablesDb = createCatalogD1();
    emptyTablesDb.rawDb.exec('DELETE FROM catalog_sets; DELETE FROM catalog_guides;');

    const emptySetsResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets'),
      { CATALOG: emptyTablesDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(emptySetsResp.status).toBe(200);
    expect(emptySetsResp.headers.get('cache-control')).toBe('no-store');
    const emptySets = (await emptySetsResp.json()) as CuratedSetListResponse;
    expect(emptySets.source).toBe('d1');
    expect(emptySets.total).toBe(0);
    expect(emptySets.items).toEqual([]);

    const emptyGuidesResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides'),
      { CATALOG: emptyTablesDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(emptyGuidesResp.status).toBe(200);
    expect(emptyGuidesResp.headers.get('cache-control')).toBe('no-store');
    const emptyGuides = (await emptyGuidesResp.json()) as CuratedGuideListResponse;
    expect(emptyGuides.source).toBe('d1');
    expect(emptyGuides.total).toBe(0);
    expect(emptyGuides.items).toEqual([]);

    // Insert rows into emptyTablesDb; immediate next HTTP read must see populated D1 rows
    emptyTablesDb.rawDb
      .prepare(
        `INSERT INTO catalog_sets (id, kind, album_id, composer, genre, featured, published, sort_order, title, en_title, caption, i18n, covers, volume_count, track_count, score_ids, da_capo)
         VALUES ('fresh-set', 'album', 'alb1', 'Bach', 'variation', 1, 1, 1, 'Fresh Set', 'Fresh Set', 'Cap', '{}', '[]', 1, 1, '["s1"]', 0)`,
      )
      .run();
    emptyTablesDb.rawDb
      .prepare(
        `INSERT INTO catalog_guides (id, score_id, composer, album_id, album_position, featured, published, sort_order, piece_zh, piece_en, title, note, i18n, cover)
         VALUES ('fresh-guide', 's1', 'Bach', 'alb1', 1, 1, 1, 1, '曲', 'Piece', 'Guide', 'Note', '{}', '{}')`,
      )
      .run();

    const recoveredSetsResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/sets'),
      { CATALOG: emptyTablesDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(recoveredSetsResp.status).toBe(200);
    const recoveredSets = (await recoveredSetsResp.json()) as CuratedSetListResponse;
    expect(recoveredSets.source).toBe('d1');
    expect(recoveredSets.total).toBe(1);
    expect(recoveredSets.items.map((s) => s.id)).toEqual(['fresh-set']);

    const recoveredGuidesResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/guides'),
      { CATALOG: emptyTablesDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(recoveredGuidesResp.status).toBe(200);
    const recoveredGuides = (await recoveredGuidesResp.json()) as CuratedGuideListResponse;
    expect(recoveredGuides.source).toBe('d1');
    expect(recoveredGuides.total).toBe(1);
    expect(recoveredGuides.items.map((g) => g.id)).toEqual(['fresh-guide']);

    await ctx.flush();
  });

  it('excludes editorial seed JSON files from the bundled Worker and keeps editorialRevision in sync', async () => {
    expect(editorialRevision).toBe(readEditorialRevisionFromDisk(process.cwd()));
    expect(editorialRevision).toMatch(/^[0-9a-z]+$/);

    const result = await build({
      entryPoints: [join(process.cwd(), 'worker/index.ts')],
      bundle: true,
      format: 'esm',
      platform: 'browser',
      conditions: ['workerd', 'worker', 'browser'],
      minify: true,
      metafile: true,
      write: false,
    });

    const inputPaths = Object.keys(result.metafile.inputs);
    expect(inputPaths.some((p) => p.endsWith('catalog/works/playlists.json'))).toBe(false);
    expect(inputPaths.some((p) => p.endsWith('catalog/works/sets.json'))).toBe(false);
    expect(inputPaths.some((p) => p.endsWith('catalog/works/guides.json'))).toBe(false);
    expect(inputPaths.some((p) => p.endsWith('catalog/editorialRevision.ts'))).toBe(true);
    expect(result.outputFiles[0].contents.byteLength).toBeLessThan(650_000);
  });
});
