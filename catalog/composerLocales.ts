import { chineseComposerNames, publicComposer } from './composers';
import data from './composer-locales.json';
import type { Locale } from '../src/i18n/catalog';

export const composerNamesByLocale: Record<'zh-TW' | 'ja' | 'ko', Record<string, string>> = data.composers;

const s2tPhrases = data.s2tPhrases as [string, string][];
const s2tMap = new Map<string, string>();
for (let i = 0; i < data.s2tPairs.length; i += 2) {
  if (data.s2tPairs[i] !== data.s2tPairs[i + 1]) s2tMap.set(data.s2tPairs[i], data.s2tPairs[i + 1]);
}

export function toTraditionalCatalogText(text: string): string {
  if (!text) return text;
  let out = text;
  for (const [s, tr] of s2tPhrases) {
    if (out.includes(s)) out = out.replaceAll(s, tr);
  }
  let res = '';
  for (const ch of out) res += s2tMap.get(ch) ?? ch;
  return res;
}

export function localizeCatalogText(text: string, locale: Locale): string {
  return locale === 'zh-TW' ? toTraditionalCatalogText(text) : text;
}

export function localizedComposerName(id: string, locale: Locale): string | undefined {
  if (locale === 'zh-CN') return chineseComposerNames[id];
  if (locale === 'zh-TW') {
    return composerNamesByLocale['zh-TW'][id]
      ?? (chineseComposerNames[id] ? toTraditionalCatalogText(chineseComposerNames[id]) : undefined);
  }
  if (locale === 'ja') return composerNamesByLocale.ja[id];
  if (locale === 'ko') return composerNamesByLocale.ko[id];
  return undefined;
}

export function displayComposerName(id: string, locale: Locale): string {
  return localizedComposerName(id, locale) || publicComposer(id);
}

const composerSearchVariants: Record<string, readonly string[]> = {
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

export function allComposerSearchAliases(id: string): string[] {
  const names = [
    chineseComposerNames[id],
    composerNamesByLocale['zh-TW'][id],
    composerNamesByLocale.ja[id],
    composerNamesByLocale.ko[id],
    ...(composerSearchVariants[id] ?? []),
  ];
  return names.filter((v, i, arr): v is string => Boolean(v) && arr.indexOf(v) === i);
}
