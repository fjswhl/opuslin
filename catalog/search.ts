import translations from './score-titles.json';

// A published edition keeps its ID, source metadata and original file.
const titles = new Map(Object.entries(translations));

export function localizeScore<T extends { id: string }>(score: T): T {
  const title = titles.get(score.id);
  return title ? { ...score, name: title.name, nameEn: title.nameEn } : score;
}

export function scoreSearchNames(id: string, composer = '') {
  const title = titles.get(id);
  // A Chinese surname and title can be typed together without a space.
  return title ? [composer + title.name, title.nameEn, title.aliases].join(' ') : '';
}

// Generated work and album entries already carry both display names.
export function editionSearchNames([id, name, en]: [string, string, string]) {
  return [name, en, titles.get(id)?.aliases];
}

// Use the same tokenization in the Worker catalog, preview shelf and saved library.
// Match unaccented names and catalog numbers such as "BWV846" and "BWV 846".
export function normalizeSearch(value: string) {
  return value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[.·_–《》-]/g, ' ')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/\s+/g, ' ');
}

export function searchTerms(query: string) {
  return normalizeSearch(query).split(' ').filter(Boolean);
}
