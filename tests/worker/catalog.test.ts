import { gzipSync } from 'node:zlib';
import { beforeEach, describe, expect, it } from 'vitest';
import { storageKey } from '../../catalog/objects.mjs';
import { catalogApi } from '../../worker/catalog';
import { createCatalogD1, createExecutionContext, createMemoryR2 } from '../helpers/cloudflare';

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
      .prepare('INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)')
      .run('bach/prelude1.ly', lyObjectName, 64, 48);
    catalogDb.rawDb
      .prepare('INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)')
      .run('chopin/nocturne_op9_2.mid', midObjectName, 32, 32);

    catalogDb.rawDb
      .prepare('INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)')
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
      .prepare('INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)')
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

    // Composers list with trigger-maintained totals and 1h edge cache
    const composersResp = await catalogApi(new Request('https://opuslin.uk/api/catalog/composers'), env, ctx);
    expect(composersResp.status).toBe(200);
    expect(composersResp.headers.get('cache-control')).toContain('s-maxage=3600');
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
    const composersCached = await catalogApi(new Request('https://opuslin.uk/api/catalog/composers'), env, ctx);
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
    const scoresBody = (await scoresResp.json()) as { items: { id: string; url: string }[]; next: number | null };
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
    const single = await catalogApi(new Request('https://opuslin.uk/api/catalog/scores/chopin_op9_2'), env, ctx);
    expect(single.status).toBe(200);
    expect(((await single.json()) as { composer: string }).composer).toBe('Chopin');

    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/scores/nonexistent'), env, ctx)).status,
    ).toBe(404);

    // Invalid limit (> 64) or invalid view -> 400
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/scores?limit=999'), env, ctx)).status,
    ).toBe(400);
    expect(
      (await catalogApi(new Request('https://opuslin.uk/api/catalog/scores?view=bogus'), env, ctx)).status,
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
      (await catalogApi(new Request(`https://opuslin.uk/api/catalog/files/${hashLy}.html`), env, ctx)).status,
    ).toBe(404);
  });
});
