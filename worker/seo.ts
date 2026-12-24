import { catalogComposer, editionCredit, publicComposer } from '../catalog/composers';
import { displayComposerName, localizeCatalogText } from '../catalog/composerLocales';
import type { PlaylistDetail } from '../catalog/playlistTypes';
import { localizeScore } from '../catalog/search';
import seoIndexJson from '../catalog/works/seo-index.json';
import { canonicalPathname, isSharedStudioRoute } from '../src/appRoutes';
import { isChineseLocale, type Locale } from '../src/i18n/catalog';
import { albums as featuredAlbums } from '../src/store/featured';
import { resolveLocale } from './i18n';
import {
  getPlaylistDetailFromD1,
  PLAYLIST_ID_PATTERN,
  querySeedPlaylistDetail,
} from './playlists';

export const CANONICAL_ORIGIN = 'https://opuslin.uk';
const DEFAULT_IMAGE = `${CANONICAL_ORIGIN}/social/opuslin.jpg`;

type ComposerTuple = [full: string, zh: string, albums: number, pieces: number];
type AlbumTuple = [composer: string, nameZh: string, nameEn: string, playable: number, total: number, isCycle?: 1];
type WorkTuple = [
  author: string,
  composerKey: string,
  zhComposer: string,
  title: string,
  cn: string,
  opus: string,
  key: string,
  year: string,
  style: string,
  scoreCount: number,
];

interface SeoIndex {
  stats: {
    playablePieces: number;
    albums: number;
    cycles: number;
    composers: number;
    playlists: number;
    playableWorks: number;
  };
  composers: Record<string, ComposerTuple>;
  composerAliases: Record<string, string>;
  albums: Record<string, AlbumTuple>;
  albumAliases: Record<string, string>;
  works: Record<string, WorkTuple>;
}

const seoIndex = seoIndexJson as unknown as SeoIndex;

export interface RouteSeoMeta {
  lang: Locale;
  ogLocale: string;
  title: string;
  description: string;
  canonicalPath: string;
  image: string;
  imageAlt: string;
  ogType: 'website' | 'music.song' | 'music.album' | 'music.playlist' | 'profile';
  robots?: string;
  ldJson?: Record<string, unknown>;
  noscriptHtml?: string;
}

const OG_LOCALES: Record<Locale, string> = {
  en: 'en_US',
  'zh-CN': 'zh_CN',
  'zh-TW': 'zh_TW',
  ja: 'ja_JP',
  ko: 'ko_KR',
  de: 'de_DE',
  fr: 'fr_FR',
};

const GENRE_LABELS: Record<string, { en: string; zh: string }> = {
  nocturne: { en: 'Piano Nocturnes', zh: '钢琴夜曲' },
  sonata: { en: 'Piano Sonatas', zh: '钢琴奏鸣曲' },
  study: { en: 'Piano Études & Studies', zh: '钢琴练习曲' },
  prelude: { en: 'Piano Preludes', zh: '钢琴前奏曲' },
  waltz: { en: 'Piano Waltzes', zh: '钢琴圆舞曲' },
  variation: { en: 'Piano Variations', zh: '钢琴变奏曲' },
  suite: { en: 'Piano Suites', zh: '钢琴组曲' },
  impromptu: { en: 'Piano Impromptus', zh: '钢琴即兴曲' },
  mazurka: { en: 'Piano Mazurkas', zh: '钢琴玛祖卡' },
  polonaise: { en: 'Piano Polonaises', zh: '钢琴波兰舞曲' },
  ballade: { en: 'Piano Ballades', zh: '钢琴叙事曲' },
  fugue: { en: 'Piano Fugues & Inventions', zh: '钢琴赋格与创意曲' },
  fantasy: { en: 'Piano Fantasies & Impromptus', zh: '钢琴幻想曲与即兴曲' },
  dance: { en: 'Piano Dances', zh: '钢琴舞曲' },
  song: { en: 'Pop Piano Arrangements', zh: '流行钢琴改编' },
  other: { en: 'More Piano Genres', zh: '其他钢琴体裁' },
};

const ERA_LABELS: Record<string, { en: string; zh: string; span: string }> = {
  baroque: { en: 'Baroque Piano & Keyboard Music', zh: '巴洛克时期钢琴与键盘作品', span: '1600–1750' },
  classical: { en: 'Classical Period Piano Music', zh: '古典时期钢琴作品', span: '1750–1820' },
  romantic: { en: 'Romantic Period Piano Music', zh: '浪漫时期钢琴作品', span: '1820–1900' },
  modern: { en: '20th-Century & Modern Piano Music', zh: '1900 年以来现代钢琴作品', span: '1900–' },
  unknown: { en: 'Piano Works (Period Pending Review)', zh: '时期待考订作品', span: '' },
};

interface CachedScoreSeo {
  expires: number;
  titleZh: string;
  titleEn: string;
  composer: string;
  collection: string;
}

const SCORE_SEO_CACHE_TTL_MS = 10 * 60 * 1000;
const SCORE_SEO_CACHE_MAX = 256;
const scoreSeoCache = new WeakMap<D1Database, Map<string, CachedScoreSeo | null>>();

function readScoreCache(db: D1Database, id: string): CachedScoreSeo | null | undefined {
  const store = scoreSeoCache.get(db);
  if (!store || !store.has(id)) return undefined;
  const hit = store.get(id);
  if (hit && Date.now() >= hit.expires) {
    store.delete(id);
    return undefined;
  }
  return hit ?? null;
}

function writeScoreCache(db: D1Database, id: string, value: CachedScoreSeo | null) {
  let store = scoreSeoCache.get(db);
  if (!store) {
    store = new Map();
    scoreSeoCache.set(db, store);
  }
  if (store.size >= SCORE_SEO_CACHE_MAX && !store.has(id)) {
    const oldest = store.keys().next().value;
    if (oldest !== undefined) store.delete(oldest);
  }
  store.set(id, value);
}

async function lookupScoreSeo(db: D1Database | undefined, id: string): Promise<CachedScoreSeo | null> {
  if (!db) return null;
  const cached = readScoreCache(db, id);
  if (cached !== undefined) return cached;
  try {
    const row = await db
      .prepare('SELECT id, composer, collection, metadata FROM catalog_scores WHERE id = ?')
      .bind(id)
      .first<{ id: string; composer: string; collection: string; metadata: string }>();
    if (!row) {
      writeScoreCache(db, id, null);
      return null;
    }
    const raw = JSON.parse(row.metadata) as Record<string, unknown>;
    for (const field of ['credit', 'creditEn', 'subtitle', 'subtitleEn', 'transcriber']) {
      if (typeof raw[field] === 'string') raw[field] = editionCredit(raw[field]);
    }
    const localized = localizeScore({
      ...raw,
      id: row.id,
      composer: row.composer,
      collection: row.collection,
    }) as Record<string, unknown>;
    const str = (key: string) => (typeof localized[key] === 'string' ? (localized[key] as string) : '');
    const entry: CachedScoreSeo = {
      expires: Date.now() + SCORE_SEO_CACHE_TTL_MS,
      titleZh: str('displayName') || str('title') || str('name') || id,
      titleEn: str('displayNameEn') || str('titleEn') || str('nameEn') || str('title') || id,
      composer: publicComposer(row.composer),
      collection: String(row.collection || ''),
    };
    writeScoreCache(db, id, entry);
    return entry;
  } catch {
    return null;
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}

function absUrl(path: string): string {
  return CANONICAL_ORIGIN + (path.startsWith('/') ? path : '/' + path);
}

function breadcrumb(items: readonly [name: string, path: string][]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: absUrl(path),
    })),
  };
}

