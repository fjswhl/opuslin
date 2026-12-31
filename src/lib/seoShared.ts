// Pure shared SEO primitives used by the browser client, Cloudflare Worker,
// Vite plugins, and Node scripts. Keep pure ES2024 with zero DOM/React/Worker imports.
import type { Locale } from '../i18n/catalog';

export const CANONICAL_ORIGIN = 'https://opuslin.uk';
export const DEFAULT_SOCIAL_IMAGE = `${CANONICAL_ORIGIN}/social/opuslin.jpg`;

export const OG_LOCALES: Record<Locale, string> = {
  en: 'en_US',
  'zh-CN': 'zh_CN',
  'zh-TW': 'zh_TW',
  ja: 'ja_JP',
  ko: 'ko_KR',
  de: 'de_DE',
  fr: 'fr_FR',
};

export interface GenreLabel {
  en: string;
  zh: string;
}

export const GENRE_LABELS: Record<string, GenreLabel> = {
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

export interface EraLabel {
  en: string;
  zh: string;
  span: string;
}

export const ERA_LABELS: Record<string, EraLabel> = {
  baroque: {
    en: 'Baroque Piano & Keyboard Music',
    zh: '巴洛克时期钢琴与键盘作品',
    span: '1600–1750',
  },
  classical: { en: 'Classical Period Piano Music', zh: '古典时期钢琴作品', span: '1750–1820' },
  romantic: { en: 'Romantic Period Piano Music', zh: '浪漫时期钢琴作品', span: '1820–1900' },
  modern: { en: '20th-Century & Modern Piano Music', zh: '1900 年以来现代钢琴作品', span: '1900–' },
  unknown: { en: 'Piano Works (Period Pending Review)', zh: '时期待考订作品', span: '' },
};

export function absoluteUrl(path: string): string {
  return CANONICAL_ORIGIN + (path.startsWith('/') ? path : '/' + path);
}

export function buildBreadcrumbLd(
  items: readonly [name: string, path: string][],
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: absoluteUrl(path),
    })),
  };
}

export interface SiteGraphOptions {
  includePublisher?: boolean;
  includeWebApplication?: boolean;
}

export function buildSiteGraph(
  description: string,
  options: SiteGraphOptions = {},
): Record<string, unknown> {
  const { includePublisher = false, includeWebApplication = false } = options;
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'WebSite',
      '@id': `${CANONICAL_ORIGIN}/#website`,
      name: 'Opuslin',
      alternateName: '谱林',
      url: `${CANONICAL_ORIGIN}/`,
      description,
      inLanguage: ['en', 'zh-CN', 'zh-TW', 'ja', 'ko', 'de', 'fr'],
      ...(includePublisher ? { publisher: { '@id': `${CANONICAL_ORIGIN}/#organization` } } : {}),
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
  ];
  if (includeWebApplication) {
    graph.push({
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
    });
  }
  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export interface CollectionPageLdOptions {
  canonicalPath: string;
  name: string;
  description: string;
  id?: string;
  includeWebsitePartOf?: boolean;
  mainEntity?: Record<string, unknown>;
}

export function buildCollectionPageLd({
  canonicalPath,
  name,
  description,
  id,
  includeWebsitePartOf = false,
  mainEntity,
}: CollectionPageLdOptions): Record<string, unknown> {
  return {
    '@type': 'CollectionPage',
    ...(id ? { '@id': id } : {}),
    url: absoluteUrl(canonicalPath),
    name,
    description,
    ...(includeWebsitePartOf ? { isPartOf: { '@id': `${CANONICAL_ORIGIN}/#website` } } : {}),
    ...(mainEntity ? { mainEntity } : {}),
  };
}

export interface WebApplicationLdOptions {
  canonicalPath: string;
  name: string;
  description: string;
  includeFreeOffer?: boolean;
}

export function buildWebApplicationLd({
  canonicalPath,
  name,
  description,
  includeFreeOffer = false,
}: WebApplicationLdOptions): Record<string, unknown> {
  return {
    '@type': 'WebApplication',
    url: absoluteUrl(canonicalPath),
    name,
    description,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    ...(includeFreeOffer ? { offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } } : {}),
  };
}

export interface MusicCompositionComposer {
  name: string;
  alternateName?: string;
  url?: string;
}

export interface MusicCompositionLdOptions {
  canonicalPath: string;
  name: string;
  description: string;
  id?: string;
  alternateName?: string;
  identifier?: string;
  musicalKey?: string;
  dateCreated?: string;
  composer?: MusicCompositionComposer;
}

export function buildMusicCompositionLd({
  canonicalPath,
  name,
  description,
  id,
  alternateName,
  identifier,
  musicalKey,
  dateCreated,
  composer,
}: MusicCompositionLdOptions): Record<string, unknown> {
  return {
    '@type': 'MusicComposition',
    ...(id ? { '@id': id } : {}),
    url: absoluteUrl(canonicalPath),
    name,
    ...(alternateName ? { alternateName } : {}),
    ...(identifier ? { identifier } : {}),
    ...(musicalKey ? { musicalKey } : {}),
    ...(dateCreated ? { dateCreated } : {}),
    ...(composer
      ? {
          composer: {
            '@type': 'Person',
            name: composer.name,
            ...(composer.alternateName ? { alternateName: composer.alternateName } : {}),
            ...(composer.url ? { url: composer.url } : {}),
          },
        }
      : {}),
    description,
  };
}
