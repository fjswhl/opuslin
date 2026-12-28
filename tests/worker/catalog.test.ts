import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { gzipSync } from 'node:zlib';
import { beforeEach, describe, expect, it } from 'vitest';
import { CURATED_PLAYLISTS } from '../../catalog/curatedPlaylists';
import {
  computeScoreBigrams,
  computeScoreFacets,
  computeScoreSearchText,
  scoreIndexSql,
} from '../../catalog/discoveryIndex.mjs';
import { goals, scoreFilter, type Row } from '../../catalog/filterScores';
import { dimensions, type Selections } from '../../catalog/discovery';
import { storageKey } from '../../catalog/objects.mjs';
import studyData from '../../catalog/studies.json';
import { catalogApi } from '../../worker/catalog';
import {
  buildDiscoveryQueries,
  discoverPage,
  MAX_BIGRAM_JOINS,
  MAX_SEARCH_TERMS,
} from '../../worker/discovery';
import { createCatalogD1, createExecutionContext, createMemoryR2 } from '../helpers/cloudflare';
import { clearWorkerCache } from '../setup/worker';

function indexAllScores(rawDb: ReturnType<typeof createCatalogD1>['rawDb']) {
  const rows = rawDb
    .prepare(
      'SELECT number, id, composer, collection, metadata FROM catalog_scores ORDER BY number',
    )
    .all() as Array<{
    number: number;
    id: string;
    composer: string;
    collection: string;
    metadata: string;
  }>;
  const deleteFacets = rawDb.prepare('DELETE FROM catalog_score_facets WHERE number = ?');
  const insertFacet = rawDb.prepare(
    'INSERT OR IGNORE INTO catalog_score_facets(dimension, value, number) VALUES (?, ?, ?)',
  );
  const deleteBigrams = rawDb.prepare('DELETE FROM catalog_score_search_bigrams WHERE number = ?');
  const insertBigram = rawDb.prepare(
    'INSERT OR IGNORE INTO catalog_score_search_bigrams(bigram, number) VALUES (?, ?)',
  );
  const upsertSearch = rawDb.prepare(
    `INSERT INTO catalog_score_search(number, id, search_text) VALUES (?, ?, ?)
     ON CONFLICT(number) DO UPDATE SET id = excluded.id, search_text = excluded.search_text
     WHERE id <> excluded.id OR search_text <> excluded.search_text`,
  );
  rawDb.exec('BEGIN');
  try {
    for (const row of rows) {
      deleteFacets.run(row.number);
      for (const [dim, val] of computeScoreFacets(row)) {
        insertFacet.run(dim, val, row.number);
      }
      const searchText = computeScoreSearchText(row);
      deleteBigrams.run(row.number);
      for (const bigram of computeScoreBigrams(searchText)) {
        insertBigram.run(bigram, row.number);
      }
      upsertSearch.run(row.number, row.id, searchText);
    }
    rawDb.exec('COMMIT');
  } catch (error) {
    rawDb.exec('ROLLBACK');
    throw error;
  }
}

function instrumentRowsRead(db: D1Database) {
  let rowsRead = 0;
  const unwrapped = new WeakMap<D1PreparedStatement, D1PreparedStatement>();
  const wrapStmt = (stmt: D1PreparedStatement): D1PreparedStatement => {
    const wrappedStmt: D1PreparedStatement = {
      bind(...values: unknown[]) {
        return wrapStmt(stmt.bind(...values));
      },
      async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
        const result = colName !== undefined ? await stmt.first<T>(colName) : await stmt.first<T>();
        if (result !== null) rowsRead += 1;
        return result;
      },
      async run<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        const res = await stmt.run<T>();
        rowsRead += res.meta?.rows_read ?? 0;
        return res;
      },
      async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
        const res = await stmt.all<T>();
        rowsRead += res.meta?.rows_read ?? 0;
        return res;
      },
      async raw<T = unknown[]>(options?: { columnNames?: boolean }): Promise<T[]> {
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
      return wrapStmt(db.prepare(query));
    },
    async batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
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
    },
    get rowsRead() {
      return rowsRead;
    },
  };
}