function zhText(text: string, locale: Locale): string {
  return localizeCatalogText(text, locale);
}

function composerDisplay(key: string, locale: Locale, fallbackFull?: string, fallbackZh?: string): string {
  if (isChineseLocale(locale)) {
    const localized = displayComposerName(key, locale);
    if (localized && localized !== publicComposer(key)) return localized;
    if (fallbackZh) return zhText(fallbackZh, locale);
  }
  const tuple = seoIndex.composers[key];
  if (!isChineseLocale(locale)) {
    const localized = displayComposerName(key, locale);
    if (localized && localized !== publicComposer(key)) return localized;
    return tuple?.[0] || fallbackFull || publicComposer(key);
  }
  return tuple?.[1] ? zhText(tuple[1], locale) : (fallbackFull || publicComposer(key));
}

function defaultNoscript(heading: string, summary: string, links: readonly [label: string, href: string][]): string {
  const nav = links
    .map(([label, href]) => `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`)
    .join(' · ');
  return `<main style="max-width:720px;margin:2rem auto;padding:0 1rem;font:16px/1.6 system-ui,sans-serif"><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(summary)}</p><nav aria-label="Navigation">${nav}</nav></main>`;
}

function commonNavLinks(chinese: boolean, locale: Locale): [string, string][] {
  if (chinese) {
    return [
      [zhText('发现', locale), '/'],
      [zhText('精选演奏', locale), '/picks'],
      [zhText('浏览曲库', locale), '/browse'],
      [zhText('精选播放列表', locale), '/playlists'],
      [zhText('作曲家', locale), '/composers'],
      [zhText('作品集', locale), '/albums'],
      [zhText('作品目录', locale), '/works'],
      [zhText('关于谱林', locale), '/about'],
    ];
  }
  return [
    ['Discover', '/'],
    ['Featured listening', '/picks'],
    ['Browse library', '/browse'],
    ['Playlists', '/playlists'],
    ['Composers', '/composers'],
    ['Albums', '/albums'],
    ['Works', '/works'],
    ['About Opuslin', '/about'],
  ];
}

function localizePlaylistField(
  playlist: PlaylistDetail,
  field: 'title' | 'tagline' | 'description',
  locale: Locale,
): string {
  if (locale === 'zh-CN') return playlist[field];
  const entry = playlist.i18n?.[locale]?.[field];
  if (entry) return entry;
  if (locale === 'zh-TW') return zhText(playlist[field], locale);
  return playlist.i18n?.en?.[field] || playlist[field];
}

function playlistMeta(playlist: PlaylistDetail, locale: Locale): RouteSeoMeta {
  const chinese = isChineseLocale(locale);
  const name = localizePlaylistField(playlist, 'title', locale);
  const tagline = localizePlaylistField(playlist, 'tagline', locale);
  const detail = localizePlaylistField(playlist, 'description', locale);
  const canonicalPath = `/playlists/${playlist.id}`;
  const pageUrl = absUrl(canonicalPath);
  const title = chinese ? `${name} · 精选播放列表 | Opuslin` : `${name} · Piano Playlist | Opuslin`;
  const description = chinese
    ? zhText(`${tagline} 共收录 ${playlist.trackCount} 首可听作品，涵盖 ${playlist.composerCount} 位作曲家，约 ${playlist.estimatedMinutes} 分钟。在 Opuslin 谱林免费听全曲并实时跟谱。`, locale)
    : `${tagline} ${detail} ${playlist.trackCount} playable piano pieces by ${playlist.composerCount} composers (~${playlist.estimatedMinutes} min) on Opuslin.`;

  const trackElements = playlist.tracks.slice(0, 25).map((tr, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': 'MusicRecording',
      name: chinese ? zhText(tr.titleZh, locale) : tr.titleEn || tr.titleZh,
      alternateName: chinese ? tr.titleEn : tr.titleZh,
      byArtist: {
        '@type': 'Person',
        name: composerDisplay(publicComposer(tr.composer), locale),
      },
      url: absUrl(`/editor/${tr.id}`),
    },
  }));

  const trackListHtml = playlist.tracks
    .slice(0, 20)
    .map((tr) => {
      const pieceName = chinese ? zhText(tr.titleZh, locale) : tr.titleEn || tr.titleZh;
      const artist = composerDisplay(publicComposer(tr.composer), locale);
      return `<li><a href="/editor/${escapeHtml(tr.id)}">${escapeHtml(pieceName)} — ${escapeHtml(artist)}</a></li>`;
    })
    .join('');

  return {
    lang: locale,
    ogLocale: OG_LOCALES[locale],
    title,
    description,
    canonicalPath,
    image: DEFAULT_IMAGE,
    imageAlt: title,
    ogType: 'music.playlist',
    ldJson: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'MusicPlaylist',
          '@id': `${pageUrl}#playlist`,
          url: pageUrl,
          name,
          alternateName: chinese ? (playlist.i18n?.en?.title || undefined) : playlist.title,
          description: detail || tagline,
          numTracks: playlist.trackCount,
          track: {
            '@type': 'ItemList',
            numberOfItems: playlist.trackCount,
            itemListElement: trackElements,
          },
          isAccessibleForFree: true,
        },
        breadcrumb([
          ['Opuslin', '/'],
          [chinese ? zhText('精选播放列表', locale) : 'Playlists', '/playlists'],
          [name, canonicalPath],
        ]),
      ],
    },
    noscriptHtml: `<main style="max-width:720px;margin:2rem auto;padding:0 1rem;font:16px/1.6 system-ui,sans-serif"><h1>${escapeHtml(name)}</h1><p>${escapeHtml(description)}</p><ol>${trackListHtml}</ol><p><a href="/playlists">${escapeHtml(chinese ? zhText('全部播放列表', locale) : 'All playlists')}</a> · <a href="/browse">${escapeHtml(chinese ? zhText('浏览曲库', locale) : 'Browse library')}</a></p></main>`,
  };
}

