import { describe, expect, it } from 'vitest';
import { resolveRouteSeo } from '../../worker/seo';
import { createCatalogD1 } from '../helpers/cloudflare';

describe('worker/seo route builders', () => {
  it('builds homepage site graph with publisher and WebApplication node', async () => {
    const meta = await resolveRouteSeo('/', 'en-US,en;q=0.9');
    expect(meta.canonicalPath).toBe('/');
    expect(meta.ogLocale).toBe('en_US');
    const graph = meta.ldJson?.['@graph'] as Record<string, unknown>[];
    expect(graph).toHaveLength(3);
    expect(graph[0]).toMatchObject({
      '@type': 'WebSite',
      publisher: { '@id': 'https://opuslin.uk/#organization' },
    });
    expect(graph[1]['@type']).toBe('Organization');
    expect(graph[2]).toMatchObject({
      '@type': 'WebApplication',
      '@id': 'https://opuslin.uk/#app',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    });
  });

  it('builds CollectionPage metadata across index, genre, period, and browse subroutes', async () => {
    const paths = [
      '/playlists',
      '/composers',
      '/albums',
      '/works',
      '/browse',
      '/browse/sets',
      '/browse/genre/nocturne',
      '/browse/period/romantic',
    ];
    for (const path of paths) {
      const meta = await resolveRouteSeo(path, 'en');
      expect(meta.canonicalPath, path).toBe(path);
      expect(meta.robots, path).toBeUndefined();
      expect(meta.noscriptHtml, path).toContain('<main');
      const graph = meta.ldJson?.['@graph'] as Record<string, unknown>[];
      expect(graph[0], path).toMatchObject({
        '@type': 'CollectionPage',
        url: `https://opuslin.uk${path}`,
        isPartOf: { '@id': 'https://opuslin.uk/#website' },
      });
      expect(graph[1]['@type'], path).toBe('BreadcrumbList');
    }

    const unknownEra = await resolveRouteSeo('/browse/period/unknown', 'zh-CN');
    expect(unknownEra.robots).toBe('noindex, follow');
    expect(unknownEra.ogLocale).toBe('zh_CN');
    expect(unknownEra.noscriptHtml).toContain('时期待考订作品');
  });

  it('builds WebApplication metadata for /editor, /transcribe, and /identify', async () => {
    const editor = await resolveRouteSeo('/editor', 'en');
    const editorNode = (editor.ldJson?.['@graph'] as Record<string, unknown>[])[0];
    expect(editorNode).toMatchObject({
      '@type': 'WebApplication',
      url: 'https://opuslin.uk/editor',
      isAccessibleForFree: true,
    });
    expect(editorNode).not.toHaveProperty('offers');

    for (const toolPath of ['/transcribe', '/identify']) {
      const meta = await resolveRouteSeo(toolPath, 'en');
      const node = (meta.ldJson?.['@graph'] as Record<string, unknown>[])[0];
      expect(node, toolPath).toMatchObject({
        '@type': 'WebApplication',
        url: `https://opuslin.uk${toolPath}`,
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      });
      expect(meta.noscriptHtml, toolPath).toContain('<main');
    }
  });

  it('builds MusicComposition metadata for featured and D1 /editor/:id routes', async () => {
    const featured = await resolveRouteSeo('/editor/bach_wtc1_prelude1', 'en');
    expect(featured.ogType).toBe('music.song');
    expect(featured.image).toBe('https://opuslin.uk/social/bach_wtc1_prelude1.jpg');
    const featuredNode = (featured.ldJson?.['@graph'] as Record<string, unknown>[])[0];
    expect(featuredNode).toMatchObject({
      '@type': 'MusicComposition',
      url: 'https://opuslin.uk/editor/bach_wtc1_prelude1',
      name: 'Prelude in C Major',
      identifier: 'BWV 846',
    });

    const db = createCatalogD1();
    db.rawDb
      .prepare('INSERT INTO catalog_files(path, object_name, bytes, stored_bytes) VALUES (?, ?, ?, ?)')
      .run('chopin/etude_op10_1.mid', `${'a'.repeat(64)}.mid`, 32, 32);
    db.rawDb
      .prepare('INSERT INTO catalog_scores(number, id, composer, file, metadata) VALUES (?, ?, ?, ?, ?)')
      .run(
        1,
        'custom_chopin_etude',
        'Chopin',
        'chopin/etude_op10_1.mid',
        JSON.stringify({
          title: '练习曲 Op. 10 No. 1',
          titleEn: 'Étude Op. 10 No. 1',
          collection: 'Etudes',
        }),
      );
    const d1Score = await resolveRouteSeo('/editor/custom_chopin_etude', 'en', db);
    expect(d1Score.ogType).toBe('music.song');
    expect(d1Score.image).toBe('https://opuslin.uk/social/opuslin.jpg');
    const d1Node = (d1Score.ldJson?.['@graph'] as Record<string, unknown>[])[0];
    expect(d1Node).toMatchObject({
      '@type': 'MusicComposition',
      url: 'https://opuslin.uk/editor/custom_chopin_etude',
      name: 'Étude Op. 10 No. 1',
      alternateName: '练习曲 Op. 10 No. 1',
    });
  });

  it('builds noindex, follow fallbacks for missing listen, playlist, composer, album, and work routes', async () => {
    const cases: Array<[path: string, expectedOgType: string]> = [
      ['/listen/nonexistent_score/v1/', 'website'],
      ['/playlists/nonexistent-playlist', 'website'],
      ['/composers/Unknown%20Composer', 'profile'],
      ['/albums/nonexistent-album', 'website'],
      ['/works/99999999', 'website'],
    ];

    for (const [path, expectedOgType] of cases) {
      const meta = await resolveRouteSeo(path, 'en');
      expect(meta.robots, path).toBe('noindex, follow');
      expect(meta.ogType, path).toBe(expectedOgType);
      expect(meta.canonicalPath, path).toBe(path);
      expect(meta.image, path).toBe('https://opuslin.uk/social/opuslin.jpg');
    }
  });

  it('resolves /playlists/:id from D1 and falls back to noindex when D1 is absent or throws', async () => {
    const db = createCatalogD1();
    const seeded = await resolveRouteSeo('/playlists/classical-essentials', 'en', db);
    expect(seeded.ogType).toBe('music.playlist');
    expect(seeded.robots).toBeUndefined();
    expect(seeded.canonicalPath).toBe('/playlists/classical-essentials');

    const withoutDb = await resolveRouteSeo('/playlists/classical-essentials', 'en');
    expect(withoutDb.robots).toBe('noindex, follow');
    expect(withoutDb.ogType).toBe('website');

    const failingDb = {
      prepare() {
        throw new Error('D1 unavailable');
      },
    } as unknown as D1Database;
    const onThrow = await resolveRouteSeo('/playlists/classical-essentials', 'en', failingDb);
    expect(onThrow.robots).toBe('noindex, follow');
    expect(onThrow.ogType).toBe('website');
  });
});