function percentile(values: number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

describe('worker/catalog & discovery (SQLite D1 + R2 integration)', () => {
  let catalogDb: ReturnType<typeof createCatalogD1>;
  let bigFiles: ReturnType<typeof createMemoryR2>;

  const hashLy = 'a'.repeat(64);
  const hashMid = 'b'.repeat(64);
  const lyObjectName = `${hashLy}.ly`;
  const midObjectName = `${hashMid}.mid`;

  beforeEach(async () => {
    catalogDb = createCatalogD1();
    bigFiles = createMemoryR2();

    // Insert files and scores; real SQLite triggers populate catalog_composers,
    // catalog_collections, and catalog_total automatically.
    catalogDb.rawDb
      .prepare(
        'INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)',
      )
      .run('bach/prelude1.ly', lyObjectName, 64, 48);
    catalogDb.rawDb
      .prepare(
        'INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)',
      )
      .run('chopin/nocturne_op9_2.mid', midObjectName, 32, 32);

    catalogDb.rawDb
      .prepare(
        'INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)',
      )
      .run(
        1,
        'bach_wtc1_prelude1',
        'Bach',
        'bach/prelude1.ly',
        JSON.stringify({
          name: 'Prelude in C major, BWV 846',
          title: '平均律第一首前奏曲',
          collection: '平均律钢琴曲集 I',
        }),
      );
    catalogDb.rawDb
      .prepare(
        'INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)',
      )
      .run(
        2,
        'chopin_op9_2',
        'Chopin',
        'chopin/nocturne_op9_2.mid',
        JSON.stringify({
          name: 'Nocturne in E-flat major, Op. 9 No. 2',
          title: '降E大调夜曲',
          collection: '夜曲 · Op. 9',
        }),
      );
    indexAllScores(catalogDb.rawDb);

    // Store gzipped LilyPond object under its content-addressed R2 key
    const lyText = '\\score { { c4 d e f } }';
    await bigFiles.put(storageKey(lyObjectName), gzipSync(Buffer.from(lyText, 'utf8')));
    await bigFiles.put(storageKey(midObjectName), new Uint8Array([0x4d, 0x54, 0x68, 0x64]));
  });

  it('serves composers, collections, score lists, single score detail, and query validation', async () => {
    const env = { CATALOG: catalogDb, BIG_FILES: bigFiles };
    const ctx = createExecutionContext();

    // Method guard
    const postResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/composers', { method: 'POST' }),
      env,
      ctx,
    );
    expect(postResp.status).toBe(405);

    // Composers list with trigger-maintained totals and tightened edge cache
    const composersResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/composers'),
      env,
      ctx,
    );
    expect(composersResp.status).toBe(200);
    expect(composersResp.headers.get('cache-control')).toContain('s-maxage=300');
    const composersBody = (await composersResp.json()) as {
      items: { composer: string; pieces: number }[];
      next: string | null;
      total: number;
    };
    expect(composersBody.total).toBe(2);
    expect(composersBody.items).toEqual([
      { composer: 'Bach', pieces: 1 },
      { composer: 'Chopin', pieces: 1 },
    ]);

    // Second hit reuses the per-D1 isolate memory cache without extra D1 reads
    const composersCached = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/composers'),
      env,
      ctx,
    );
    expect(composersCached.status).toBe(200);
    expect(await composersCached.json()).toEqual(composersBody);

    // Collections by composer
    const colResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/collections?composer=Bach'),
      env,
      ctx,
    );
    expect(colResp.status).toBe(200);
    expect(await colResp.json()).toEqual({
      items: [{ collection: '平均律钢琴曲集 I', pieces: 1 }],
      next: null,
    });

    // Scores filtered by composer and paginated
    const scoresResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/scores?composer=Chopin&limit=10'),
      env,
      ctx,
    );
    expect(scoresResp.status).toBe(200);
    const scoresBody = (await scoresResp.json()) as {
      items: { id: string; url: string }[];
      next: number | null;
    };
    expect(scoresBody.items).toHaveLength(1);
    expect(scoresBody.items[0].id).toBe('chopin_op9_2');
    expect(scoresBody.items[0].url).toBe(`/api/catalog/files/${midObjectName}`);

    // Search discovery query
    const searchResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/scores?q=BWV+846'),
      env,
      ctx,
    );
    expect(searchResp.status).toBe(200);
    const searchBody = (await searchResp.json()) as { items: { id: string }[]; total: number };
    expect(searchBody.total).toBe(1);
    expect(searchBody.items[0].id).toBe('bach_wtc1_prelude1');

    // Single score lookup & missing score 404
    const single = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/scores/chopin_op9_2'),
      env,
      ctx,
    );
    expect(single.status).toBe(200);
    expect(((await single.json()) as { composer: string }).composer).toBe('Chopin');

    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/scores/nonexistent'), env, ctx))
        .status,
    ).toBe(404);

    // Invalid limit (> 64) or invalid view -> 400
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/scores?limit=999'), env, ctx))
        .status,
    ).toBe(400);
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/scores?view=bogus'), env, ctx))
        .status,
    ).toBe(400);

    await ctx.flush();
  });

  it('redirects /presets/* to content-addressed files, decompresses gzipped scores, and handles ETag 304', async () => {
    const env = { CATALOG: catalogDb, BIG_FILES: bigFiles };
    const ctx = createExecutionContext();

    const presetRedirect = await catalogApi(
      new Request('https://opuslin.uk/presets/bach/prelude1.ly'),
      env,
      ctx,
    );
    expect(presetRedirect.status).toBe(302);
    expect(presetRedirect.headers.get('location')).toBe(`/api/catalog/files/${lyObjectName}`);

    // Fetch content-addressed file -> decompressed transparently with sandbox CSP + immutable cache
    const fileResp = await catalogApi(
      new Request(`https://opuslin.uk/api/catalog/files/${lyObjectName}`),
      env,
      ctx,
    );
    expect(fileResp.status).toBe(200);
    expect(fileResp.headers.get('content-security-policy')).toBe("sandbox; default-src 'none'");
    expect(fileResp.headers.get('cache-control')).toContain('immutable');
    expect(fileResp.headers.get('etag')).toBe(`"${hashLy}"`);
    expect(await fileResp.text()).toBe('\\score { { c4 d e f } }');

    await ctx.flush();

    // Conditional If-None-Match returns 304 with empty body
    const notModified = await catalogApi(
      new Request(`https://opuslin.uk/api/catalog/files/${lyObjectName}`, {
        headers: { 'If-None-Match': `"${hashLy}"` },
      }),
      env,
      ctx,
    );
    expect(notModified.status).toBe(304);
    expect(notModified.body).toBeNull();

    // Reject disallowed file extensions / malformed hashes
    expect(
      (
        await catalogApi(
          new Request(`https://opuslin.uk/api/catalog/files/${hashLy}.html`),
          env,
          ctx,
        )
      ).status,
    ).toBe(404);
  });

  it('serves curated playlists from D1 with filtering, search, related items, and admin draft/trigger support', async () => {
    const env = { CATALOG: catalogDb, BIG_FILES: bigFiles };
    const ctx = createExecutionContext();

    // 1. Seeded D1 list returns all 64 published playlists with live category counts and 5m edge cache
    const expectedTotal = CURATED_PLAYLISTS.length;
    const expectedFeatured = CURATED_PLAYLISTS.filter((p) => p.featured).length;
    const expectedMood = CURATED_PLAYLISTS.filter((p) => p.category === 'mood').length;
    expect(expectedTotal).toBe(64);
    expect(expectedFeatured).toBe(6);
    expect(expectedMood).toBe(16);

    const listResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists'),
      env,
      ctx,
    );
    expect(listResp.status).toBe(200);
    expect(listResp.headers.get('cache-control')).toContain('max-age=0');
    expect(listResp.headers.get('cache-control')).toContain('s-maxage=60');
    const listBody = (await listResp.json()) as {
      items: {
        id: string;
        category: string;
        featured: boolean;
        i18n: Record<string, { title?: string }>;
      }[];
      total: number;
      filteredTotal: number;
      categories: { id: string; count: number }[];
      uniqueTracks: number;
      source: 'd1' | 'seed';
    };
    expect(listBody.source).toBe('d1');
    expect(listBody.total).toBe(expectedTotal);
    expect(listBody.filteredTotal).toBe(expectedTotal);
    expect(listBody.items).toHaveLength(expectedTotal);
    expect(listBody.uniqueTracks).toBeGreaterThanOrEqual(950);
    expect(listBody.categories).toEqual([
      { id: 'essentials', count: 16 },
      { id: 'mood', count: 16 },
      { id: 'style', count: 17 },
      { id: 'learning', count: 15 },
    ]);

    // 2. Featured filter returns 6 featured items while preserving total=64
    const featuredResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists?featured=1'),
      env,
      ctx,
    );
    expect(featuredResp.status).toBe(200);
    const featuredBody = (await featuredResp.json()) as typeof listBody;
    expect(featuredBody.items).toHaveLength(expectedFeatured);
    expect(featuredBody.items.every((p) => p.featured)).toBe(true);
    expect(featuredBody.total).toBe(expectedTotal);

    // 3. Category filter and multilingual/track search (e.g., 周杰伦 -> mandopop-piano)
    const moodResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists?category=mood'),
      env,
      ctx,
    );
    expect(((await moodResp.json()) as typeof listBody).items).toHaveLength(expectedMood);

    const searchResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists?q=' + encodeURIComponent('周杰伦')),
      env,
      ctx,
    );
    const searchBody = (await searchResp.json()) as typeof listBody;
    expect(searchBody.items.map((p) => p.id)).toEqual(['mandopop-piano']);

    // 4. Single playlist detail includes ordered tracks, i18n, and 3 related playlists
    const detailResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists/midnight-sleep'),
      env,
      ctx,
    );
    expect(detailResp.status).toBe(200);
    const detail = (await detailResp.json()) as {
      id: string;
      description: string;
      i18n: Record<string, { title?: string; description?: string }>;
      tracks: { id: string; composer: string }[];
      related: { id: string }[];
    };
    expect(detail.id).toBe('midnight-sleep');
    expect(detail.tracks).toHaveLength(16);
    expect(detail.related).toHaveLength(3);
    expect(detail.related.every((r) => r.id !== 'midnight-sleep')).toBe(true);
    expect(detail.i18n.en?.title).toBe('Midnight Sleep & Nocturnes');

    // 5. Invalid params -> 400, missing slug -> 404, POST -> 405
    expect(
      (
        await catalogApi(
          new Request('https://opuslin.uk/api/catalog/playlists?featured=9'),
          env,
          ctx,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await catalogApi(
          new Request('https://opuslin.uk/api/catalog/playlists?category=BAD_CAT'),
          env,
          ctx,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await catalogApi(
          new Request('https://opuslin.uk/api/catalog/playlists/does-not-exist'),
          env,
          ctx,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await catalogApi(
          new Request('https://opuslin.uk/api/catalog/playlists', { method: 'POST' }),
          env,
          ctx,
        )
      ).status,
    ).toBe(405);

    // 6. Future admin backend mutations: draft (published=0) stays hidden, triggers update counts automatically
    const adminDb = createCatalogD1();
    adminDb.rawDb
      .prepare(
        `INSERT INTO catalog_playlists (id, category, featured, published, sort_order, accent, title, tagline, description, i18n, covers, estimated_minutes)
         VALUES ('winter-fireplace', 'mood', 1, 0, 1, '#ab3018', '冬夜壁炉', '温暖炉火旁的冬日钢琴', '专为冬夜挑选的温暖旋律', '{"en":{"title":"Winter Fireplace"}}', '[]', 25)`,
      )
      .run();
    adminDb.rawDb
      .prepare(
        `INSERT INTO catalog_playlist_tracks (playlist_id, position, score_id, composer, title_zh, title_en)
         VALUES ('winter-fireplace', 1, 'bach_wtc1_prelude1', 'Bach', 'C 大调前奏曲', 'Prelude in C Major'),
                ('winter-fireplace', 2, 'chopin_op9_2', 'Chopin', '降 E 大调夜曲', 'Nocturne Op. 9 No. 2')`,
      )
      .run();

    // Triggers maintained track_count=2, composer_count=2 automatically
    const metaRow = adminDb.rawDb
      .prepare(
        "SELECT track_count, composer_count FROM catalog_playlists WHERE id='winter-fireplace'",
      )
      .get() as { track_count: number; composer_count: number };
    expect(metaRow).toEqual({ track_count: 2, composer_count: 2 });

    // Unpublished draft returns 404 on detail
    const draftResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists/winter-fireplace'),
      { CATALOG: adminDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(draftResp.status).toBe(404);

    // Publishing makes it immediately available on a fresh read (with custom admin i18n)
    adminDb.rawDb
      .prepare("UPDATE catalog_playlists SET published=1 WHERE id='winter-fireplace'")
      .run();
    const publishedResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists/winter-fireplace'),
      { CATALOG: adminDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(publishedResp.status).toBe(200);
    const publishedDetail = (await publishedResp.json()) as {
      title: string;
      trackCount: number;
      composerCount: number;
      i18n: Record<string, { title?: string }>;
    };
    expect(publishedDetail.title).toBe('冬夜壁炉');
    expect(publishedDetail.trackCount).toBe(2);
    expect(publishedDetail.composerCount).toBe(2);
    expect(publishedDetail.i18n.en?.title).toBe('Winter Fireplace');

    await ctx.flush();
  });

  it('falls back gracefully to bundled seed playlists when D1 playlist tables are unseeded or absent', async () => {
    const emptyDb = createCatalogD1();
    emptyDb.rawDb.exec('DROP TABLE catalog_playlist_tracks; DROP TABLE catalog_playlists;');
    const ctx = createExecutionContext();

    const fallbackResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists'),
      { CATALOG: emptyDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(fallbackResp.status).toBe(200);
    const fallbackBody = (await fallbackResp.json()) as {
      source: 'd1' | 'seed';
      total: number;
      items: unknown[];
    };
    expect(fallbackBody.source).toBe('seed');
    expect(fallbackBody.total).toBe(CURATED_PLAYLISTS.length);
    expect(fallbackBody.items).toHaveLength(CURATED_PLAYLISTS.length);

    const detailResp = await catalogApi(
      new Request('https://opuslin.uk/api/catalog/playlists/classical-essentials'),
      { CATALOG: emptyDb, BIG_FILES: bigFiles },
      ctx,
    );
    expect(detailResp.status).toBe(200);
    const detail = (await detailResp.json()) as { id: string; tracks: unknown[] };
    expect(detail.id).toBe('classical-essentials');
    expect(detail.tracks).toHaveLength(20);

    await ctx.flush();
  });

  it('matches reference scoreFilter() with 100% parity across search, facets, views, composers, collections, and pagination', async () => {
    const db = createCatalogD1();
    const r2 = createMemoryR2();
    const manifest = JSON.parse(
      readFileSync(join(process.cwd(), 'catalog', 'seed', 'manifest.json'), 'utf8'),
    ) as { scores: Array<{ id: string; composer: string; file: string; [key: string]: unknown }> };

    const extraScores: Array<{
      id: string;
      composer: string;
      file: string;
      [key: string]: unknown;
    }> = [
      {
        id: 'pdmx_4889297',
        composer: 'Mendelssohn',
        file: 'mendelssohn/op19_1.mid',
        name: 'E 大调 · 流畅的行板 · Op. 19b No. 1',
        nameEn: 'E major · Andante con moto · Op. 19b No. 1',
        title: 'Songs Without Words Op. 19 No. 1',
        collection: '无词歌 · 第一册',
      },
      {
        id: 'mendelssohn_op19_2',
        composer: 'Mendelssohn',
        file: 'mendelssohn/op19_2.mid',
        name: 'A 小调 · 富有表情的行板 · Op. 19b No. 2',
        nameEn: 'A minor · Andante espressivo · Op. 19b No. 2',
        title: 'Songs Without Words Op. 19 No. 2',
        collection: '无词歌 · 第一册',
      },
      {
        id: 'imslp_mendelssohn-songs-without-words-op62-6',
        composer: 'Mendelssohn',
        file: 'mendelssohn/op62_6.mid',
        name: '春之歌 · Op. 62 No. 6',
        nameEn: 'Spring Song · Op. 62 No. 6',
        title: 'Frühlingslied, Op. 62 No. 6',
        collection: '无词歌 · 第五册',
      },
      {
        id: 'chopin_op9_2',
        composer: 'Chopin',
        file: 'chopin/nocturne_op9_2.mid',
        name: 'Nocturne in E-flat major, Op. 9 No. 2',
        title: '降E大调夜曲',
        collection: '夜曲 · Op. 9',
      },
      {
        id: 'beethoven_op110_1',
        composer: 'Beethoven',
        file: 'beethoven/op110_1.mid',
        name: 'Piano Sonata No. 31 in A-flat major, Op. 110',
        title: '第 31 号钢琴奏鸣曲 Op. 110',
        collection: '晚期钢琴奏鸣曲',
      },
      {
        id: 'scarlatti_k1',
        composer: 'Scarlatti',
        file: 'scarlatti/k1.mid',
        name: 'Sonata in D minor, K. 1',
        title: 'D 小调奏鸣曲',
        collection: '键盘奏鸣曲',
      },
      {
        id: 'dvorak_humoresque_7',
        composer: 'Dvořák',
        file: 'dvorak/op101_7.mid',
        name: 'Humoresque in G-flat major, Op. 101 No. 7',
        nameEn: 'Humoresque, Op. 101 No. 7',
        title: '幽默曲 · 钢琴改编',
        collection: '幽默曲集 · Op. 101',
      },
      {
        id: 'faure_nocturne_1',
        composer: 'Fauré',
        file: 'faure/op33_1.mid',
        name: 'Nocturne No. 1 in E-flat minor, Op. 33 No. 1',
        title: '第一号夜曲',
        collection: '夜曲全集',
      },
    ];

    const allScores = [...manifest.scores, ...extraScores];
    const insertFile = db.rawDb.prepare(
      'INSERT OR IGNORE INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)',
    );
    const insertScore = db.rawDb.prepare(
      'INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)',
    );
    db.rawDb.exec('BEGIN');
    for (let i = 0; i < allScores.length; i++) {
      const { id, composer, file, ...metadata } = allScores[i];
      const obj = `${String(i + 1).padStart(64, '0')}.mid`;
      insertFile.run(file, obj, 128, 128);
      insertScore.run(i + 1, id, composer, file, JSON.stringify(metadata));
    }
    db.rawDb.exec('COMMIT');
    indexAllScores(db.rawDb);

    // Reference implementation matching legacy worker/discovery.ts + catalog/filterScores.ts
    const referenceDiscover = (
      composer: string | null,
      collection: string | null,
      selected: Selections,
      view: string | null,
      search: string,
    ): number[] => {
      const comparisons = studyData
        .filter((s) => s.comparison && (!selected.goal || s.goals.includes(selected.goal)))
        .map((s) => s.score);
      const candidates =
        view === 'compare'
          ? new Set(comparisons)
          : view === 'practice' || selected.goal
            ? new Set(goals.keys())
            : null;
      const rows = db.rawDb
        .prepare(
          `SELECT number, id, composer, collection,
                  json_extract(metadata, '$.name') AS name,
                  json_extract(metadata, '$.title') AS title,
                  metadata
           FROM catalog_scores ORDER BY number`,
        )
        .all() as Array<{
        number: number;
        id: string;
        composer: string;
        collection: string;
        name: string;
        title: string | null;
        metadata: string;
      }>;
      const predicate = scoreFilter(selected, search);
      return rows
        .filter((r) => {
          if (composer && r.composer !== composer) return false;
          if (collection && r.collection !== collection) return false;
          if (candidates && !candidates.has(r.id)) return false;
          const meta = JSON.parse(r.metadata) as Record<string, unknown>;
          const aliases = [
            meta.displayName,
            meta.displayNameEn,
            meta.nameEn,
            meta.credit,
            meta.creditEn,
          ]
            .filter((v): v is string => typeof v === 'string' && v.length > 0)
            .join(' ');
          const row: Row = {
            number: r.number,
            id: r.id,
            composer: r.composer,
            collection: r.collection,
            name: r.name,
            title: r.title,
            aliases,
          };
          return predicate(row);
        })
        .map((r) => r.number);
    };

    const queryCases: string[] = [
      // English, CJK, accented, catalog numbers
      'q=BWV+846',
      'q=BWV846',
      'q=nocturne',
      'q=clair+de+lune',
      'q=' + encodeURIComponent('月光'),
      'q=' + encodeURIComponent('降e大调夜曲'),
      'q=' + encodeURIComponent('平均律'),
      'q=dvorak',
      'q=faure',
      'q=' + encodeURIComponent('étude'),
      'q=etude',
      'q=Op.+9+No.+2',
      'q=K.+545',
      'q=Opuslin',
      'q=' + encodeURIComponent('谱林'),
      // 1-2 character terms
      'q=c',
      'q=bw',
      'q=op+9',
      'q=op+28',
      'q=' + encodeURIComponent('肖邦'),
      'q=' + encodeURIComponent('肖邦 c'),
      'q=' + encodeURIComponent('夜曲'),
      'q=' + encodeURIComponent('巴赫'),
      // Punctuation / FTS5 operators as literals
      'q=...',
      'q=not',
      'q=and',
      // Mendelssohn Songs Without Words
      'q=Op.+19',
      'q=Op.+19+No.+1',
      'q=MWV+U+86',
      'q=MWV+U+161',
      'q=MWV+U+999',
      'q=' + encodeURIComponent('无词歌第一册'),
      'q=' + encodeURIComponent('无词歌第1首'),
      'q=' + encodeURIComponent('春之歌'),
      'q=Songs+Without+Words',
      // All 8 facet dimensions
      'period=baroque',
      'period=classical',
      'period=romantic',
      'period=modern',
      'genre=nocturne',
      'genre=prelude',
      'genre=sonata',
      'genre=waltz',
      'genre=song',
      'goal=harmony',
      'goal=pulse',
      'level=intro',
      'level=intermediate',
      'level=advanced',
      'level=unknown',
      'duration=short',
      'duration=medium',
      'duration=unknown',
      'meter=4/4',
      'meter=3/4',
      'meter=unknown',
      'key=major',
      'key=minor',
      'key=C-major',
      'key=unknown',
      'setting=piano',
      'setting=arranged',
      'setting=unknown',
      // Views & view+goal interaction
      'view=compare',
      'view=practice',
      'view=compare&goal=harmony',
      'view=compare&goal=pulse',
      'view=practice&goal=voices',
      // Multi-facet & composer/collection combinations
      'genre=nocturne&period=romantic',
      'level=intro&duration=short',
      'composer=Bach&genre=prelude',
      'composer=Bach&collection=' + encodeURIComponent('平均律钢琴曲集 I') + '&genre=prelude',
      'composer=Opuslin&level=intro',
      'period=romantic&q=nocturne',
      'period=baroque&q=' + encodeURIComponent('巴赫'),
      'genre=nocturne&q=' + encodeURIComponent('夜曲'),
      'composer=Mendelssohn&q=Op.+19+No.+1',
    ];

    const env = { CATALOG: db, BIG_FILES: r2 };
    const ctx = createExecutionContext();

    for (const qs of queryCases) {
      const url = new URL(`https://opuslin.uk/api/catalog/scores?${qs}&limit=3`);
      const requestedComposer = url.searchParams.get('composer');
      const composer = requestedComposer === 'Opuslin' ? 'Pianora' : requestedComposer;
      const collection = url.searchParams.get('collection');
      const view = url.searchParams.get('view');
      const search = url.searchParams.get('q')?.trim() ?? '';
      const selected: Selections = {};
      for (const dim of dimensions) {
        const val = url.searchParams.get(dim);
        if (val !== null) selected[dim] = val;
      }

      const expectedNumbers = referenceDiscover(composer, collection, selected, view, search);

      // Walk all pages using `after` cursor and assert exact items, next, and total
      let after = 0;
      const collectedNumbers: number[] = [];
      while (true) {
        const pageUrl = new URL(
          `https://opuslin.uk/api/catalog/scores?${qs}&limit=3&after=${after}`,
        );
        const resp = await catalogApi(new Request(pageUrl.toString()), env, ctx);
        expect(resp.status, `query=${qs} after=${after}`).toBe(200);
        const body = (await resp.json()) as {
          items: Array<{ number: number; id: string }>;
          next: number | null;
          total: number;
        };

        const expectedSlice = expectedNumbers.filter((n) => n > after);
        const expectedPage = expectedSlice.slice(0, 3);
        const expectedNext = expectedSlice.length > 3 ? expectedPage[2] : null;

        expect(body.total, `total mismatch for ${qs}`).toBe(expectedNumbers.length);
        expect(
          body.items.map((item) => item.number),
          `items mismatch for ${qs} after=${after}`,
        ).toEqual(expectedPage);
        expect(body.next, `next cursor mismatch for ${qs} after=${after}`).toBe(expectedNext);

        collectedNumbers.push(...body.items.map((item) => item.number));
        if (body.next === null) break;
        after = body.next;
      }

      expect(collectedNumbers, `full paginated set mismatch for ${qs}`).toEqual(expectedNumbers);
    }

    await ctx.flush();
  });

  it('extracts token-bounded bigrams, emits valid scoreIndexSql, and cleans up bigrams on score delete', () => {
    expect(computeScoreBigrams('op 28 肖邦夜曲 c')).toEqual(['op', '28', '肖邦', '邦夜', '夜曲']);

    const db = createCatalogD1();
    db.rawDb
      .prepare(
        'INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)',
      )
      .run('chopin/op28_4.ly', lyObjectName, 64, 48);
    db.rawDb
      .prepare(
        'INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)',
      )
      .run(
        7,
        'chopin_op28_4',
        'Chopin',
        'chopin/op28_4.ly',
        JSON.stringify({ name: 'Prelude Op. 28 No. 4', collection: '24 首前奏曲' }),
      );

    // Populate via id-based scoreIndexSql (import path)
    const byIdSql = scoreIndexSql({
      id: 'chopin_op28_4',
      composer: 'Chopin',
      metadata: { name: 'Prelude Op. 28 No. 4', collection: '24 首前奏曲' },
    });
    for (const stmt of byIdSql) db.rawDb.exec(stmt);

    const indexedBigrams = (
      db.rawDb
        .prepare('SELECT bigram FROM catalog_score_search_bigrams WHERE number = 7 ORDER BY bigram')
        .all() as Array<{ bigram: string }>
    ).map((r) => r.bigram);
    expect(indexedBigrams).toContain('肖邦');
    expect(indexedBigrams).toContain('op');
    expect(indexedBigrams).toContain('28');

    // Re-populate via number-based scoreIndexSql (reindex path)
    const byNumberSql = scoreIndexSql({
      number: 7,
      id: 'chopin_op28_4',
      composer: 'Chopin',
      collection: '24 首前奏曲',
      metadata: JSON.stringify({ name: 'Prelude Op. 28 No. 4', collection: '24 首前奏曲' }),
    });
    for (const stmt of byNumberSql) db.rawDb.exec(stmt);

    // Deleting the score should remove bigram rows via BEFORE DELETE trigger without FK errors
    db.rawDb.prepare('DELETE FROM catalog_scores WHERE number = 7').run();
    const remaining = db.rawDb
      .prepare('SELECT COUNT(*) AS count FROM catalog_score_search_bigrams WHERE number = 7')
      .get() as { count: number };
    expect(remaining.count).toBe(0);
  });

  it('uses index lookups on catalog_score_facets, catalog_score_search_fts, and catalog_score_search_bigrams without full scans', () => {
    const db = createCatalogD1();
    db.rawDb
      .prepare(
        'INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)',
      )
      .run('bach/prelude1.ly', lyObjectName, 64, 48);
    db.rawDb
      .prepare(
        'INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)',
      )
      .run(
        1,
        'bach_wtc1_prelude1',
        'Bach',
        'bach/prelude1.ly',
        JSON.stringify({ name: 'Prelude in C major, BWV 846', collection: '平均律钢琴曲集 I' }),
      );
    indexAllScores(db.rawDb);

    const explainCases: Array<{
      label: string;
      params: Parameters<typeof buildDiscoveryQueries>[0];
      expectedIndex:
        | 'catalog_score_facets'
        | 'catalog_score_search_fts'
        | 'catalog_score_search_bigrams';
      expectNoTempBTree?: boolean;
      expectFtsRowidPushdown?: boolean;
    }> = [
      {
        label: 'genre=nocturne',
        params: {
          composer: null,
          collection: null,
          selected: { genre: 'nocturne' },
          view: null,
          search: '',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_facets',
      },
      {
        label: 'level=intro',
        params: {
          composer: null,
          collection: null,
          selected: { level: 'intro' },
          view: null,
          search: '',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_facets',
      },
      {
        label: 'duration=short',
        params: {
          composer: null,
          collection: null,
          selected: { duration: 'short' },
          view: null,
          search: '',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_facets',
      },
      {
        label: 'multi-facet genre+period+duration',
        params: {
          composer: null,
          collection: null,
          selected: { genre: 'nocturne', period: 'romantic', duration: 'short' },
          view: null,
          search: '',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_facets',
      },
      {
        label: '3+ char search BWV 846',
        params: {
          composer: null,
          collection: null,
          selected: {},
          view: null,
          search: 'BWV 846',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_fts',
        expectNoTempBTree: true,
        expectFtsRowidPushdown: true,
      },
      {
        label: '3+ char search nocturne',
        params: {
          composer: null,
          collection: null,
          selected: {},
          view: null,
          search: 'nocturne',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_fts',
        expectNoTempBTree: true,
        expectFtsRowidPushdown: true,
      },
      {
        label: '3+ char CJK search 前奏曲',
        params: {
          composer: null,
          collection: null,
          selected: {},
          view: null,
          search: '前奏曲',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_fts',
        expectNoTempBTree: true,
        expectFtsRowidPushdown: true,
      },
      {
        label: '3+ char search + facet',
        params: {
          composer: null,
          collection: null,
          selected: { genre: 'prelude' },
          view: null,
          search: 'bwv 846',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_fts',
        expectNoTempBTree: true,
      },
      {
        label: '3+ char search + composer',
        params: {
          composer: 'Bach',
          collection: null,
          selected: {},
          view: null,
          search: 'prelude',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_fts',
        expectNoTempBTree: true,
      },
      {
        label: '3+ char search + composer + collection',
        params: {
          composer: 'Bach',
          collection: '平均律钢琴曲集 I',
          selected: {},
          view: null,
          search: 'prelude',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_fts',
        expectNoTempBTree: true,
      },
      {
        label: 'Mendelssohn exact search MWV U 86',
        params: {
          composer: null,
          collection: null,
          selected: {},
          view: null,
          search: 'MWV U 86',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_fts',
      },
      {
        label: '2-char CJK composer search 肖邦',
        params: {
          composer: null,
          collection: null,
          selected: {},
          view: null,
          search: '肖邦',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_bigrams',
      },
      {
        label: '2-char CJK genre search 夜曲',
        params: {
          composer: null,
          collection: null,
          selected: {},
          view: null,
          search: '夜曲',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_bigrams',
      },
      {
        label: '2-char opus search op 28',
        params: {
          composer: null,
          collection: null,
          selected: {},
          view: null,
          search: 'op 28',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_bigrams',
      },
      {
        label: '2-char CJK composer search 巴赫',
        params: {
          composer: null,
          collection: null,
          selected: {},
          view: null,
          search: '巴赫',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_bigrams',
      },
      {
        label: '2-char + 1-char mixed search 肖邦 c',
        params: {
          composer: null,
          collection: null,
          selected: {},
          view: null,
          search: '肖邦 c',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_bigrams',
      },
      {
        label: '2-char Mode 1 Mendelssohn search Op. 19',
        params: {
          composer: null,
          collection: null,
          selected: {},
          view: null,
          search: 'Op. 19',
          after: 0,
          limit: 48,
        },
        expectedIndex: 'catalog_score_search_bigrams',
      },
    ];

    for (const {
      label,
      params,
      expectedIndex,
      expectNoTempBTree,
      expectFtsRowidPushdown,
    } of explainCases) {
      const built = buildDiscoveryQueries(params);
      expect(built, label).not.toBeNull();
      for (const [kind, sql, bindings] of [
        ['page', built!.pageSql, built!.pageBindings],
        ['count', built!.countSql, built!.countBindings],
      ] as const) {
        const planRows = db.rawDb
          .prepare(`EXPLAIN QUERY PLAN ${sql}`)
          .all(...(bindings as (string | number | null)[])) as Array<{ detail: string }>;
        const details = planRows.map((r) => r.detail).join('\n');
        expect(details, `${label} (${kind}) must not scan catalog_scores:\n${details}`).not.toMatch(
          /\bSCAN (?:catalog_scores|s\b)/,
        );
        if (expectedIndex === 'catalog_score_facets') {
          expect(
            details,
            `${label} (${kind}) should use catalog_score_facets index:\n${details}`,
          ).toMatch(/SEARCH (?:catalog_score_facets|f0) USING (?:COVERING )?PRIMARY KEY/);
        } else if (expectedIndex === 'catalog_score_search_bigrams') {
          expect(
            details,
            `${label} (${kind}) must not scan catalog_score_search:\n${details}`,
          ).not.toMatch(/\bSCAN (?:catalog_score_search|cs\b)/);
          expect(
            details,
            `${label} (${kind}) should use catalog_score_search_bigrams index:\n${details}`,
          ).toMatch(/SEARCH (?:catalog_score_search_bigrams|b\d+) USING (?:COVERING )?PRIMARY KEY/);
        } else {
          expect(
            details,
            `${label} (${kind}) should use FTS5 virtual table index:\n${details}`,
          ).toMatch(/VIRTUAL TABLE INDEX/);
        }
        if (expectNoTempBTree && kind === 'page') {
          expect(
            details,
            `${label} (${kind}) must not use temp B-tree for ORDER BY:\n${details}`,
          ).not.toMatch(/USE TEMP B-TREE FOR ORDER BY/);
        }
        if (expectFtsRowidPushdown && kind === 'page') {
          expect(
            details,
            `${label} (${kind}) should push down rowid range/order to FTS5:\n${details}`,
          ).toMatch(/VIRTUAL TABLE INDEX 64:M1>/);
        }
      }
    }
  });

  it('batches page and count reads into a single db.batch call in discoverPage', async () => {
    let batchCalls = 0;
    let batchLengths: number[] = [];
    const trackedDb: D1Database = {
      prepare: catalogDb.prepare.bind(catalogDb),
      async batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
        batchCalls += 1;
        batchLengths.push(statements.length);
        return catalogDb.batch<T>(statements);
      },
      exec: catalogDb.exec.bind(catalogDb),
      dump: catalogDb.dump.bind(catalogDb),
      withSession: catalogDb.withSession.bind(catalogDb),
    };

    const result = await discoverPage(trackedDb, {
      composer: null,
      collection: null,
      selected: {},
      view: null,
      search: 'BWV 846',
      after: 0,
      limit: 48,
    });

    expect(batchCalls).toBe(1);
    expect(batchLengths).toEqual([2]);
    expect(result.rows.map((r) => r.id)).toEqual(['bach_wtc1_prelude1']);
    expect(result.next).toBeNull();
    expect(result.total).toBe(1);

    // Empty count result should safely default total to 0
    const emptyCountDb: D1Database = {
      prepare: catalogDb.prepare.bind(catalogDb),
      async batch<T = unknown>(): Promise<D1Result<T>[]> {
        return [
          {
            results: [],
            success: true,
            meta: {
              duration: 0,
              size_after: 0,
              rows_read: 0,
              rows_written: 0,
              last_row_id: 0,
              changed_db: false,
              changes: 0,
            },
          },
          {
            results: [],
            success: true,
            meta: {
              duration: 0,
              size_after: 0,
              rows_read: 0,
              rows_written: 0,
              last_row_id: 0,
              changed_db: false,
              changes: 0,
            },
          },
        ];
      },
      exec: catalogDb.exec.bind(catalogDb),
      dump: catalogDb.dump.bind(catalogDb),
      withSession: catalogDb.withSession.bind(catalogDb),
    };

    const emptyResult = await discoverPage(emptyCountDb, {
      composer: null,
      collection: null,
      selected: {},
      view: null,
      search: 'BWV 846',
      after: 0,
      limit: 48,
    });
    expect(emptyResult).toEqual({ rows: [], next: null, total: 0 });
  });

  it('bounds D1 rows_read and improves latency over full-table scan on a 3,810-row catalog benchmark', async () => {
    const TOTAL_SCORES = 3810;
    const db = createCatalogD1();
    const r2 = createMemoryR2();

    const composers = [
      'Bach',
      'Chopin',
      'Beethoven',
      'Mozart',
      'Debussy',
      'Schumann',
      'Liszt',
      'Brahms',
      'Schubert',
      'Tchaikovsky',
      'Mendelssohn',
      'Scarlatti',
    ];
    const forms = [
      { zh: '前奏曲', en: 'Prelude', col: '前奏曲集' },
      { zh: '奏鸣曲', en: 'Sonata', col: '钢琴奏鸣曲' },
      { zh: '练习曲', en: 'Etude', col: '音乐会练习曲' },
      { zh: '圆舞曲', en: 'Waltz', col: '圆舞曲集' },
      { zh: '组曲', en: 'Suite', col: '键盘组曲' },
      { zh: '幻想曲', en: 'Fantasy', col: '幻想曲集' },
    ];

    const insertFile = db.rawDb.prepare(
      'INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)',
    );
    const insertScore = db.rawDb.prepare(
      'INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)',
    );

    db.rawDb.exec('BEGIN');
    // Seed a handful of known IDs with facts/levels/studies first
    const knownSeeds = [
      {
        id: 'short_etude',
        composer: 'Pianora',
        name: '4 小节快速体验片段',
        title: 'Lune Miniature',
        collection: '原创钢琴小品',
      },
      {
        id: 'burgmuller_op100_3',
        composer: 'Burgmüller',
        name: '牧歌 Op. 100 No. 3',
        title: 'La Pastorale',
        collection: '25 首简易进阶练习曲 · Op. 100',
      },
      {
        id: 'burgmuller_op100_5',
        composer: 'Burgmüller',
        name: '天真 Op. 100 No. 5',
        title: 'Innocence',
        collection: '25 首简易进阶练习曲 · Op. 100',
      },
      {
        id: 'bach_wtc1_prelude1',
        composer: 'Bach',
        name: 'Prelude in C major, BWV 846',
        title: '平均律第一首前奏曲',
        collection: '平均律钢琴曲集 I',
      },
    ];
    for (let i = 0; i < knownSeeds.length; i++) {
      const s = knownSeeds[i];
      const file = `seed/${s.id}.mid`;
      insertFile.run(file, `${String(i + 1).padStart(64, '0')}.mid`, 64, 64);
      insertScore.run(
        i + 1,
        s.id,
        s.composer,
        file,
        JSON.stringify({ name: s.name, title: s.title, collection: s.collection }),
      );
    }

    for (let n = knownSeeds.length + 1; n <= TOTAL_SCORES; n++) {
      const isNocturne = n % 60 === 0; // ~63 nocturnes across 3,810 rows
      const composer = isNocturne ? 'Chopin' : composers[n % composers.length];
      const form = isNocturne
        ? { zh: '夜曲', en: 'Nocturne', col: '夜曲全集' }
        : forms[n % forms.length];
      const id = `bench_score_${n}`;
      const file = `bench/${id}.mid`;
      insertFile.run(file, `${String(n).padStart(64, '0')}.mid`, 64, 64);
      insertScore.run(
        n,
        id,
        composer,
        file,
        JSON.stringify({
          name: `${form.en} No. ${n} in C major, Op. ${(n % 120) + 1}`,
          title: `${form.zh} 第 ${n} 首`,
          collection: form.col,
          nameEn: `${composer} ${form.en} No. ${n}`,
        }),
      );
    }
    db.rawDb.exec('COMMIT');
    indexAllScores(db.rawDb);

    // Legacy baseline implementation (full catalog_scores scan + JS scoreFilter + json_each page query)
    const runLegacyDiscover = async (
      d1: D1Database,
      selected: Selections,
      search: string,
      after: number,
      limit: number,
    ) => {
      const aliases = search
        ? ",json_extract(metadata, '$.displayName', '$.displayNameEn', '$.nameEn', '$.credit', '$.creditEn') AS aliases"
        : '';
      const { results } = await d1
        .prepare(
          `SELECT number,id,composer,collection,json_extract(metadata,'$.name') AS name,
                  json_extract(metadata,'$.title') AS title${aliases} FROM catalog_scores`,
        )
        .all<Row>();
      const numbers = results.filter(scoreFilter(selected, search)).map((r) => r.number);
      const page = numbers
        .filter((n) => n > after)
        .sort((a, b) => a - b)
        .slice(0, limit + 1);
      const items = page.length
        ? (
            await d1
              .prepare(
                `SELECT s.number,s.id,s.composer,s.collection,s.file,s.metadata,f.object_name
                 FROM catalog_scores s JOIN catalog_files f ON f.path=s.file
                 WHERE s.number IN (SELECT value FROM json_each(?)) ORDER BY s.number`,
              )
              .bind(JSON.stringify(page.slice(0, limit)))
              .all<{ number: number; id: string }>()
          ).results
        : [];
      return {
        ids: items.map((i) => i.id),
        next: page.length > limit ? page[limit - 1] : null,
        total: numbers.length,
      };
    };

    const scenarios: Array<{
      name: string;
      url: string;
      selected: Selections;
      search: string;
      after: number;
      limit: number;
    }> = [
      {
        name: 'theme:genre=nocturne',
        url: 'https://opuslin.uk/api/catalog/scores?genre=nocturne&limit=48',
        selected: { genre: 'nocturne' },
        search: '',
        after: 0,
        limit: 48,
      },
      {
        name: 'theme:level=intro',
        url: 'https://opuslin.uk/api/catalog/scores?level=intro&limit=48',
        selected: { level: 'intro' },
        search: '',
        after: 0,
        limit: 48,
      },
      {
        name: 'theme:duration=short',
        url: 'https://opuslin.uk/api/catalog/scores?duration=short&limit=48',
        selected: { duration: 'short' },
        search: '',
        after: 0,
        limit: 48,
      },
      {
        name: 'search:BWV+846',
        url: 'https://opuslin.uk/api/catalog/scores?q=BWV+846&limit=48',
        selected: {},
        search: 'BWV 846',
        after: 0,
        limit: 48,
      },
      {
        name: 'search:nocturne',
        url: 'https://opuslin.uk/api/catalog/scores?q=nocturne&limit=48',
        selected: {},
        search: 'nocturne',
        after: 0,
        limit: 48,
      },
      {
        name: 'search:夜曲',
        url: 'https://opuslin.uk/api/catalog/scores?q=' + encodeURIComponent('夜曲') + '&limit=48',
        selected: {},
        search: '夜曲',
        after: 0,
        limit: 48,
      },
      {
        name: 'search:op+28',
        url: 'https://opuslin.uk/api/catalog/scores?q=op+28&limit=48',
        selected: {},
        search: 'op 28',
        after: 0,
        limit: 48,
      },
      {
        name: 'paginated:genre=nocturne&after=1500',
        url: 'https://opuslin.uk/api/catalog/scores?genre=nocturne&after=1500&limit=48',
        selected: { genre: 'nocturne' },
        search: '',
        after: 1500,
        limit: 48,
      },
    ];

    const ITERATIONS = 7;
    const summary: Array<{
      scenario: string;
      baselineRowsRead: number;
      postFixRowsRead: number;
      baselineP50Ms: number;
      postFixP50Ms: number;
      baselineP95Ms: number;
      postFixP95Ms: number;
    }> = [];

    for (const sc of scenarios) {
      const baselineLatencies: number[] = [];
      const postFixLatencies: number[] = [];
      let baselineRowsRead = 0;
      let postFixRowsRead = 0;

      for (let i = 0; i < ITERATIONS; i++) {
        // Fresh wrapper per iteration to bypass isolateCatalogCache (measuring uncached path)
        const baseMeter = instrumentRowsRead(db);
        const t0 = performance.now();
        const baseRes = await runLegacyDiscover(
          baseMeter.db,
          sc.selected,
          sc.search,
          sc.after,
          sc.limit,
        );
        baselineLatencies.push(performance.now() - t0);
        baselineRowsRead = baseMeter.rowsRead;

        // Clear both isolate cache (fresh D1 wrapper) and edge cache (clearWorkerCache)
        // so every iteration measures a true uncached catalogApi() request.
        clearWorkerCache();
        const postMeter = instrumentRowsRead(db);
        const ctx = createExecutionContext();
        const t1 = performance.now();
        const resp = await catalogApi(
          new Request(sc.url),
          { CATALOG: postMeter.db, BIG_FILES: r2 },
          ctx,
        );
        const body = (await resp.json()) as {
          items: Array<{ id: string }>;
          next: number | null;
          total: number;
        };
        postFixLatencies.push(performance.now() - t1);
        postFixRowsRead = postMeter.rowsRead;
        await ctx.flush();

        // Exact payload parity on 3,810-row catalog
        expect(resp.status).toBe(200);
        expect(
          body.items.map((item) => item.id),
          `${sc.name} items mismatch`,
        ).toEqual(baseRes.ids);
        expect(body.next, `${sc.name} next mismatch`).toBe(baseRes.next);
        expect(body.total, `${sc.name} total mismatch`).toBe(baseRes.total);
      }

      // Row-read regression guard: never full-table scan (3,810 rows); stay bounded to page slice + count
      expect(
        baselineRowsRead,
        `${sc.name} baseline should scan full 3,810 rows`,
      ).toBeGreaterThanOrEqual(TOTAL_SCORES);
      expect(
        postFixRowsRead,
        `${sc.name} post-fix must actually execute uncached D1 queries`,
      ).toBeGreaterThan(0);
      expect(
        postFixRowsRead,
        `${sc.name} post-fix rows_read must stay bounded`,
      ).toBeLessThanOrEqual(sc.limit + 2);

      summary.push({
        scenario: sc.name,
        baselineRowsRead,
        postFixRowsRead,
        baselineP50Ms: Number(percentile(baselineLatencies, 50).toFixed(2)),
        postFixP50Ms: Number(percentile(postFixLatencies, 50).toFixed(2)),
        baselineP95Ms: Number(percentile(baselineLatencies, 95).toFixed(2)),
        postFixP95Ms: Number(percentile(postFixLatencies, 95).toFixed(2)),
      });
    }

    // Confirm measurable latency improvement across uncached benchmark scenarios
    for (const row of summary) {
      expect(row.postFixP50Ms, `${row.scenario} p50 latency should improve`).toBeLessThan(
        row.baselineP50Ms,
      );
    }

    console.info('[catalog-discovery-benchmark]', JSON.stringify(summary));
  }, 15_000);

  it('caps normalized search terms and bigram joins across Mode 1 and Mode 3 while preserving exact matching', async () => {
    const env = { CATALOG: catalogDb, BIG_FILES: bigFiles };
    const ctx = createExecutionContext();

    const allFacets: Selections = {
      period: 'baroque',
      genre: 'prelude',
      goal: 'pulse',
      level: 'intro',
      duration: 'short',
      meter: '4/4',
      key: 'major',
      setting: 'piano',
    };
    const allFacetsQs =
      'period=baroque&genre=prelude&goal=pulse&level=intro&duration=short&meter=4/4&key=major&setting=piano&view=practice';

    const countBigramJoins = (sql: string) =>
      (sql.match(/\bcatalog_score_search_bigrams\b/g) ?? []).length;
    const countTables = (sql: string) =>
      (sql.match(/\b(?:FROM|JOIN)\s+(?!json_each\b)/gi) ?? []).length;

    const nfkdQuery =
      'aa\u2491ab\u2492ac\u2493ad\u2494ae\u2495af\u2496ag\u2497ah\u2498ai\u2499aj\u249aak\u249b\u33c7\u33781 \u339f2 \u33a03 \u33a24 am25 an26 ao27 ap28 aq29 ar30 as31 at32 au33 av34 aw35';
    const asciiQuery =
      'aa11 ab12 ac13 ad14 ae15 af16 ag17 ah18 ai19 aj20 ak21 al22 am23 an24 ao25 ap26 aq27 ar28 as29 at30';
    const mode1OverflowQuery =
      'op ' + Array.from({ length: 32 }, (_, i) => String(10 + i)).join(' ');
    const mode1WithinLimitQuery = 'op 10 11 12 13 14 15';

    expect(nfkdQuery.length).toBeLessThanOrEqual(100);
    expect(asciiQuery.length).toBeLessThanOrEqual(100);
    expect(mode1OverflowQuery.length).toBeLessThanOrEqual(100);

    // Defense-in-depth inside buildDiscoveryQueries: even oversized direct inputs stay bounded and execute cleanly
    for (const [label, query, expectMode1] of [
      ['NFKD 53-bigram query', nfkdQuery, false],
      ['ASCII 40-bigram query', asciiQuery, false],
      ['Mode 1 songMatch 33-bigram query', mode1OverflowQuery, true],
      ['Mode 1 songMatch 7-bigram query', mode1WithinLimitQuery, true],
    ] as const) {
      const built = buildDiscoveryQueries({
        composer: 'Bach',
        collection: '平均律钢琴曲集 I',
        selected: allFacets,
        view: 'practice',
        search: query,
        after: 0,
        limit: 48,
      });
      expect(built, label).not.toBeNull();
      if (expectMode1) {
        expect(built!.pageSql, `${label} should use Mode 1 CTE`).toContain('WITH search_hits');
      }
      for (const [kind, sql, bindings] of [
        ['page', built!.pageSql, built!.pageBindings],
        ['count', built!.countSql, built!.countBindings],
      ] as const) {
        expect(countBigramJoins(sql), `${label} (${kind}) bigram joins`).toBeLessThanOrEqual(
          MAX_BIGRAM_JOINS,
        );
        expect(countTables(sql), `${label} (${kind}) table count`).toBeLessThanOrEqual(20);
        expect(bindings.length, `${label} (${kind}) bound params`).toBeLessThanOrEqual(60);
        // Must execute cleanly in SQLite without "at most 64 tables in a join" or binding errors
        expect(() =>
          catalogDb.rawDb.prepare(sql).all(...(bindings as (string | number | null)[])),
        ).not.toThrow();
      }
    }

    // Over-limit normalized term queries return HTTP 400 cleanly via catalogApi
    for (const overLimitQuery of [nfkdQuery, asciiQuery, mode1OverflowQuery]) {
      const resp = await catalogApi(
        new Request(
          `https://opuslin.uk/api/catalog/scores?q=${encodeURIComponent(overLimitQuery)}&${allFacetsQs}`,
        ),
        env,
        ctx,
      );
      expect(resp.status).toBe(400);
    }

    // Mode 1 songMatch query within MAX_SEARCH_TERMS (7 bigrams > MAX_BIGRAM_JOINS) returns HTTP 200
    const mode1OkResp = await catalogApi(
      new Request(
        `https://opuslin.uk/api/catalog/scores?q=${encodeURIComponent(mode1WithinLimitQuery)}&${allFacetsQs}`,
      ),
      env,
      ctx,
    );
    expect(mode1OkResp.status).toBe(200);

    // Repeated identical tokens are deduplicated before checking MAX_SEARCH_TERMS
    const repeatedQuery = 'bwv 846 '.repeat(12).trim();
    expect(repeatedQuery.length).toBeLessThanOrEqual(100);
    const repeatedResp = await catalogApi(
      new Request(`https://opuslin.uk/api/catalog/scores?q=${encodeURIComponent(repeatedQuery)}`),
      env,
      ctx,
    );
    expect(repeatedResp.status).toBe(200);
    const repeatedBody = (await repeatedResp.json()) as {
      items: Array<{ id: string }>;
      total: number;
    };
    expect(repeatedBody.total).toBe(1);
    expect(repeatedBody.items[0].id).toBe('bach_wtc1_prelude1');

    // Exact matching is preserved when > MAX_BIGRAM_JOINS (4) and <= MAX_SEARCH_TERMS (12) bigrams are queried
    catalogDb.rawDb
      .prepare(
        'INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)',
      )
      .run('test/six_bigrams.mid', `${'c'.repeat(64)}.mid`, 32, 32);
    catalogDb.rawDb
      .prepare(
        'INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)',
      )
      .run('test/five_bigrams.mid', `${'d'.repeat(64)}.mid`, 32, 32);
    catalogDb.rawDb
      .prepare(
        'INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)',
      )
      .run(
        10,
        'score_six_bigrams',
        'Test',
        'test/six_bigrams.mid',
        JSON.stringify({ name: 'Op 28 No 12 in la de', collection: 'Test' }),
      );
    catalogDb.rawDb
      .prepare(
        'INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)',
      )
      .run(
        11,
        'score_five_bigrams',
        'Test',
        'test/five_bigrams.mid',
        JSON.stringify({ name: 'Op 28 No 12 in la', collection: 'Test' }),
      );
    indexAllScores(catalogDb.rawDb);

    const sevenBigramQuery = 'op 28 no 12 in la de';
    const builtExact = buildDiscoveryQueries({
      composer: null,
      collection: null,
      selected: {},
      view: null,
      search: sevenBigramQuery,
      after: 0,
      limit: 48,
    });
    expect(builtExact).not.toBeNull();
    expect(countBigramJoins(builtExact!.pageSql)).toBe(MAX_BIGRAM_JOINS);
    expect((builtExact!.pageSql.match(/INSTR\(cs\.search_text,\?\)>0/g) ?? []).length).toBe(7);
    expect(MAX_SEARCH_TERMS).toBe(12);

    const exactResp = await catalogApi(
      new Request(
        `https://opuslin.uk/api/catalog/scores?q=${encodeURIComponent(sevenBigramQuery)}`,
      ),
      env,
      ctx,
    );
    expect(exactResp.status).toBe(200);
    const exactBody = (await exactResp.json()) as { items: Array<{ id: string }>; total: number };
    expect(exactBody.total).toBe(1);
    expect(exactBody.items.map((item) => item.id)).toEqual(['score_six_bigrams']);

    await ctx.flush();
  });
});
