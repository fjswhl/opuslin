import source from '../../../catalog/works/composers.tsv?raw';
import translations from '../../../catalog/works/composer-zh.tsv?raw';
import { chineseComposerNames, publicComposer } from '../../../catalog/composers';
import {
  allComposerSearchAliases,
  localizedComposerName,
  toTraditionalCatalogText,
} from '../../../catalog/composerLocales';
import { composerName } from '../../engine/presets';
import { getLocale, type Locale } from '../../i18n';

function pairs(file: string) {
  return file
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((row) => {
      const [key, value] = row.split('\t');
      return [key, value] as const;
    });
}

// Catalogue authors use "surname, given names". Retain the full key for
// exact attribution, including different members of the Bach family.
const authors = new Map(pairs(source));
const ids = new Map([...authors].map(([key, value]) => [value, key]));
const chinese = new Map(pairs(translations));

export function composerId(author: string) {
  return ids.get(author) ?? '@' + author;
}
// Some editions credit the same author under different abbreviations.
export function canonicalComposer(id: string) {
  const author = authors.get(id);
  return author ? composerId(author) : id;
}
export function catalogueAuthor(id: string) {
  return id.startsWith('@') ? id.slice(1) : authors.get(id);
}
export function composerNames(id: string, locale: Locale = getLocale()) {
  const author = catalogueAuthor(id);
  const full = author ? author.split(', ').reverse().join(' ') : publicComposer(id);
  const zh = chineseComposerNames[id] ?? (author && chinese.get(author));
  const localized =
    localizedComposerName(id, locale) ??
    (locale === 'zh-CN' ? zh : locale === 'zh-TW' && zh ? toTraditionalCatalogText(zh) : undefined);
  const aliases = [...new Set([...allComposerSearchAliases(id), ...(zh ? [zh] : [])])];
  return { full, zh, localized, aliases, short: id.startsWith('@') ? full : composerName(id) };
}