export async function resolveRouteSeo(
  rawPathname: string,
  acceptLanguage: string | null,
  db?: D1Database,
): Promise<RouteSeoMeta> {
  const locale = resolveLocale(acceptLanguage, 'en');
  const chinese = isChineseLocale(locale);
  const ogLocale = OG_LOCALES[locale];
  const canonicalPath = canonicalPathname(rawPathname);
  const stats = seoIndex.stats;

  // 1. Non-indexable private / personal / utility routes
  if (
    isSharedStudioRoute(canonicalPath) ||
    canonicalPath === '/studio' ||
    canonicalPath === '/records' ||
    canonicalPath === '/profile' ||
    canonicalPath === '/stand' ||
    canonicalPath.startsWith('/stand/') ||
    canonicalPath.startsWith('/key/')
  ) {
    const title = isSharedStudioRoute(canonicalPath)
      ? (chinese ? zhText('分享的演奏 | Opuslin', locale) : 'Shared Performance | Opuslin')
      : canonicalPath === '/records'
        ? (chinese ? zhText('我的音乐 | Opuslin', locale) : 'My Music | Opuslin')
        : canonicalPath === '/profile'
          ? (chinese ? zhText('个人中心 | Opuslin', locale) : 'My Profile | Opuslin')
          : canonicalPath.startsWith('/stand')
            ? (chinese ? zhText('谱架 | Opuslin', locale) : 'Music Stand | Opuslin')
            : canonicalPath.startsWith('/key/')
              ? (chinese ? zhText('移调与调式转换 | Opuslin', locale) : 'Transposition & Mode Tool | Opuslin')
              : (chinese ? zhText('演奏室 | Opuslin', locale) : 'Performance Studio | Opuslin');
    const description = chinese
      ? zhText('在 Opuslin 谱林浏览器内管理个人音乐、打开谱架或试听演奏。', locale)
      : 'Manage your local library, open the fullscreen music stand, or listen in the Opuslin studio.';
    return {
      lang: locale,
      ogLocale,
      title,
      description,
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: title,
      ogType: 'website',
      robots: 'noindex',
    };
  }

  // 2. Homepage (including /library and /index.html aliases)
  if (canonicalPath === '/') {
    const title = chinese ? zhText('Opuslin 谱林 · 看见音乐', locale) : 'Opuslin · See the Music';
    const description = chinese
      ? zhText(`Opuslin 谱林是免费开放的古典钢琴数字图书馆。在线聆听 ${stats.playablePieces.toLocaleString('zh-CN')}+ 首完整演奏、实时跟谱看和声，覆盖 ${stats.composers} 位作曲家与 ${stats.albums} 套作品集，并支持浏览器本地听音扒谱与识曲。`, locale)
      : `Opuslin is a free, open digital library for classical piano. Listen to ${stats.playablePieces.toLocaleString('en-US')}+ complete performances across ${stats.composers} composers and ${stats.albums} albums, follow synchronized sheet music and harmony in real time, or transcribe and practice in your browser.`;
    return {
      lang: locale,
      ogLocale,
      title,
      description,
      canonicalPath: '/',
      image: DEFAULT_IMAGE,
      imageAlt: title,
      ogType: 'website',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            '@id': `${CANONICAL_ORIGIN}/#website`,
            name: 'Opuslin',
            alternateName: '谱林',
            url: `${CANONICAL_ORIGIN}/`,
            description,
            inLanguage: ['en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'de', 'fr'],
            publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` },
          },
          {
            '@type': 'Organization',
            '@id': `${CANONICAL_ORIGIN}/#organization`,
            name: 'Opuslin',
            alternateName: '谱林',
            url: `${CANONICAL_ORIGIN}/`,
            logo: `${CANONICAL_ORIGIN}/icons/opuslin-512.png`,
            sameAs: ['https://github.com/fjswhl/opuslin'],
          },
          {
            '@type': 'WebApplication',
            '@id': `${CANONICAL_ORIGIN}/#app`,
            name: 'Opuslin',
            alternateName: '谱林',
            url: `${CANONICAL_ORIGIN}/`,
            applicationCategory: 'MultimediaApplication',
            operatingSystem: 'Any',
            isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            description,
          },
        ],
      },
      noscriptHtml: defaultNoscript(title, description, commonNavLinks(chinese, locale)),
    };
  }

  // 3. Featured Picks (/picks, /listen, /listen/)
  if (canonicalPath === '/picks') {
    const title = chinese ? zhText('六首钢琴曲，六种听法 · Opuslin', locale) : 'Six ways to listen · Opuslin';
    const description = chinese
      ? zhText('从巴赫、莫扎特、肖邦到德彪西与萨蒂，聆听六首完整古典钢琴演奏，随时切入实时同步乐谱与和声分析。', locale)
      : 'From Bach to Satie, listen to six complete classical piano performances and follow the synchronized score and harmony in real time on Opuslin.';
    return {
      lang: locale,
      ogLocale,
      title,
      description,
      canonicalPath: '/picks',
      image: DEFAULT_IMAGE,
      imageAlt: title,
      ogType: 'website',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            '@id': `${CANONICAL_ORIGIN}/picks#page`,
            url: `${CANONICAL_ORIGIN}/picks`,
            name: title,
            description,
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
            mainEntity: {
              '@type': 'ItemList',
              numberOfItems: featuredAlbums.length,
              itemListElement: featuredAlbums.map((a, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: chinese ? `${zhText(a.composer, locale)} · ${zhText(a.title, locale)} (${a.opus})` : `${a.artist} · ${a.titleEn} ${a.opus}`,
                url: absUrl(`/listen/${a.score}/v1/`),
              })),
            },
          },
          breadcrumb([
            ['Opuslin', '/'],
            [chinese ? zhText('精选演奏', locale) : 'Featured listening', '/picks'],
          ]),
        ],
      },
      noscriptHtml: defaultNoscript(
        title,
        description,
        [
          ...featuredAlbums.map((a): [string, string] => [
            chinese ? `${zhText(a.title, locale)} · ${zhText(a.composer, locale)}` : `${a.titleEn} · ${a.artist}`,
            `/listen/${a.score}/v1/`,
          ]),
          ...commonNavLinks(chinese, locale).slice(0, 3),
        ],
      ),
    };
  }

  // 4. Individual featured listening route (/listen/<score>/v1/)
  const listenMatch = /^\/listen\/([a-z0-9_]{1,64})\/v1\/$/.exec(canonicalPath);
  if (listenMatch) {
    const found = featuredAlbums.find((a) => a.score === listenMatch[1]);
    if (found) {
      const pieceTitle = chinese ? zhText(found.title, locale) : found.titleEn;
      const artistName = chinese ? zhText(found.composer, locale) : found.artist;
      const title = `${artistName} · ${pieceTitle} ${found.opus} | Opuslin`;
      const description = chinese
        ? zhText(`${found.note} 在 Opuslin 谱林完整聆听${found.composer}《${found.title}》（${found.opus}）并实时跟谱看和声。`, locale)
        : `Listen to ${found.artist}’s ${found.titleEn} (${found.opus}) and follow the synchronized piano score and harmony in real time on Opuslin.`;
      const pageUrl = absUrl(canonicalPath);
      return {
        lang: locale,
        ogLocale,
        title,
        description,
        canonicalPath,
        image: `${CANONICAL_ORIGIN}/social/${found.score}.jpg`,
        imageAlt: title,
        ogType: 'music.song',
        ldJson: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'MusicRecording',
              '@id': `${pageUrl}#recording`,
              url: pageUrl,
              name: `${found.titleEn} (${found.opus})`,
              alternateName: found.title,
              description,
              image: `${CANONICAL_ORIGIN}/social/${found.score}.jpg`,
              byArtist: { '@type': 'Person', name: found.artist, alternateName: found.composer },
              isAccessibleForFree: true,
            },
            breadcrumb([
              ['Opuslin', '/'],
              [chinese ? zhText('精选演奏', locale) : 'Featured listening', '/picks'],
              [pieceTitle, canonicalPath],
            ]),
          ],
        },
        noscriptHtml: defaultNoscript(`${pieceTitle} (${found.opus})`, description, commonNavLinks(chinese, locale)),
      };
    }
    return {
      lang: locale,
      ogLocale,
      title: chinese ? zhText('唱片播放器 | Opuslin', locale) : 'Record Player | Opuslin',
      description: chinese
        ? zhText('在 Opuslin 谱林聆听古典钢琴完整演奏并实时跟谱。', locale)
        : 'Listen to complete classical piano performances on Opuslin.',
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: 'Opuslin',
      ogType: 'website',
      robots: 'noindex, follow',
    };
  }

  // 5. Playlists index & detail (/playlists, /playlists/<id>)
  if (canonicalPath === '/playlists') {
    const title = chinese ? zhText('精选古典钢琴播放列表 | Opuslin', locale) : 'Curated Classical Piano Playlists | Opuslin';
    const description = chinese
      ? zhText(`浏览 ${stats.playlists} 份主题古典钢琴播放列表：经典必听、深夜助眠、专注阅读、风格漫游与学琴进阶，均可免费听全曲与实时跟谱。`, locale)
      : `Explore ${stats.playlists} curated classical piano playlists for focus, sleep, discovery, and practice — free complete playback with synchronized sheet music on Opuslin.`;
    return {
      lang: locale,
      ogLocale,
      title,
      description,
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: title,
      ogType: 'website',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            url: absUrl(canonicalPath),
            name: title,
            description,
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
          },
          breadcrumb([
            ['Opuslin', '/'],
            [chinese ? zhText('播放列表', locale) : 'Playlists', canonicalPath],
          ]),
        ],
      },
      noscriptHtml: defaultNoscript(title, description, commonNavLinks(chinese, locale)),
    };
  }

  const playlistMatch = /^\/playlists\/([a-z0-9-]{1,64})$/.exec(canonicalPath);
  if (playlistMatch) {
    const id = playlistMatch[1];
    if (PLAYLIST_ID_PATTERN.test(id)) {
      const detail = db
        ? await getPlaylistDetailFromD1(db, id).catch(() => querySeedPlaylistDetail(id))
        : querySeedPlaylistDetail(id);
      if (detail) return playlistMeta(detail, locale);
    }
    return {
      lang: locale,
      ogLocale,
      title: chinese ? zhText('播放列表 | Opuslin', locale) : 'Piano Playlists | Opuslin',
      description: chinese
        ? zhText('探索 Opuslin 谱林的古典钢琴主题播放列表。', locale)
        : 'Explore curated classical piano playlists on Opuslin.',
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: 'Opuslin',
      ogType: 'website',
      robots: 'noindex, follow',
    };
  }

  // 6. Composers index & detail (/composers, /composers/<name>)
  if (canonicalPath === '/composers') {
    const title = chinese ? zhText(`古典钢琴作曲家目录（${stats.composers} 位）| Opuslin`, locale) : `Classical Piano Composers (${stats.composers}) | Opuslin`;
    const description = chinese
      ? zhText(`按作曲家浏览 Opuslin 谱林曲库：涵盖巴赫、莫扎特、贝多芬、肖邦、舒曼、李斯特、德彪西、拉赫玛尼诺夫等 ${stats.composers} 位作曲家的 ${stats.playablePieces.toLocaleString('zh-CN')}+ 首免费可听钢琴乐谱。`, locale)
      : `Browse ${stats.composers} classical piano composers on Opuslin — Bach, Mozart, Beethoven, Chopin, Schumann, Liszt, Debussy, Rachmaninoff and more, with ${stats.playablePieces.toLocaleString('en-US')}+ free playable scores.`;
    return {
      lang: locale,
      ogLocale,
      title,
      description,
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: title,
      ogType: 'website',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            url: absUrl(canonicalPath),
            name: title,
            description,
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
          },
          breadcrumb([
            ['Opuslin', '/'],
            [chinese ? zhText('作曲家', locale) : 'Composers', canonicalPath],
          ]),
        ],
      },
      noscriptHtml: defaultNoscript(title, description, commonNavLinks(chinese, locale)),
    };
  }

  const composerMatch = /^\/composers\/([^/]+)$/.exec(canonicalPath);
  if (composerMatch) {
    let decoded = '';
    try {
      decoded = decodeURIComponent(composerMatch[1]);
    } catch {
      decoded = composerMatch[1];
    }
    const pubKey = publicComposer(catalogComposer(decoded));
    const canonicalKey = seoIndex.composerAliases[pubKey] ?? pubKey;
    const tuple = seoIndex.composers[canonicalKey];
    if (tuple) {
      const [fullName, zhName, albumCount, pieceCount] = tuple;
      const resolvedCanonical = '/composers/' + encodeURIComponent(canonicalKey);
      const displayName = composerDisplay(canonicalKey, locale, fullName, zhName);
      const secondary = chinese && fullName && fullName !== displayName ? ` (${fullName})` : '';
      const title = chinese
        ? zhText(`${displayName}${secondary} · 钢琴作品与免费乐谱 | Opuslin`, locale)
        : `${displayName} · Piano Scores & Recordings | Opuslin`;
      const description = chinese
        ? zhText(`在 Opuslin 谱林免费聆听${displayName}${secondary}的 ${pieceCount} 首钢琴作品（收录于 ${albumCount} 套作品集），支持实时同步跟谱、和声分析与翻页谱架。`, locale)
        : `Listen to ${pieceCount} playable piano pieces across ${albumCount} albums by ${fullName} on Opuslin. Follow synchronized sheet music and harmony free in your browser.`;
      const pageUrl = absUrl(resolvedCanonical);
      return {
        lang: locale,
        ogLocale,
        title,
        description,
        canonicalPath: resolvedCanonical,
        image: DEFAULT_IMAGE,
        imageAlt: title,
        ogType: 'profile',
        ldJson: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'ProfilePage',
              '@id': `${pageUrl}#page`,
              url: pageUrl,
              name: title,
              description,
              mainEntity: {
                '@type': 'Person',
                '@id': `${pageUrl}#composer`,
                name: fullName,
                ...(zhName ? { alternateName: zhName } : {}),
                jobTitle: 'Composer',
                url: pageUrl,
              },
            },
            breadcrumb([
              ['Opuslin', '/'],
              [chinese ? zhText('作曲家', locale) : 'Composers', '/composers'],
              [displayName, resolvedCanonical],
            ]),
          ],
        },
        noscriptHtml: defaultNoscript(`${displayName}${secondary}`, description, commonNavLinks(chinese, locale)),
      };
    }
    const fallbackName = publicComposer(decoded);
    return {
      lang: locale,
      ogLocale,
      title: `${fallbackName} | Opuslin`,
      description: chinese
        ? zhText(`在 Opuslin 谱林浏览 ${fallbackName} 的古典钢琴乐谱与演奏。`, locale)
        : `Explore classical piano scores and performances by ${fallbackName} on Opuslin.`,
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: `${fallbackName} | Opuslin`,
      ogType: 'profile',
      robots: 'noindex, follow',
    };
  }

  // 7. Albums & complete cycles (/albums, /albums/<id>)
  if (canonicalPath === '/albums') {
    const title = chinese
      ? zhText(`古典钢琴作品集与全集（${stats.albums} 套）| Opuslin`, locale)
      : `Classical Piano Albums & Complete Sets (${stats.albums}) | Opuslin`;
    const description = chinese
      ? zhText(`按原乐章顺序浏览 ${stats.albums} 套古典钢琴作品集与 ${stats.cycles} 套经典全集（贝多芬 32 首奏鸣曲、肖邦夜曲全集、巴赫平均律、门德尔松无词歌等），免费听全曲并实时跟谱。`, locale)
      : `Browse ${stats.albums} classical piano albums and ${stats.cycles} complete cycles in original movement order — Beethoven’s 32 Sonatas, Chopin’s Nocturnes, Bach’s Well-Tempered Clavier, and more on Opuslin.`;
    return {
      lang: locale,
      ogLocale,
      title,
      description,
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: title,
      ogType: 'website',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            url: absUrl(canonicalPath),
            name: title,
            description,
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
          },
          breadcrumb([
            ['Opuslin', '/'],
            [chinese ? zhText('作品集', locale) : 'Albums', canonicalPath],
          ]),
        ],
      },
      noscriptHtml: defaultNoscript(title, description, commonNavLinks(chinese, locale)),
    };
  }

  const albumMatch = /^\/albums\/([A-Za-z0-9_-]{1,128})$/.exec(canonicalPath);
  if (albumMatch) {
    const rawId = albumMatch[1];
    const resolvedId = seoIndex.albumAliases[rawId] ?? rawId;
    const tuple = seoIndex.albums[resolvedId];
    if (tuple) {
      const [composerKey, nameZh, nameEn, playableCount, totalCount] = tuple;
      const resolvedCanonical = `/albums/${resolvedId}`;
      const albumName = chinese || !nameEn ? zhText(nameZh, locale) : nameEn;
      const artistName = composerDisplay(composerKey, locale);
      const artistEn = seoIndex.composers[composerKey]?.[0] || composerKey;
      const title = `${albumName} · ${artistName} | Opuslin`;
      const description = chinese
        ? zhText(`免费聆听${artistName}作品集《${nameZh}》（${nameEn || nameZh}），包含 ${playableCount} 首可听钢琴乐谱${totalCount > playableCount ? `（共 ${totalCount} 曲）` : ''}，支持顺序播放、实时跟谱与和声显示。`, locale)
        : `Listen to ${artistEn}’s ${nameEn || nameZh} on Opuslin — ${playableCount} playable piano ${playableCount === 1 ? 'score' : 'scores'}${totalCount > playableCount ? ` of ${totalCount}` : ''} with synchronized sheet music and harmony.`;
      const pageUrl = absUrl(resolvedCanonical);
      const composerPath = '/composers/' + encodeURIComponent(composerKey);
      return {
        lang: locale,
        ogLocale,
        title,
        description,
        canonicalPath: resolvedCanonical,
        image: DEFAULT_IMAGE,
        imageAlt: title,
        ogType: 'music.album',
        ldJson: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'MusicAlbum',
              '@id': `${pageUrl}#album`,
              url: pageUrl,
              name: nameEn || nameZh,
              ...(nameZh && nameZh !== nameEn ? { alternateName: nameZh } : {}),
              numTracks: playableCount,
              byArtist: {
                '@type': 'Person',
                name: artistEn,
                ...(seoIndex.composers[composerKey]?.[1] ? { alternateName: seoIndex.composers[composerKey][1] } : {}),
                url: absUrl(composerPath),
              },
              description,
            },
            breadcrumb([
              ['Opuslin', '/'],
              [chinese ? zhText('作品集', locale) : 'Albums', '/albums'],
              [artistName, composerPath],
              [albumName, resolvedCanonical],
            ]),
          ],
        },
        noscriptHtml: defaultNoscript(
          `${albumName} — ${artistName}`,
          description,
          [
            [artistName, composerPath],
            [chinese ? zhText('全部作品集', locale) : 'All albums', '/albums'],
            ...commonNavLinks(chinese, locale).slice(0, 3),
          ],
        ),
      };
    }
    return {
      lang: locale,
      ogLocale,
      title: chinese ? zhText('作品集 | Opuslin', locale) : 'Piano Albums | Opuslin',
      description: chinese
        ? zhText('在 Opuslin 谱林浏览古典钢琴作品集与免费乐谱。', locale)
        : 'Browse classical piano albums and complete sets on Opuslin.',
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: 'Opuslin',
      ogType: 'website',
      robots: 'noindex, follow',
    };
  }

  // 8. Works index & detail (/works, /works/<id>)
  if (canonicalPath === '/works') {
    const title = chinese
      ? zhText('古典钢琴作品目录与可听乐谱 | Opuslin', locale)
      : 'Classical Piano Work Catalogue | Opuslin';
    const description = chinese
      ? zhText(`检索古典钢琴作品目录，含 ${stats.playableWorks.toLocaleString('zh-CN')} 部完整可听作品与 ${stats.playablePieces.toLocaleString('zh-CN')}+ 份关联乐谱，支持中英文别名、作品号与调性搜索。`, locale)
      : `Search the classical piano work catalogue on Opuslin with ${stats.playableWorks.toLocaleString('en-US')} playable works and ${stats.playablePieces.toLocaleString('en-US')}+ linked sheet music editions.`;
    return {
      lang: locale,
      ogLocale,
      title,
      description,
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: title,
      ogType: 'website',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            url: absUrl(canonicalPath),
            name: title,
            description,
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
          },
          breadcrumb([
            ['Opuslin', '/'],
            [chinese ? zhText('作品目录', locale) : 'Work catalogue', canonicalPath],
          ]),
        ],
      },
      noscriptHtml: defaultNoscript(title, description, commonNavLinks(chinese, locale)),
    };
  }

  const workMatch = /^\/works\/(\d{1,10})$/.exec(canonicalPath);
  if (workMatch) {
    const id = workMatch[1];
    const tuple = seoIndex.works[id];
    if (tuple) {
      const [fullAuthor, composerKey, zhComposer, workTitleEn, workTitleCn, opus, key, year, style, scoreCount] = tuple;
      const primaryTitle = chinese && workTitleCn ? zhText(workTitleCn, locale) : workTitleEn;
      const artistName = composerKey
        ? composerDisplay(composerKey, locale, fullAuthor, zhComposer)
        : (chinese && zhComposer ? zhText(zhComposer, locale) : fullAuthor);
      const facts = [opus, key, year, style].filter(Boolean).join(' · ');
      const title = `${primaryTitle} · ${artistName} | Opuslin`;
      const description = chinese
        ? zhText(`在 Opuslin 谱林免费聆听${artistName}《${workTitleCn || workTitleEn}》${workTitleCn && workTitleEn ? `（${workTitleEn}）` : ''}${facts ? `，${facts}` : ''}。共关联 ${scoreCount} 份钢琴乐谱，支持实时跟谱与和声查看。`, locale)
        : `Listen to ${workTitleEn}${facts ? ` (${facts})` : ''} by ${fullAuthor} on Opuslin. ${scoreCount} linked piano ${scoreCount === 1 ? 'edition' : 'editions'} with synchronized sheet music and harmony.`;
      const pageUrl = absUrl(canonicalPath);
      const composerPath = composerKey ? '/composers/' + encodeURIComponent(composerKey) : '/composers';
      return {
        lang: locale,
        ogLocale,
        title,
        description,
        canonicalPath,
        image: DEFAULT_IMAGE,
        imageAlt: title,
        ogType: 'music.song',
        ldJson: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'MusicComposition',
              '@id': `${pageUrl}#work`,
              url: pageUrl,
              name: workTitleEn,
              ...(workTitleCn ? { alternateName: workTitleCn } : {}),
              ...(opus ? { identifier: opus } : {}),
              ...(key ? { musicalKey: key } : {}),
              ...(year ? { dateCreated: year } : {}),
              composer: {
                '@type': 'Person',
                name: fullAuthor,
                ...(zhComposer ? { alternateName: zhComposer } : {}),
                ...(composerKey ? { url: absUrl(composerPath) } : {}),
              },
              description,
            },
            breadcrumb([
              ['Opuslin', '/'],
              [chinese ? zhText('作品目录', locale) : 'Works', '/works'],
              [artistName, composerPath],
              [primaryTitle, canonicalPath],
            ]),
          ],
        },
        noscriptHtml: defaultNoscript(
          `${primaryTitle} — ${artistName}`,
          description,
          [
            [artistName, composerPath],
            [chinese ? zhText('作品目录', locale) : 'All works', '/works'],
            ...commonNavLinks(chinese, locale).slice(0, 3),
          ],
        ),
      };
    }
    // Unplayable catalogue reference stubs stay accessible to users but should not dilute crawl budget.
    return {
      lang: locale,
      ogLocale,
      title: chinese ? zhText(`作品目录 #${id} | Opuslin`, locale) : `Work #${id} · Catalogue | Opuslin`,
      description: chinese
        ? zhText('Opuslin 谱林古典钢琴作品目录条目。', locale)
        : 'Classical piano work catalogue entry on Opuslin.',
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: 'Opuslin',
      ogType: 'website',
      robots: 'noindex, follow',
    };
  }

  // 9. Browse & Genre / Period routes (/browse, /browse/*)
  if (canonicalPath === '/browse' || canonicalPath.startsWith('/browse/')) {
    const genreMatch = /^\/browse\/genre\/([a-z]+)$/.exec(canonicalPath);
    if (genreMatch && GENRE_LABELS[genreMatch[1]]) {
      const g = GENRE_LABELS[genreMatch[1]];
      const labelText = chinese ? zhText(g.zh, locale) : g.en;
      const title = chinese ? zhText(`${labelText} — 免费乐谱与完整演奏 | Opuslin`, locale) : `${labelText} — Free Scores & Performances | Opuslin`;
      const description = chinese
        ? zhText(`在 Opuslin 谱林浏览并免费聆听古典${g.zh}，支持实时乐谱同步跟随、和声显示与谱架翻页。`, locale)
        : `Explore and listen to ${g.en.toLowerCase()} on Opuslin with synchronized sheet music, real-time harmony display, and hands-free score following.`;
      return {
        lang: locale,
        ogLocale,
        title,
        description,
        canonicalPath,
        image: DEFAULT_IMAGE,
        imageAlt: title,
        ogType: 'website',
        ldJson: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              url: absUrl(canonicalPath),
              name: title,
              description,
              isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
            },
            breadcrumb([
              ['Opuslin', '/'],
              [chinese ? zhText('曲库', locale) : 'Library', '/browse'],
              [labelText, canonicalPath],
            ]),
          ],
        },
        noscriptHtml: defaultNoscript(labelText, description, commonNavLinks(chinese, locale)),
      };
    }

    const periodMatch = /^\/browse\/period\/([a-z]+)$/.exec(canonicalPath);
    if (periodMatch && ERA_LABELS[periodMatch[1]]) {
      const eraId = periodMatch[1];
      const era = ERA_LABELS[eraId];
      const labelText = chinese ? zhText(era.zh, locale) : era.en;
      const title = chinese
        ? zhText(`${labelText}${era.span ? ` (${era.span})` : ''} | Opuslin`, locale)
        : `${labelText}${era.span ? ` (${era.span})` : ''} | Opuslin`;
      const description = chinese
        ? zhText(`按历史时期浏览${era.zh}，免费聆听完整钢琴演奏并实时跟随同步乐谱与和声。`, locale)
        : `Browse ${era.en} on Opuslin — listen to complete piano performances and follow synchronized sheet music in your browser.`;
      return {
        lang: locale,
        ogLocale,
        title,
        description,
        canonicalPath,
        image: DEFAULT_IMAGE,
        imageAlt: title,
        ogType: 'website',
        ...(eraId === 'unknown' ? { robots: 'noindex, follow' } : {}),
        ldJson: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'CollectionPage',
              url: absUrl(canonicalPath),
              name: title,
              description,
              isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
            },
            breadcrumb([
              ['Opuslin', '/'],
              [chinese ? zhText('曲库', locale) : 'Library', '/browse'],
              [labelText, canonicalPath],
            ]),
          ],
        },
        noscriptHtml: defaultNoscript(labelText, description, commonNavLinks(chinese, locale)),
      };
    }

    const sub = canonicalPath.slice('/browse'.length);
    const subCopy: Record<string, { zhTitle: string; enTitle: string; zhDesc: string; enDesc: string }> = {
      '': {
        zhTitle: '浏览古典钢琴曲库 | Opuslin',
        enTitle: 'Browse Classical Piano Library | Opuslin',
        zhDesc: `浏览 ${stats.playablePieces.toLocaleString('zh-CN')}+ 首免费可听古典钢琴乐谱：按作曲家、时期、体裁、整套作品集与主题歌单快速发现。`,
        enDesc: `Browse ${stats.playablePieces.toLocaleString('en-US')}+ free playable classical piano scores by composer, historical period, genre, complete cycle, and curated playlist on Opuslin.`,
      },
      '/all': {
        zhTitle: '全部可听钢琴曲目 | Opuslin',
        enTitle: 'All Playable Piano Pieces | Opuslin',
        zhDesc: '浏览 Opuslin 谱林全部可听古典钢琴曲目，支持按体裁、时期和曲名筛选，点击即可听全曲并跟谱。',
        enDesc: 'Explore every playable classical piano piece on Opuslin. Filter by genre, period, or title and follow synchronized sheet music free.',
      },
      '/sets': {
        zhTitle: '整套古典钢琴全集 | Opuslin',
        enTitle: 'Complete Classical Piano Sets & Cycles | Opuslin',
        zhDesc: '按原顺序聆听贝多芬奏鸣曲、肖邦夜曲、莫扎特奏鸣曲、舒伯特即兴曲、拉赫玛尼诺夫前奏曲等完整全集。',
        enDesc: 'Listen to complete classical piano cycles in original order — Beethoven Sonatas, Chopin Nocturnes, Mozart Sonatas, Schubert Impromptus, and Rachmaninoff Preludes.',
      },
      '/themes': {
        zhTitle: '跟着乐谱听古典钢琴 | Opuslin',
        enTitle: 'Score-Following Listening Guides | Opuslin',
        zhDesc: '通过精选导赏主题边听边看乐谱：巴赫创意曲与哥德堡变奏曲、肖邦夜曲、舒曼梦幻曲与德彪西月光。',
        enDesc: 'Guided score-following introductions to Bach, Chopin, Schumann, and Debussy piano masterworks on Opuslin.',
      },
      '/genres': {
        zhTitle: '按体裁浏览钢琴曲库 | Opuslin',
        enTitle: 'Classical Piano Music by Genre | Opuslin',
        zhDesc: '按夜曲、奏鸣曲、练习曲、前奏曲、圆舞曲、变奏曲、组曲、赋格等体裁探索古典钢琴作品与免费乐谱。',
        enDesc: 'Explore classical piano scores by genre: nocturnes, sonatas, études, preludes, waltzes, variations, suites, and fugues.',
      },
      '/periods': {
        zhTitle: '按历史时期浏览钢琴曲库 | Opuslin',
        enTitle: 'Classical Piano Music by Historical Period | Opuslin',
        zhDesc: '穿越巴洛克、古典主义、浪漫主义至现代时期，在线免费聆听钢琴经典并同步阅读乐谱。',
        enDesc: 'Explore Baroque, Classical, Romantic, and 20th-century piano repertoire with free playback and synchronized scores.',
      },
      '/scores': {
        zhTitle: '高级曲谱筛选与检索引擎 | Opuslin',
        enTitle: 'Filter & Search Piano Scores | Opuslin',
        zhDesc: '按作曲家、时期、体裁、调式、版本与关键词精确筛选 Opuslin 谱林全库钢琴乐谱。',
        enDesc: 'Filter and search the complete Opuslin piano score archive by composer, period, genre, edition, and catalogue number.',
      },
    };
    const chosen = subCopy[sub] ?? subCopy[''];
    const title = chinese ? zhText(chosen.zhTitle, locale) : chosen.enTitle;
    const description = chinese ? zhText(chosen.zhDesc, locale) : chosen.enDesc;
    return {
      lang: locale,
      ogLocale,
      title,
      description,
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: title,
      ogType: 'website',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            url: absUrl(canonicalPath),
            name: title,
            description,
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
          },
          breadcrumb(
            sub
              ? [
                  ['Opuslin', '/'],
                  [chinese ? zhText('曲库', locale) : 'Library', '/browse'],
                  [title.replace(/\s*\|\s*Opuslin$/, ''), canonicalPath],
                ]
              : [
                  ['Opuslin', '/'],
                  [chinese ? zhText('曲库', locale) : 'Library', '/browse'],
                ],
          ),
        ],
      },
      noscriptHtml: defaultNoscript(title, description, commonNavLinks(chinese, locale)),
    };
  }

  // 10. Public Score Editor / Viewer (/editor, /editor/<id>)
  if (canonicalPath === '/editor') {
    const title = chinese
      ? zhText('在线钢琴乐谱阅读器与演奏编辑器 | Opuslin', locale)
      : 'Online Piano Score Player & Editor (MusicXML / LilyPond / MIDI) | Opuslin';
    const description = chinese
      ? zhText('在浏览器免费阅读、编辑并播放 LilyPond、MusicXML 与 MIDI 钢琴乐谱，支持实时跟谱、和声分析、移调与 AI 表现力演奏。', locale)
      : 'Read, play, transpose, and shape LilyPond, MusicXML, and MIDI piano scores directly in your browser with synchronized score following and expressive playback on Opuslin.';
    return {
      lang: locale,
      ogLocale,
      title,
      description,
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: title,
      ogType: 'website',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebApplication',
            url: absUrl(canonicalPath),
            name: title,
            description,
            applicationCategory: 'MultimediaApplication',
            operatingSystem: 'Any',
            isAccessibleForFree: true,
          },
          breadcrumb([
            ['Opuslin', '/'],
            [chinese ? zhText('乐谱阅读与编辑', locale) : 'Score Editor', canonicalPath],
          ]),
        ],
      },
      noscriptHtml: defaultNoscript(title, description, commonNavLinks(chinese, locale)),
    };
  }

  const editorMatch = /^\/editor\/([A-Za-z0-9_-]{1,128})$/.exec(canonicalPath);
  if (editorMatch) {
    const scoreId = editorMatch[1];
    const featured = featuredAlbums.find((a) => a.score === scoreId);
    if (featured) {
      const pieceTitle = chinese ? zhText(featured.title, locale) : featured.titleEn;
      const artistName = chinese ? zhText(featured.composer, locale) : featured.artist;
      const title = `${pieceTitle} · ${artistName} | Opuslin`;
      const description = chinese
        ? zhText(`在 Opuslin 谱林在线查看并播放${featured.composer}《${featured.title}》（${featured.opus}）钢琴乐谱，支持实时跟谱、和声分析、变速练习与移调。`, locale)
        : `Follow the interactive piano score and play ${featured.titleEn} (${featured.opus}) by ${featured.artist} in your browser on Opuslin.`;
      return {
        lang: locale,
        ogLocale,
        title,
        description,
        canonicalPath,
        image: `${CANONICAL_ORIGIN}/social/${featured.score}.jpg`,
        imageAlt: title,
        ogType: 'music.song',
        ldJson: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'MusicComposition',
              url: absUrl(canonicalPath),
              name: featured.titleEn,
              alternateName: featured.title,
              identifier: featured.opus,
              composer: { '@type': 'Person', name: featured.artist, alternateName: featured.composer },
              description,
            },
            breadcrumb([
              ['Opuslin', '/'],
              [chinese ? zhText('曲库', locale) : 'Library', '/browse'],
              [pieceTitle, canonicalPath],
            ]),
          ],
        },
        noscriptHtml: defaultNoscript(`${pieceTitle} — ${artistName}`, description, commonNavLinks(chinese, locale)),
      };
    }

    const scoreInfo = await lookupScoreSeo(db, scoreId);
    if (scoreInfo) {
      const pieceTitle = chinese ? zhText(scoreInfo.titleZh, locale) : scoreInfo.titleEn;
      const artistName = composerDisplay(scoreInfo.composer, locale);
      const title = `${pieceTitle} · ${artistName} | Opuslin`;
      const description = chinese
        ? zhText(`在 Opuslin 谱林免费查看与聆听${artistName}的《${scoreInfo.titleZh}》钢琴乐谱，支持实时跟谱、和声查看、移调与变速练习。`, locale)
        : `Read and play the piano score for ${scoreInfo.titleEn} by ${seoIndex.composers[scoreInfo.composer]?.[0] || scoreInfo.composer} free in your browser on Opuslin.`;
      return {
        lang: locale,
        ogLocale,
        title,
        description,
        canonicalPath,
        image: DEFAULT_IMAGE,
        imageAlt: title,
        ogType: 'music.song',
        ldJson: {
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'MusicComposition',
              url: absUrl(canonicalPath),
              name: scoreInfo.titleEn,
              ...(scoreInfo.titleZh !== scoreInfo.titleEn ? { alternateName: scoreInfo.titleZh } : {}),
              composer: {
                '@type': 'Person',
                name: seoIndex.composers[scoreInfo.composer]?.[0] || scoreInfo.composer,
              },
              description,
            },
            breadcrumb([
              ['Opuslin', '/'],
              [chinese ? zhText('曲库', locale) : 'Library', '/browse'],
              [pieceTitle, canonicalPath],
            ]),
          ],
        },
        noscriptHtml: defaultNoscript(`${pieceTitle} — ${artistName}`, description, commonNavLinks(chinese, locale)),
      };
    }

    return {
      lang: locale,
      ogLocale,
      title: chinese ? zhText('乐谱阅读与播放 | Opuslin', locale) : 'Piano Score Player | Opuslin',
      description: chinese
        ? zhText('在 Opuslin 谱林在线查看并演奏古典钢琴乐谱。', locale)
        : 'Read and play classical piano sheet music in your browser on Opuslin.',
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: 'Opuslin',
      ogType: 'website',
    };
  }

  // 11. High-intent tool & info pages (/about, /transcribe, /identify)
  if (canonicalPath === '/about') {
    const title = chinese
      ? zhText('关于谱林 Opuslin — 开放的古典钢琴数字图书馆', locale)
      : 'About Opuslin — Open Public Digital Library for Classical Piano';
    const description = chinese
      ? zhText('谱林是一座开放、交互式、可听可翻页的公共古典钢琴数字图书馆。以 AGPLv3 开源，无需付费或广告，免费听全曲、跟谱看和声、用谱架自动翻页。', locale)
      : 'Opuslin is an open-source (AGPLv3), interactive public digital library for classical piano: listen to complete performances, follow synchronized scores and harmony, and practice free in your browser.';
    return {
      lang: locale,
      ogLocale,
      title,
      description,
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: title,
      ogType: 'website',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'AboutPage',
            url: absUrl(canonicalPath),
            name: title,
            description,
            isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` },
            mainEntity: { '@id': `${CANONICAL_ORIGIN}/#organization` },
          },
          breadcrumb([
            ['Opuslin', '/'],
            [chinese ? zhText('关于谱林', locale) : 'About', canonicalPath],
          ]),
        ],
      },
      noscriptHtml: defaultNoscript(title, description, commonNavLinks(chinese, locale)),
    };
  }

  if (canonicalPath === '/transcribe') {
    const title = chinese
      ? zhText('免费在线钢琴听音扒谱（音频转五线谱 / MIDI）| Opuslin', locale)
      : 'Free Browser Piano Audio-to-Score Transcription (AI Sheet Music & MIDI) | Opuslin';
    const description = chinese
      ? zhText('直接在浏览器本地将钢琴录音或音频转为可排版五线谱、MusicXML 与 MIDI，无需上传音频到云端，内置神经转谱引擎。', locale)
      : 'Transcribe piano audio recordings into printable sheet music, MusicXML, and MIDI directly on your device in the browser — free, private, and powered by on-device neural transcription on Opuslin.';
    return {
      lang: locale,
      ogLocale,
      title,
      description,
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: title,
      ogType: 'website',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebApplication',
            url: absUrl(canonicalPath),
            name: title,
            description,
            applicationCategory: 'MultimediaApplication',
            operatingSystem: 'Any',
            isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          },
          breadcrumb([
            ['Opuslin', '/'],
            [chinese ? zhText('听音扒谱', locale) : 'Audio to Score', canonicalPath],
          ]),
        ],
      },
      noscriptHtml: defaultNoscript(title, description, commonNavLinks(chinese, locale)),
    };
  }

  if (canonicalPath === '/identify') {
    const title = chinese
      ? zhText('古典钢琴听音识曲 — 实时定位到具体乐谱小节 | Opuslin', locale)
      : 'Classical Piano Piece Identifier — Recognize Music to the Exact Bar | Opuslin';
    const description = chinese
      ? zhText('通过麦克风或浏览器音频识别古典钢琴作品，不仅告诉你曲名和作曲家，更直接定位到乐谱中的具体小节并立即跟谱聆听。', locale)
      : 'Identify classical piano pieces from your microphone or browser audio directly on your device — pinpoint the exact printed measure and jump straight into the synchronized score on Opuslin.';
    return {
      lang: locale,
      ogLocale,
      title,
      description,
      canonicalPath,
      image: DEFAULT_IMAGE,
      imageAlt: title,
      ogType: 'website',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebApplication',
            url: absUrl(canonicalPath),
            name: title,
            description,
            applicationCategory: 'MultimediaApplication',
            operatingSystem: 'Any',
            isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          },
          breadcrumb([
            ['Opuslin', '/'],
            [chinese ? zhText('听音识曲', locale) : 'Identify Piece', canonicalPath],
          ]),
        ],
      },
      noscriptHtml: defaultNoscript(title, description, commonNavLinks(chinese, locale)),
    };
  }

  // Fallback
  const fallbackTitle = chinese ? zhText('Opuslin 谱林 · 看见音乐', locale) : 'Opuslin · See the Music';
  return {
    lang: locale,
    ogLocale,
    title: fallbackTitle,
    description: chinese
      ? zhText('免费开放的古典钢琴数字图书馆。', locale)
      : 'Free, open public digital library for classical piano.',
    canonicalPath,
    image: DEFAULT_IMAGE,
    imageAlt: fallbackTitle,
    ogType: 'website',
  };
}

