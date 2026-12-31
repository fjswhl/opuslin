import { describe, expect, it } from 'vitest';
import { BROWSE_ERA_IDS, BROWSE_GENRE_IDS } from '../../src/appRoutes';
import { SUPPORTED_LOCALES } from '../../src/i18n/catalog';
import * as seoReexports from '../../src/lib/seo';
import { buildBaseRouteSeo } from '../../src/lib/seoRuntime';
import {
  absoluteUrl,
  buildBreadcrumbLd,
  buildCollectionPageLd,
  buildMusicCompositionLd,
  buildSiteGraph,
  buildWebApplicationLd,
  CANONICAL_ORIGIN,
  DEFAULT_SOCIAL_IMAGE,
  ERA_LABELS,
  GENRE_LABELS,
  OG_LOCALES,
} from '../../src/lib/seoShared';

describe('src/lib/seoShared primitives and JSON-LD builders', () => {
  it('defines canonical origin, default social image, and preserves src/lib/seo.ts re-exports', () => {
    expect(CANONICAL_ORIGIN).toBe('https://opuslin.uk');
    expect(DEFAULT_SOCIAL_IMAGE).toBe('https://opuslin.uk/social/opuslin.jpg');
    expect(seoReexports.CANONICAL_ORIGIN).toBe(CANONICAL_ORIGIN);
    expect(seoReexports.DEFAULT_SOCIAL_IMAGE).toBe(DEFAULT_SOCIAL_IMAGE);
    expect(seoReexports.buildBreadcrumbLd).toBe(buildBreadcrumbLd);
  });

  it('covers all supported locales, browse genres, and browse eras', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(OG_LOCALES[locale]).toMatch(/^[a-z]{2}_[A-Z]{2}$/);
    }
    expect(Object.keys(GENRE_LABELS)).toHaveLength(BROWSE_GENRE_IDS.length);
    for (const gid of BROWSE_GENRE_IDS) {
      expect(GENRE_LABELS[gid]?.en.length).toBeGreaterThan(0);
      expect(GENRE_LABELS[gid]?.zh.length).toBeGreaterThan(0);
    }
    expect(Object.keys(ERA_LABELS)).toHaveLength(BROWSE_ERA_IDS.length);
    for (const pid of BROWSE_ERA_IDS) {
      expect(ERA_LABELS[pid]?.en.length).toBeGreaterThan(0);
      expect(ERA_LABELS[pid]?.zh.length).toBeGreaterThan(0);
      expect(typeof ERA_LABELS[pid]?.span).toBe('string');
    }
  });

  it('builds canonical absolute URLs and breadcrumb JSON-LD lists', () => {
    expect(absoluteUrl('/')).toBe('https://opuslin.uk/');
    expect(absoluteUrl('/browse/genre/nocturne')).toBe('https://opuslin.uk/browse/genre/nocturne');
    expect(absoluteUrl('picks')).toBe('https://opuslin.uk/picks');

    expect(
      buildBreadcrumbLd([
        ['Opuslin', '/'],
        ['Library', '/browse'],
        ['Piano Nocturnes', '/browse/genre/nocturne'],
      ]),
    ).toEqual({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Opuslin', item: 'https://opuslin.uk/' },
        { '@type': 'ListItem', position: 2, name: 'Library', item: 'https://opuslin.uk/browse' },
        {
          '@type': 'ListItem',
          position: 3,
          name: 'Piano Nocturnes',
          item: 'https://opuslin.uk/browse/genre/nocturne',
        },
      ],
    });
  });

  it('builds site JSON-LD graphs for both client and Worker parity', () => {
    const clientGraph = buildSiteGraph('Client description') as {
      '@context': string;
      '@graph': Record<string, unknown>[];
    };
    expect(clientGraph['@context']).toBe('https://schema.org');
    expect(clientGraph['@graph']).toHaveLength(2);
    expect(clientGraph['@graph'][0]).not.toHaveProperty('publisher');
    expect(clientGraph['@graph'][1]['@type']).toBe('Organization');

    const workerGraph = buildSiteGraph('Worker description', {
      includePublisher: true,
      includeWebApplication: true,
    }) as { '@context': string; '@graph': Record<string, unknown>[] };
    expect(workerGraph['@graph']).toHaveLength(3);
    expect(workerGraph['@graph'][0].publisher).toEqual({
      '@id': 'https://opuslin.uk/#organization',
    });
    expect(workerGraph['@graph'][2]).toMatchObject({
      '@type': 'WebApplication',
      '@id': 'https://opuslin.uk/#app',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      description: 'Worker description',
    });
  });

  it('builds CollectionPage, WebApplication, and MusicComposition JSON-LD nodes', () => {
    expect(
      buildCollectionPageLd({
        canonicalPath: '/playlists',
        name: 'Playlists',
        description: 'Curated playlists',
        includeWebsitePartOf: true,
      }),
    ).toEqual({
      '@type': 'CollectionPage',
      url: 'https://opuslin.uk/playlists',
      name: 'Playlists',
      description: 'Curated playlists',
      isPartOf: { '@id': 'https://opuslin.uk/#website' },
    });

    expect(
      buildWebApplicationLd({
        canonicalPath: '/transcribe',
        name: 'Transcribe',
        description: 'Audio to score',
        includeFreeOffer: true,
      }),
    ).toEqual({
      '@type': 'WebApplication',
      url: 'https://opuslin.uk/transcribe',
      name: 'Transcribe',
      description: 'Audio to score',
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Any',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    });

    expect(
      buildMusicCompositionLd({
        id: 'https://opuslin.uk/works/1458#work',
        canonicalPath: '/works/1458',
        name: 'Piano Sonata No.14',
        alternateName: '月光奏鸣曲',
        identifier: 'Op. 27 No. 2',
        musicalKey: 'C# minor',
        dateCreated: '1801',
        composer: {
          name: 'Ludwig van Beethoven',
          alternateName: '贝多芬',
          url: 'https://opuslin.uk/composers/Beethoven',
        },
        description: 'Moonlight Sonata',
      }),
    ).toEqual({
      '@type': 'MusicComposition',
      '@id': 'https://opuslin.uk/works/1458#work',
      url: 'https://opuslin.uk/works/1458',
      name: 'Piano Sonata No.14',
      alternateName: '月光奏鸣曲',
      identifier: 'Op. 27 No. 2',
      musicalKey: 'C# minor',
      dateCreated: '1801',
      composer: {
        '@type': 'Person',
        name: 'Ludwig van Beethoven',
        alternateName: '贝多芬',
        url: 'https://opuslin.uk/composers/Beethoven',
      },
      description: 'Moonlight Sonata',
    });
  });

  it('builds consistent client SEO metadata via src/lib/seoRuntime.ts', () => {
    const baseCtx = {
      locale: 'en' as const,
      record: 0,
      editorTitle: '',
      editorArtist: '',
      selectedPresetId: null,
    };

    const genreMeta = buildBaseRouteSeo({
      ...baseCtx,
      page: 'browse',
      pathname: '/browse/genre/nocturne',
    });
    expect(genreMeta.canonicalPath).toBe('/browse/genre/nocturne');
    expect(genreMeta.robots).toBeUndefined();
    expect(
      (genreMeta.ldJson?.['@graph'] as Record<string, unknown>[] | undefined)?.[0],
    ).toMatchObject({
      '@type': 'CollectionPage',
      url: 'https://opuslin.uk/browse/genre/nocturne',
    });

    const unknownEraMeta = buildBaseRouteSeo({
      ...baseCtx,
      page: 'browse',
      pathname: '/browse/period/unknown',
    });
    expect(unknownEraMeta.robots).toBe('noindex, follow');
    expect(
      (unknownEraMeta.ldJson?.['@graph'] as Record<string, unknown>[] | undefined)?.[0],
    ).toMatchObject({
      '@type': 'CollectionPage',
      url: 'https://opuslin.uk/browse/period/unknown',
    });

    const transcribeMeta = buildBaseRouteSeo({
      ...baseCtx,
      page: 'transcribe',
      pathname: '/transcribe',
    });
    expect(
      (transcribeMeta.ldJson?.['@graph'] as Record<string, unknown>[] | undefined)?.[0],
    ).toMatchObject({
      '@type': 'WebApplication',
      url: 'https://opuslin.uk/transcribe',
    });
  });
});
