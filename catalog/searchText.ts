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
