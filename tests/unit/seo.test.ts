import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { buildSitemaps, HELP_HREFLANG_LINKS, xmlEscape } from '../../scripts/seo-sitemap.mjs';
import { helpPage } from '../../scripts/help.mjs';
import {
  formatMessage,
  registerLocale,
  SUPPORTED_LOCALES,
  type Dictionary,
  type Locale,
} from '../../src/i18n/catalog';
import { buildBaseRouteSeo } from '../../src/lib/seoRuntime';
import enDict from 'virtual:i18n-locale/en';
import zhTwDict from 'virtual:i18n-locale/zh-TW';
import jaDict from 'virtual:i18n-locale/ja';
import koDict from 'virtual:i18n-locale/ko';
import deDict from 'virtual:i18n-locale/de';
import frDict from 'virtual:i18n-locale/fr';

describe('SEO sitemaps, robots, and localized legal pages', () => {
  const seoIndex = JSON.parse(readFileSync('catalog/works/seo-index.json', 'utf8'));
  const albums = JSON.parse(readFileSync('catalog/works/albums.json', 'utf8')) as unknown[];
  const playlists = JSON.parse(readFileSync('catalog/works/playlists.json', 'utf8'));

  it('keeps seo-index.json album count in sync with catalog/works/albums.json', () => {
    expect(seoIndex.stats.albums).toBe(albums.length);
  });

  it('generates valid sitemap index and section sitemaps covering only indexable canonical URLs', () => {
    const files = buildSitemaps({ seoIndex, playlists, lastmod: '2026-12-24' });
    expect([...files.keys()]).toEqual([
      '/sitemap.xml',
      '/sitemaps/core.xml',
      '/sitemaps/composers.xml',
      '/sitemaps/albums.xml',
      '/sitemaps/works.xml',
    ]);

    const indexXml = files.get('/sitemap.xml')!;
    expect(indexXml).toContain(
      '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    );
    expect(indexXml).toContain('https://opuslin.uk/sitemaps/core.xml');
    expect(indexXml).toContain('https://opuslin.uk/sitemaps/composers.xml');
    expect(indexXml).toContain('https://opuslin.uk/sitemaps/albums.xml');
    expect(indexXml).toContain('https://opuslin.uk/sitemaps/works.xml');

    const coreXml = files.get('/sitemaps/core.xml')!;
    expect(coreXml).toContain('<loc>https://opuslin.uk/</loc>');
    expect(coreXml).toContain('<loc>https://opuslin.uk/picks</loc>');
    expect(coreXml).toContain('<loc>https://opuslin.uk/playlists/classical-essentials</loc>');
    expect(coreXml).toContain('<loc>https://opuslin.uk/listen/chopin_op9_2/v1/</loc>');
    expect(coreXml).toContain('<loc>https://opuslin.uk/browse/genre/nocturne</loc>');
    expect(coreXml).toContain('<loc>https://opuslin.uk/browse/period/romantic</loc>');
    expect(coreXml).toContain('<loc>https://opuslin.uk/transcribe</loc>');
    expect(coreXml).toContain('<loc>https://opuslin.uk/identify</loc>');
    expect(coreXml).toContain('hreflang="x-default" href="https://opuslin.uk/help/en/"');
    expect(coreXml).toContain('hreflang="zh-CN" href="https://opuslin.uk/help/"');

    // Non-indexable / internal / alias URLs must stay out of sitemaps
    for (const xml of files.values()) {
      expect(xml).not.toContain('/browse/period/unknown');
      expect(xml).not.toContain('<loc>https://opuslin.uk/records</loc>');
      expect(xml).not.toContain('<loc>https://opuslin.uk/profile</loc>');
      expect(xml).not.toContain('<loc>https://opuslin.uk/studio');
      expect(xml).not.toContain('<loc>https://opuslin.uk/stand');
      expect(xml).not.toContain('<loc>https://opuslin.uk/key/');
      expect(xml).not.toContain('<loc>https://opuslin.uk/listen/</loc>');
      expect(xml).not.toContain('<loc>https://opuslin.uk/library</loc>');
    }

    const composersXml = files.get('/sitemaps/composers.xml')!;
    const composerUrls = composersXml.match(/<loc>/g) ?? [];
    expect(composerUrls.length).toBe(seoIndex.stats.composers);
    expect(composersXml).toContain('https://opuslin.uk/composers/C.%20P.%20E.%20Bach');

    const albumsXml = files.get('/sitemaps/albums.xml')!;
    const albumUrls = albumsXml.match(/<loc>/g) ?? [];
    expect(albumUrls.length).toBe(Object.keys(seoIndex.albums).length);
    expect(albumsXml).toContain('https://opuslin.uk/albums/chopin-nocturnes');
    expect(albumsXml).toContain('https://opuslin.uk/albums/chopin-nocturnes-op-9');

    const worksXml = files.get('/sitemaps/works.xml')!;
    const workUrls = worksXml.match(/<loc>/g) ?? [];
    expect(workUrls.length).toBe(seoIndex.stats.playableWorks);
    expect(worksXml).toContain('https://opuslin.uk/works/1458');
  });

  it('escapes XML special characters safely', () => {
    expect(xmlEscape(`a & b <c> "d" 'e'`)).toBe('a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos;');
  });

  it('emits reciprocal hreflang links, canonical URLs, descriptions, and OG tags on all 7 help locales', () => {
    for (const [lang, href] of HELP_HREFLANG_LINKS) {
      const html = helpPage(lang, '');
      expect(html).toContain(`<html lang="${lang}">`);
      expect(html).toContain(`<link rel="canonical" href="https://opuslin.uk${href}">`);
      expect(html).toContain(
        '<link rel="alternate" hreflang="x-default" href="https://opuslin.uk/help/en/">',
      );
      for (const [altLang, altHref] of HELP_HREFLANG_LINKS) {
        expect(html).toContain(
          `<link rel="alternate" hreflang="${altLang}" href="https://opuslin.uk${altHref}">`,
        );
      }
      expect(html).toMatch(/<meta name="description" content="[^"]{20,}">/);
      expect(html).toContain(`<meta property="og:url" content="https://opuslin.uk${href}">`);
      // Help pages use strict CSP default-src 'none' and must not embed script tags
      expect(html).not.toContain('<script');
    }
  });

  it('declares Sitemap and disallows utility/private routes in public/robots.txt', () => {
    const robots = readFileSync('public/robots.txt', 'utf8');
    expect(robots).toContain('Sitemap: https://opuslin.uk/sitemap.xml');
    expect(robots).toContain('Disallow: /api/');
    expect(robots).toContain('Disallow: /p/');
    expect(robots).toContain('Disallow: /studio/');
    expect(robots).toContain('Disallow: /stand/');
    expect(robots).toContain('Disallow: /key/');
    expect(robots).toContain('Disallow: /profile');
    expect(robots).toContain('Disallow: /records');
  });

  it('keeps valid JSON-LD and noscript landmarks in index.html', () => {
    const html = readFileSync('index.html', 'utf8');
    const ldMatch = html.match(
      /<script type="application\/ld\+json" id="opuslin-ld-json">([\s\S]*?)<\/script>/,
    );
    expect(ldMatch).toBeTruthy();
    const parsed = JSON.parse(ldMatch![1]);
    expect(parsed['@context']).toBe('https://schema.org');
    expect(Array.isArray(parsed['@graph'])).toBe(true);
    expect(parsed['@graph'].some((item: { '@type': string }) => item['@type'] === 'WebSite')).toBe(
      true,
    );
    expect(
      parsed['@graph'].some((item: { '@type': string }) => item['@type'] === 'Organization'),
    ).toBe(true);
    expect(html).toContain('<!--opuslin-noscript-start-->');
    expect(html).toContain('<noscript>');
    expect(html).toContain('<meta name="robots" content="index, follow" />');
  });
});

describe('buildBaseRouteSeo 7-locale client title localization', () => {
  const localeDicts: Record<Exclude<Locale, 'zh-CN'>, Partial<Dictionary>> = {
    en: enDict,
    'zh-TW': zhTwDict,
    ja: jaDict,
    ko: koDict,
    de: deDict,
    fr: frDict,
  };

  beforeAll(() => {
    for (const [locale, dict] of Object.entries(localeDicts)) {
      registerLocale(locale as Locale, dict);
    }
  });

  const baseCtx = {
    record: 0,
    editorTitle: '',
    editorArtist: '',
    selectedPresetId: null,
  };

  for (const locale of SUPPORTED_LOCALES) {
    it(`localizes tool, empty editor, genre, and period titles for "${locale}"`, () => {
      const transcribe = buildBaseRouteSeo({
        ...baseCtx,
        locale,
        page: 'transcribe',
        pathname: '/transcribe',
      });
      expect(transcribe.title).toBe(`${formatMessage(locale, '听音扒谱')} | Opuslin`);
      expect(transcribe.canonicalPath).toBe('/transcribe');

      const identify = buildBaseRouteSeo({
        ...baseCtx,
        locale,
        page: 'identify',
        pathname: '/identify',
      });
      expect(identify.title).toBe(`${formatMessage(locale, '听音识曲')} | Opuslin`);
      expect(identify.canonicalPath).toBe('/identify');

      const emptyEditor = buildBaseRouteSeo({
        ...baseCtx,
        locale,
        page: 'editor',
        pathname: '/editor',
      });
      expect(emptyEditor.title).toBe(`${formatMessage(locale, '作品')} | Opuslin`);
      expect(emptyEditor.canonicalPath).toBe('/editor');

      const genre = buildBaseRouteSeo({
        ...baseCtx,
        locale,
        page: 'browse',
        pathname: '/browse/genre/nocturne',
      });
      expect(genre.title).toBe(
        `${formatMessage(locale, '夜曲')} — ${formatMessage(locale, '免费乐谱与完整演奏')} | Opuslin`,
      );
      expect(genre.canonicalPath).toBe('/browse/genre/nocturne');

      const unknownGenre = buildBaseRouteSeo({
        ...baseCtx,
        locale,
        page: 'browse',
        pathname: '/browse/genre/nonexistent',
      });
      expect(unknownGenre.title).toBe(`${formatMessage(locale, '曲库')} | Opuslin`);

      const period = buildBaseRouteSeo({
        ...baseCtx,
        locale,
        page: 'browse',
        pathname: '/browse/period/romantic',
      });
      expect(period.title).toBe(`${formatMessage(locale, '浪漫时期')} | Opuslin`);
      expect(period.canonicalPath).toBe('/browse/period/romantic');

      const unknownEra = buildBaseRouteSeo({
        ...baseCtx,
        locale,
        page: 'browse',
        pathname: '/browse/period/unknown',
      });
      expect(unknownEra.title).toBe(`${formatMessage(locale, '时期待考订')} | Opuslin`);
      expect(unknownEra.robots).toBe('noindex, follow');

      const nonexistentEra = buildBaseRouteSeo({
        ...baseCtx,
        locale,
        page: 'browse',
        pathname: '/browse/period/nonexistent',
      });
      expect(nonexistentEra.title).toBe(`${formatMessage(locale, '曲库')} | Opuslin`);

      if (locale !== 'en') {
        expect(transcribe.title).not.toContain('Audio-to-Score');
        expect(identify.title).not.toContain('Exact Bar');
        expect(emptyEditor.title).not.toContain('Online Piano Score');
        expect(genre.title).not.toContain('Free Scores & Performances');
        expect(period.title).not.toContain('Romantic Period Piano Music');
      }
    });
  }
});
