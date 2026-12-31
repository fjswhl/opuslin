import { formatMessage, isChineseLocale, type Locale } from '../i18n/catalog';
import { localizeCatalogText } from '../../catalog/composerLocales';
import { facets } from '../../catalog/discovery';
import { genres } from '../components/repertoire/browseIndex';
import { browseSubpath, canonicalPathname, editorHref, pageTitles } from '../navigation';
import { albums as featuredAlbums } from '../store/featured';
import { recordHref } from '../store/listeningHistory';
import { type RouteSeoContext, type SeoMetaInput } from './seo';
import {
  absoluteUrl,
  buildBreadcrumbLd,
  buildCollectionPageLd,
  buildMusicCompositionLd,
  buildSiteGraph,
  buildWebApplicationLd,
  CANONICAL_ORIGIN,
  DEFAULT_SOCIAL_IMAGE,
  OG_LOCALES,
} from './seoShared';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  if (el.getAttribute('content') !== content) el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  if (el.getAttribute('href') !== href) el.setAttribute('href', href);
}

function syncJsonLd(ldJson: Record<string, unknown> | null | undefined) {
  if (ldJson === undefined) return;
  const existing = document.getElementById('opuslin-ld-json');
  if (ldJson === null) {
    existing?.remove();
    return;
  }
  const serialized = JSON.stringify(ldJson);
  if (existing) {
    if (existing.textContent !== serialized) existing.textContent = serialized;
    return;
  }
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.id = 'opuslin-ld-json';
  script.textContent = serialized;
  document.head.appendChild(script);
}

export function applyDocumentSeo(meta: SeoMetaInput) {
  const canonicalUrl = absoluteUrl(meta.canonicalPath);
  const image = meta.image ?? DEFAULT_SOCIAL_IMAGE;
  const imageAlt = meta.imageAlt ?? meta.title;

  document.documentElement.lang = meta.locale;
  document.title = meta.title;

  upsertMeta('name', 'robots', meta.robots ?? 'index, follow');
  upsertMeta('name', 'description', meta.description);
  upsertCanonical(canonicalUrl);
  upsertMeta('property', 'og:type', meta.ogType ?? 'website');
  upsertMeta('property', 'og:locale', OG_LOCALES[meta.locale] ?? 'en_US');
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:image', image);
  upsertMeta('property', 'og:image:alt', imageAlt);
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);
  upsertMeta('name', 'twitter:image', image);
  upsertMeta('name', 'twitter:image:alt', imageAlt);
  syncJsonLd(meta.ldJson);
}

function buildToolRouteSeo(
  locale: Locale,
  title: string,
  description: string,
  canonicalPath: string,
  breadcrumbLabel: string,
): SeoMetaInput {
  return {
    locale,
    title,
    description,
    canonicalPath,
    ldJson: {
      '@context': 'https://schema.org',
      '@graph': [
        buildWebApplicationLd({ canonicalPath, name: title, description }),
        buildBreadcrumbLd([
          ['Opuslin', '/'],
          [breadcrumbLabel, canonicalPath],
        ]),
      ],
    },
  };
}

function buildBrowseCollectionSeo(
  locale: Locale,
  title: string,
  description: string,
  canonicalPath: string,
  name: string,
  robots?: string,
): SeoMetaInput {
  return {
    locale,
    title,
    description,
    canonicalPath,
    ...(robots ? { robots } : {}),
    ldJson: {
      '@context': 'https://schema.org',
      '@graph': [
        buildCollectionPageLd({ canonicalPath, name: title, description }),
        buildBreadcrumbLd([
          ['Opuslin', '/'],
          [formatMessage(locale, '曲库'), '/browse'],
          [name, canonicalPath],
        ]),
      ],
    },
  };
}