function replaceOnce(html: string, pattern: RegExp, replacement: string): string {
  return pattern.test(html) ? html.replace(pattern, () => replacement) : html;
}

export function applySeoToHtml(html: string, meta: RouteSeoMeta): string {
  const canonicalUrl = absUrl(meta.canonicalPath);
  const escTitle = escapeHtml(meta.title);
  const escDesc = escapeHtml(meta.description);
  const escUrl = escapeHtml(canonicalUrl);
  const escImg = escapeHtml(meta.image);
  const escAlt = escapeHtml(meta.imageAlt);
  const robots = escapeHtml(meta.robots ?? 'index, follow');

  let out = html;
  out = replaceOnce(out, /<html\s+lang="[^"]*"/i, `<html lang="${escapeHtml(meta.lang)}"`);
  out = replaceOnce(out, /<title>[\s\S]*?<\/title>/i, `<title>${escTitle}</title>`);
  out = replaceOnce(out, /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${robots}" />`);
  out = replaceOnce(out, /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escDesc}" />`);
  out = replaceOnce(out, /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escUrl}" />`);
  out = replaceOnce(out, /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:type" content="${escapeHtml(meta.ogType)}" />`);
  out = replaceOnce(out, /<meta\s+property="og:locale"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:locale" content="${escapeHtml(meta.ogLocale)}" />`);
  out = replaceOnce(out, /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escUrl}" />`);
  out = replaceOnce(out, /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escTitle}" />`);
  out = replaceOnce(out, /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${escDesc}" />`);
  out = replaceOnce(out, /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${escImg}" />`);
  out = replaceOnce(out, /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image:alt" content="${escAlt}" />`);
  out = replaceOnce(out, /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${escTitle}" />`);
  out = replaceOnce(out, /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:description" content="${escDesc}" />`);
  out = replaceOnce(out, /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${escImg}" />`);
  out = replaceOnce(out, /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image:alt" content="${escAlt}" />`);

  if (meta.ldJson) {
    out = replaceOnce(
      out,
      /<script\s+type="application\/ld\+json"\s+id="opuslin-ld-json">[\s\S]*?<\/script>/i,
      `<script type="application/ld+json" id="opuslin-ld-json">${serializeJsonLd(meta.ldJson)}</script>`,
    );
  } else {
    out = replaceOnce(
      out,
      /<script\s+type="application\/ld\+json"\s+id="opuslin-ld-json">[\s\S]*?<\/script>/i,
      '',
    );
  }

  if (meta.noscriptHtml) {
    out = replaceOnce(
      out,
      /<!--opuslin-noscript-start-->[\s\S]*?<!--opuslin-noscript-end-->/,
      `<!--opuslin-noscript-start--><noscript>${meta.noscriptHtml}</noscript><!--opuslin-noscript-end-->`,
    );
  }

  return out;
}
