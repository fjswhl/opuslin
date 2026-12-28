import { chineseComposerNames } from './composers.ts';
import composerLocales from './composer-locales.json' with { type: 'json' };

const composerSearchVariants = {
  Alkan: ['阿尔坎', '阿爾坎'],
  Szymanowski: ['希曼诺夫斯基', '希曼諾夫斯基'],
  Busoni: ['布索尼'],
  Buxtehude: ['布克斯特胡德'],
  Galuppi: ['加卢皮', '加盧皮'],
  Paradies: ['帕拉迪西', 'Paradisi', 'Pietro Domenico Paradisi'],
  Sweelinck: ['斯韦林克', '斯韋林克'],
  Blumenfeld: ['布卢门费尔德', '布盧門費爾德'],
  Daquin: ['达坎', '達坎'],
  Farrenc: ['法朗克'],
  Frescobaldi: ['弗雷斯科巴尔迪'],
  Froberger: ['弗罗伯格', '弗羅伯格'],
  Godowsky: ['戈多夫斯基'],
  Gottschalk: ['戈特沙尔克', '戈特沙爾克'],
  'Jacquet de La Guerre': ['雅凯·德·拉·盖尔', '雅凯'],
  Kosenko: ['科森科'],
  Respighi: ['雷斯皮基'],
  Rheinberger: ['赖因贝格尔', '賴因貝格爾'],
  Seixas: ['塞萨斯', '塞薩斯'],
};

export const CATEGORY_SEARCH_ALIASES = {
  essentials: ['经典必听', '經典必聽', 'essentials', '定番名曲', '필수 명곡', 'klassiker', 'incontournables'],
  mood: ['场景心境', '場景心境', 'moods', 'moments', '気分', 'シーン', '무드', 'stimmung', 'humeurs'],
  style: ['风格漫游', '風格漫遊', 'styles', 'eras', 'スタイル', '스타일', 'stile'],
  learning: ['学琴与亲子', '學琴與親子', 'learning', 'family', '練習', '親子', '연습', 'lernen', 'apprentissage'],
};

export const GENRE_SEARCH_ALIASES = {
  nocturne: ['夜曲', 'nocturnes', 'ノクターン', '녹턴', 'notturno'],
  sonata: ['奏鸣曲', '奏鳴曲', 'sonatas', 'sonatina', 'sonatinas', '小奏鸣曲', '小奏鳴曲', 'ソナタ', '소나타'],
  prelude: ['前奏曲', 'preludes', 'préludes', 'プレリュード', '전주곡'],
  suite: ['组曲', '組曲', 'suites', 'partita', 'partitas', '帕蒂塔', '모음곡'],
  study: ['练习曲', '練習曲', 'etude', 'etudes', 'étude', 'études', 'エチュード', '연습곡'],
  variation: ['变奏曲', '變奏曲', 'variations', '変奏曲', '변주곡'],
  impromptu: ['即兴曲', '即興曲', 'impromptus', '즉흥곡'],
};

export function allComposerSearchAliases(id) {
  const names = [
    chineseComposerNames[id],
    composerLocales.composers['zh-TW'][id],
    composerLocales.composers.ja[id],
    composerLocales.composers.ko[id],
    ...(composerSearchVariants[id] ?? []),
  ];
  return names.filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i);
}

export function normalizeComposerKey(value) {
  return String(value ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\p{Script=Latin}+/gu, (word) => word.normalize('NFKD').replace(/\p{M}/gu, ''))
    .replaceAll('ł', 'l')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeSearch(text) {
  const norm = String(text ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\p{Script=Latin}+/gu, (word) => word.normalize('NFKD').replace(/\p{M}/gu, ''))
    .replaceAll('ł', 'l')
    .replace(/opus/g, 'op')
    .replace(/\bkv(?=\W*\d)/g, 'k');
  return (
    norm.match(
      /\d+|[\p{Script=Han}]|[\p{Script=Hiragana}\p{Script=Katakana}ー]+|[\p{Script=Hangul}]+|[\p{Script=Latin}]+/gu,
    ) ?? []
  );
}

export function quoteFtsTerm(term) {
  return '"' + String(term).replaceAll('"', '""') + '"';
}

function buildSearchTextFromParts(parts) {
  const uniqueTokens = [...new Set(tokenizeSearch(parts.join(' ')))];
  return uniqueTokens.length ? ' ' + uniqueTokens.join(' ') + ' ' : ' ';
}

export function computePlaylistSearchText(playlist) {
  const parts = [
    playlist.id,
    playlist.category,
    ...(CATEGORY_SEARCH_ALIASES[playlist.category] ?? []),
    playlist.title,
    playlist.tagline ?? '',
    playlist.description ?? '',
  ];
  for (const entry of Object.values(playlist.i18n ?? {})) {
    if (entry?.title) parts.push(entry.title);
    if (entry?.tagline) parts.push(entry.tagline);
    if (entry?.description) parts.push(entry.description);
  }
  for (const tr of playlist.tracks ?? []) {
    parts.push(
      tr.id ?? '',
      tr.titleZh ?? '',
      tr.titleEn ?? '',
      tr.subtitleZh ?? '',
      tr.subtitleEn ?? '',
      tr.composer ?? '',
      ...allComposerSearchAliases(tr.composer ?? ''),
    );
  }
  return buildSearchTextFromParts(parts);
}

export function computeSetSearchText(set) {
  const parts = [
    set.id,
    set.albumId ?? '',
    set.kind ?? '',
    set.genre ?? '',
    ...(GENRE_SEARCH_ALIASES[set.genre] ?? []),
    set.composer ?? '',
    ...allComposerSearchAliases(set.composer ?? ''),
    set.title ?? '',
    set.enTitle ?? '',
    set.caption ?? '',
  ];
  for (const entry of Object.values(set.i18n ?? {})) {
    if (entry?.title) parts.push(entry.title);
    if (entry?.caption) parts.push(entry.caption);
  }
  return buildSearchTextFromParts(parts);
}

export function computeGuideSearchText(guide) {
  const parts = [
    guide.id,
    guide.scoreId ?? '',
    guide.albumId ?? '',
    guide.composer ?? '',
    ...allComposerSearchAliases(guide.composer ?? ''),
    guide.pieceZh ?? '',
    guide.pieceEn ?? '',
    guide.title ?? '',
    guide.note ?? '',
  ];
  for (const entry of Object.values(guide.i18n ?? {})) {
    if (entry?.title) parts.push(entry.title);
    if (entry?.note) parts.push(entry.note);
    if (entry?.piece) parts.push(entry.piece);
  }
  return buildSearchTextFromParts(parts);
}
