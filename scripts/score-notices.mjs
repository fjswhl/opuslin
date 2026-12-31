import { readFileSync, readdirSync } from 'node:fs';

const read = (file) => readFileSync(file, 'utf8');
const scores = (file) => JSON.parse(read(file)).scores;

// The original seed predates edition manifests. Keep the attribution embedded in
// the LilyPond source alongside its matching Mutopia page and the local filename.
function seedCredit(score) {
  if (!score.file.endsWith('.ly'))
    return 'See catalog/seed/files/mandopop/SOURCES.md. Review the rights in the underlying music separately.';
  const text = read('catalog/seed/files/' + score.file);
  const id = text.match(/footer\s*=\s*"Mutopia-[\d/]+-(\d+)"/)?.[1];
  const terms = text.match(/^\s*(?:copyright|license)\s*=\s*"([^"]+)"/m)?.[1];
  const maintainer = text.match(/^\s*maintainer\s*=\s*"([^"]+)"/m)?.[1];
  const cc = terms?.match(/^Creative Commons Attribution(-ShareAlike)? ([\d.]+)$/);
  return [
    maintainer,
    id && 'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=' + id,
    terms ?? 'No separate license specified in this file.',
    cc && 'https://creativecommons.org/licenses/' + (cc[1] ? 'by-sa' : 'by') + '/' + cc[2] + '/',
  ]
    .filter(Boolean)
    .join('\n');
}

export function scoreNotices() {
  const entries = [
    'Opuslin • Score credits for this build',
    'Search by score ID. Credits and editorial notes retain their source language. Catalog updates after this build may change the live selection. See each score’s credits for the current edition.',
  ];
  const manifests = readdirSync('catalog/collections')
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => 'catalog/collections/' + f);
  for (const file of [
    ...manifests,
    'catalog/works/editions/manifest.json',
    'catalog/seed/manifest.json',
  ]) {
    entries.push('=== ' + file + ' ===');
    for (const s of scores(file)) {
      const title = [s.id, s.composer, s.nameEn || s.name].filter(Boolean).join(' • ');
      if (file === 'catalog/seed/manifest.json') {
        entries.push([title, 'catalog/seed/files/' + s.file, seedCredit(s)].join('\n'));
        continue;
      }
      if (!s.license || !s.sourceUrl) throw new Error('Missing license or source for ' + s.id);
      const lines = [
        title,
        s.edition,
        s.sourceName,
        s.creditEn || s.credit,
        s.transcriber,
        s.arranger && 'Arranged by ' + s.arranger,
        s.uploader && 'Uploader: ' + s.uploader,
        s.sourceUrl,
        ...(s.sourceUrls ?? []),
        s.upstream,
        s.license,
        s.licenseUrl,
        s.sourceLicenseUrl,
        s.adaptation,
        s.sourceAdaptation,
        s.changes,
      ];
      entries.push([...new Set(lines.filter(Boolean))].join('\n'));
    }
  }
  return entries.join('\n\n') + '\n';
}
