// Generate XML sitemap index and section sitemaps into dist/ (and serve in Vite dev/preview).
import { readFileSync } from 'node:fs';
import { BROWSE_GENRE_IDS } from '../src/appRoutes.ts';
import { albums as featuredAlbums } from '../src/store/featured.ts';

export const CANONICAL_ORIGIN = 'https://opuslin.uk';

export const HELP_HREFLANG_LINKS = [
  ['zh-CN', '/help/'],
  ['zh-TW', '/help/zh-tw/'],
  ['en', '/help/en/'],
  ['ja', '/help/ja/'],
  ['ko', '/help/ko/'],
  ['de', '/help/de/'],
  ['fr', '/help/fr/'],
];

const PUBLIC_ERA_IDS = ['baroque', 'classical', 'romantic', 'modern'];

export function xmlEscape(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function absoluteUrl(path) {
  return CANONICAL_ORIGIN + (path.startsWith('/') ? path : '/' + path);
}

function renderUrlEntry({ loc, lastmod, changefreq, priority, alternates }) {
  const lines = [`  <url>`, `    <loc>${xmlEscape(loc)}</loc>`];
  if (lastmod) lines.push(`    <lastmod>${xmlEscape(lastmod)}</lastmod>`);
  if (changefreq) lines.push(`    <changefreq>${xmlEscape(changefreq)}</changefreq>`);
  if (priority !== undefined) lines.push(`    <priority>${priority}</priority>`);
  if (alternates?.length) {
    for (const [hreflang, href] of alternates) {
      lines.push(
        `    <xhtml:link rel="alternate" hreflang="${xmlEscape(hreflang)}" href="${xmlEscape(href)}" />`,
      );
    }
  }
  lines.push(`  </url>`);
  return lines.join('\n');
}

function renderUrlset(entries, { withXhtml = false } = {}) {
  const attrs = withXhtml
    ? 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"'
    : 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset ${attrs}>\n${entries.map(renderUrlEntry).join('\n')}\n</urlset>\n`;
}

function renderSitemapIndex(paths, lastmod) {
  const body = paths
    .map(
      (path) =>
        `  <sitemap>\n    <loc>${xmlEscape(absoluteUrl(path))}</loc>${lastmod ? `\n    <lastmod>${xmlEscape(lastmod)}</lastmod>` : ''}\n  </sitemap>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

export function buildSitemaps({ seoIndex, playlists, featured = featuredAlbums, lastmod }) {
  const helpAlternates = [
    ...HELP_HREFLANG_LINKS.map(([lang, href]) => [lang, absoluteUrl(href)]),
    ['x-default', absoluteUrl('/help/en/')],
  ];

  const coreEntries = [
    { loc: absoluteUrl('/'), lastmod, changefreq: 'weekly', priority: '1.0' },
    { loc: absoluteUrl('/picks'), lastmod, changefreq: 'weekly', priority: '0.9' },
    { loc: absoluteUrl('/browse'), lastmod, changefreq: 'weekly', priority: '0.9' },
    { loc: absoluteUrl('/playlists'), lastmod, changefreq: 'weekly', priority: '0.9' },
    { loc: absoluteUrl('/composers'), lastmod, changefreq: 'weekly', priority: '0.9' },
    { loc: absoluteUrl('/albums'), lastmod, changefreq: 'weekly', priority: '0.9' },
    { loc: absoluteUrl('/works'), lastmod, changefreq: 'weekly', priority: '0.8' },
    { loc: absoluteUrl('/transcribe'), lastmod, changefreq: 'monthly', priority: '0.8' },
    { loc: absoluteUrl('/identify'), lastmod, changefreq: 'monthly', priority: '0.8' },
    { loc: absoluteUrl('/editor'), lastmod, changefreq: 'monthly', priority: '0.7' },
    { loc: absoluteUrl('/about'), lastmod, changefreq: 'monthly', priority: '0.7' },
    ...['/browse/sets', '/browse/themes', '/browse/genres', '/browse/periods', '/browse/all', '/browse/scores'].map(
      (path) => ({ loc: absoluteUrl(path), lastmod, changefreq: 'weekly', priority: '0.7' }),
    ),
    ...PUBLIC_ERA_IDS.map((era) => ({
      loc: absoluteUrl(`/browse/period/${era}`),
      lastmod,
      changefreq: 'weekly',
      priority: '0.7',
    })),
    ...BROWSE_GENRE_IDS.map((genre) => ({
      loc: absoluteUrl(`/browse/genre/${genre}`),
      lastmod,
      changefreq: 'weekly',
      priority: '0.7',
    })),
    ...featured.map((item) => ({
      loc: absoluteUrl(`/listen/${item.score}/v1/`),
      lastmod,
      changefreq: 'monthly',
      priority: '0.9',
    })),
    ...playlists.map((pl) => ({
      loc: absoluteUrl(`/playlists/${pl.id}`),
      lastmod,
      changefreq: 'weekly',
      priority: '0.8',
    })),
    { loc: absoluteUrl('/licenses/'), lastmod, changefreq: 'monthly', priority: '0.4' },
    ...HELP_HREFLANG_LINKS.map(([, href]) => ({
      loc: absoluteUrl(href),
      lastmod,
      changefreq: 'monthly',
      priority: '0.4',
      alternates: helpAlternates,
    })),
  ];

  const composerEntries = Object.keys(seoIndex.composers)
    .sort((a, b) => a.localeCompare(b))
    .map((id) => ({
      loc: absoluteUrl('/composers/' + encodeURIComponent(id)),
      lastmod,
      changefreq: 'monthly',
      priority: '0.8',
    }));

  const albumEntries = Object.entries(seoIndex.albums)
    .sort(([aId, aVal], [bId, bVal]) => {
      const aCycle = aVal[5] ? 1 : 0;
      const bCycle = bVal[5] ? 1 : 0;
      if (aCycle !== bCycle) return bCycle - aCycle;
      return aId.localeCompare(bId);
    })
    .map(([id, val]) => ({
      loc: absoluteUrl(`/albums/${id}`),
      lastmod,
      changefreq: 'monthly',
      priority: val[5] ? '0.8' : '0.7',
    }));

  const workEntries = Object.keys(seoIndex.works)
    .sort((a, b) => Number(a) - Number(b))
    .map((id) => ({
      loc: absoluteUrl(`/works/${id}`),
      lastmod,
      changefreq: 'monthly',
      priority: '0.6',
    }));

  const files = new Map([
    ['/sitemap.xml', renderSitemapIndex([
      '/sitemaps/core.xml',
      '/sitemaps/composers.xml',
      '/sitemaps/albums.xml',
      '/sitemaps/works.xml',
    ], lastmod)],
    ['/sitemaps/core.xml', renderUrlset(coreEntries, { withXhtml: true })],
    ['/sitemaps/composers.xml', renderUrlset(composerEntries)],
    ['/sitemaps/albums.xml', renderUrlset(albumEntries)],
    ['/sitemaps/works.xml', renderUrlset(workEntries)],
  ]);

  return files;
}

function loadSitemapFiles() {
  const seoIndex = JSON.parse(readFileSync('catalog/works/seo-index.json', 'utf8'));
  const playlists = JSON.parse(readFileSync('catalog/works/playlists.json', 'utf8'));
  const lastmod = new Date().toISOString().slice(0, 10);
  return buildSitemaps({ seoIndex, playlists, lastmod });
}

export function seoSitemaps() {
  let cached = null;
  const getFiles = () => (cached ??= loadSitemapFiles());
  const middleware = (req, res, next) => {
    const pathname = (req.url || '').split('?')[0];
    const xml = getFiles().get(pathname);
    if (!xml) return next();
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(req.method === 'HEAD' ? undefined : xml);
  };
  return {
    name: 'opuslin-seo-sitemaps',
    generateBundle() {
      for (const [path, source] of loadSitemapFiles()) {
        this.emitFile({ type: 'asset', fileName: path.slice(1), source });
      }
    },
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