export function buildBaseRouteSeo({
  locale,
  page,
  pathname,
  record,
  editorTitle,
  editorArtist,
  selectedPresetId,
}: RouteSeoContext): SeoMetaInput {
  const chinese = isChineseLocale(locale);
  const zh = (text: string) => localizeCatalogText(text, locale);
  const cleanPath = canonicalPathname(pathname);

  if (page === 'notFound') {
    return {
      locale,
      title: `${formatMessage(locale, pageTitles.notFound)} | Opuslin`,
      description: chinese
        ? zh('链接可能已失效，或此页面不存在。欢迎返回 Opuslin 谱林浏览古典钢琴曲库。')
        : 'This page could not be found on Opuslin. Return to discover or browse the classical piano library.',
      canonicalPath: cleanPath || '/',
      robots: 'noindex',
      ldJson: null,
    };
  }

  if (page === 'records' || page === 'profile' || page === 'studio' || page === 'stand') {
    return {
      locale,
      title: `${formatMessage(locale, pageTitles[page])} | Opuslin`,
      description: chinese
        ? zh('在 Opuslin 谱林浏览器内管理个人收藏、打开谱架或试听演奏。')
        : 'Manage your library, open the fullscreen music stand, or listen in the Opuslin studio.',
      canonicalPath: cleanPath,
      robots: 'noindex',
      ldJson: null,
    };
  }

  if (page === 'library') {
    const title = formatMessage(locale, 'Opuslin 谱林 · 看见音乐');
    const description = chinese
      ? zh(
          'Opuslin 谱林是免费开放的古典钢琴数字图书馆。在线聆听完整钢琴演奏、实时跟谱看和声，支持浏览器本地听音扒谱与识曲。',
        )
      : 'Opuslin is a free, open digital library for classical piano. Listen to 3,100+ complete performances, follow synchronized sheet music and harmony in real time, or transcribe and practice in your browser.';
    return {
      locale,
      title,
      description,
      canonicalPath: '/',
      ogType: 'website',
      ldJson: buildSiteGraph(description),
    };
  }

  if (page === 'listen') {
    const item = featuredAlbums[record] ?? featuredAlbums[0];
    const pieceTitle = formatMessage(locale, item.title);
    const title = `${pieceTitle} · ${item.artist} | Opuslin`;
    const description = chinese
      ? zh(
          `${item.note} 在 Opuslin 谱林完整聆听${item.composer}《${item.title}》（${item.opus}）并实时跟谱看和声。`,
        )
      : `${formatMessage(locale, item.note)} Listen to ${item.artist}’s ${item.titleEn} (${item.opus}) and follow the score on Opuslin.`;
    const path = recordHref(record);
    return {
      locale,
      title,
      description,
      canonicalPath: path,
      ogType: 'music.song',
      image: `${CANONICAL_ORIGIN}/social/${item.score}.jpg`,
      imageAlt: title,
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'MusicRecording',
            url: absoluteUrl(path),
            name: `${item.titleEn} (${item.opus})`,
            alternateName: item.title,
            byArtist: { '@type': 'Person', name: item.artist, alternateName: item.composer },
            image: `${CANONICAL_ORIGIN}/social/${item.score}.jpg`,
            description,
            isAccessibleForFree: true,
          },
          buildBreadcrumbLd([
            ['Opuslin', '/'],
            [formatMessage(locale, '精选演奏'), '/picks'],
            [pieceTitle, path],
          ]),
        ],
      },
    };
  }

  if (page === 'picks') {
    const title = `${formatMessage(locale, '六首钢琴曲，六种听法')} | Opuslin`;
    const description = chinese
      ? zh('从巴赫、莫扎特、肖邦到德彪西与萨蒂，聆听六首完整古典钢琴演奏并实时同步跟谱看和声。')
      : 'From Bach to Satie, listen to six complete classical piano performances and follow the synchronized score and harmony in real time on Opuslin.';
    return {
      locale,
      title,
      description,
      canonicalPath: '/picks',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          buildCollectionPageLd({ canonicalPath: '/picks', name: title, description }),
          buildBreadcrumbLd([
            ['Opuslin', '/'],
            [formatMessage(locale, '精选演奏'), '/picks'],
          ]),
        ],
      },
    };
  }

  if (page === 'about') {
    const aboutLabel = formatMessage(locale, pageTitles.about);
    const title = `${aboutLabel} | Opuslin`;
    const description = chinese
      ? zh(
          '谱林是一座开放、交互式、可听可翻页的公共古典钢琴数字图书馆。以 AGPLv3 开源，免费听全曲、跟谱看和声、用谱架自动翻页。',
        )
      : 'Opuslin is an open-source (AGPLv3), interactive public digital library for classical piano: free complete listening, synchronized scores, and practice tools in your browser.';
    return {
      locale,
      title,
      description,
      canonicalPath: '/about',
      ldJson: {
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'AboutPage', url: `${CANONICAL_ORIGIN}/about`, name: title, description },
          buildBreadcrumbLd([
            ['Opuslin', '/'],
            [aboutLabel, '/about'],
          ]),
        ],
      },
    };
  }

  if (page === 'transcribe') {
    const label = formatMessage(locale, pageTitles.transcribe);
    const title = `${label} | Opuslin`;
    const description = chinese
      ? zh('直接在浏览器本地将钢琴录音或音频转为五线谱、MusicXML 与 MIDI，无需上传音频到云端。')
      : 'Transcribe piano recordings into sheet music, MusicXML, and MIDI directly on your device in the browser on Opuslin.';
    return buildToolRouteSeo(locale, title, description, '/transcribe', label);
  }

  if (page === 'identify') {
    const label = formatMessage(locale, pageTitles.identify);
    const title = `${label} | Opuslin`;
    const description = chinese
      ? zh('通过麦克风或浏览器音频识别古典钢琴曲目，直接定位到乐谱中的具体小节并立即跟谱聆听。')
      : 'Identify classical piano pieces from microphone or browser audio on your device and jump straight to the exact printed measure on Opuslin.';
    return buildToolRouteSeo(locale, title, description, '/identify', label);
  }

  if (page === 'editor') {
    const canonicalPath = editorHref(selectedPresetId);
    const title = editorTitle
      ? editorArtist
        ? `${editorTitle} · ${editorArtist} | Opuslin`
        : `${editorTitle} | Opuslin`
      : `${formatMessage(locale, pageTitles.editor)} | Opuslin`;
    const description = editorTitle
      ? chinese
        ? zh(
            `在 Opuslin 谱林免费查看并播放${editorArtist ? editorArtist + '的' : ''}《${editorTitle}》钢琴乐谱，支持实时跟谱、和声分析与变速移调。`,
          )
        : `Follow the interactive piano score and play ${editorTitle}${editorArtist ? ' by ' + editorArtist : ''} free in your browser on Opuslin.`
      : chinese
        ? zh(
            '在浏览器免费阅读、编辑并播放 LilyPond、MusicXML 与 MIDI 钢琴乐谱，支持实时跟谱、和声分析与移调。',
          )
        : 'Read, play, transpose, and shape LilyPond, MusicXML, and MIDI piano scores directly in your browser on Opuslin.';
    const featured = selectedPresetId
      ? featuredAlbums.find((a) => a.score === selectedPresetId)
      : undefined;
    return {
      locale,
      title,
      description,
      canonicalPath,
      ogType: editorTitle ? 'music.song' : 'website',
      image: featured ? `${CANONICAL_ORIGIN}/social/${featured.score}.jpg` : DEFAULT_SOCIAL_IMAGE,
      ldJson: editorTitle
        ? {
            '@context': 'https://schema.org',
            '@graph': [
              buildMusicCompositionLd({
                canonicalPath,
                name: editorTitle,
                ...(editorArtist ? { composer: { name: editorArtist } } : {}),
                description,
              }),
              buildBreadcrumbLd([
                ['Opuslin', '/'],
                [formatMessage(locale, '曲库'), '/browse'],
                [editorTitle, canonicalPath],
              ]),
            ],
          }
        : undefined,
    };
  }

  if (page === 'browse') {
    const sub = browseSubpath(cleanPath);
    if (sub?.startsWith('genre/')) {
      const gid = sub.slice(6);
      const genreKey = Object.hasOwn(genres, gid) ? genres[gid] : undefined;
      const name = formatMessage(locale, genreKey ?? '曲库');
      const title = `${name} — ${formatMessage(locale, '免费乐谱与完整演奏')} | Opuslin`;
      const description = chinese
        ? zh(`在 Opuslin 谱林浏览并免费聆听${name}，支持实时乐谱同步跟随与和声显示。`)
        : `Explore and listen to ${name.toLowerCase()} on Opuslin with synchronized sheet music and harmony.`;
      return buildBrowseCollectionSeo(locale, title, description, cleanPath, name);
    }
    if (sub?.startsWith('period/')) {
      const pid = sub.slice(7);
      const periodKey = Object.hasOwn(facets.period, pid)
        ? facets.period[pid as keyof typeof facets.period]
        : undefined;
      const name = formatMessage(locale, periodKey ?? '曲库');
      const title = `${name} | Opuslin`;
      const description = chinese
        ? zh(`按历史时期浏览${name}，在 Opuslin 谱林免费听全曲并实时跟谱。`)
        : `Browse ${name} on Opuslin — listen to complete piano performances and follow synchronized scores.`;
      return buildBrowseCollectionSeo(
        locale,
        title,
        description,
        cleanPath,
        name,
        pid === 'unknown' ? 'noindex, follow' : undefined,
      );
    }
  }

  const title = `${formatMessage(locale, pageTitles[page])} | Opuslin`;
  const description = chinese
    ? zh('在 Opuslin 谱林免费聆听古典钢琴完整演奏，浏览作曲家、作品集、播放列表与可听乐谱目录。')
    : 'Browse classical piano composers, albums, curated playlists, and playable sheet music free on Opuslin.';
  return {
    locale,
    title,
    description,
    canonicalPath: cleanPath,
  };
}
