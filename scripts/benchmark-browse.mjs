#!/usr/bin/env node
/**
 * Repeatable benchmark for catalog search and browse filter/sort passes
 * against catalog/works/albums.json.
 *
 * Usage:
 *   node scripts/benchmark-browse.mjs [--iterations=40] [--dump-golden=/tmp/golden.json]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { join } from 'node:path';
import { createServer } from 'vite';

const args = process.argv.slice(2);
const iterArg = args.find((a) => a.startsWith('--iterations='));
const dumpArg = args.find((a) => a.startsWith('--dump-golden='));
const iterations = iterArg ? Number(iterArg.split('=')[1]) : 40;
const dumpGoldenPath = dumpArg ? dumpArg.split('=')[1] : undefined;

function percentile(sorted, p) {
  const idx = Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p));
  return sorted[idx];
}

function measure(label, fn, runs = iterations, warmup = 5) {
  for (let i = 0; i < warmup; i++) fn();
  const times = [];
  for (let i = 0; i < runs; i++) {
    const start = performance.now();
    fn();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  const median = percentile(times, 0.5);
  const p95 = percentile(times, 0.95);
  console.log(`${label.padEnd(42)} median=${median.toFixed(2)} ms  p95=${p95.toFixed(2)} ms`);
  return { label, median, p95 };
}

const server = await createServer({
  root: process.cwd(),
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  const { indexAlbums, matchAlbums } = await server.ssrLoadModule(
    '/src/components/repertoire/albumIndex.ts',
  );
  const { piecesFor, searchCatalogue, inCycleOrder, genres, eras } = await server.ssrLoadModule(
    '/src/components/repertoire/browseIndex.ts',
  );
  const { composerName } = await server.ssrLoadModule('/src/engine/presets.ts');

  const rawAlbums = JSON.parse(
    readFileSync(join(process.cwd(), 'catalog/works/albums.json'), 'utf8'),
  );
  const tIndex0 = performance.now();
  const index = indexAlbums(structuredClone(rawAlbums), {});
  const tIndex1 = performance.now();
  const data = piecesFor(index, 'zh-CN');
  const tPieces1 = performance.now();

  console.log(
    `Catalog: ${index.entries.length} albums, ${index.cycles.size} cycles, ${data.pieces.length} pieces ` +
      `(indexAlbums=${(tIndex1 - tIndex0).toFixed(1)} ms, piecesFor=${(tPieces1 - tIndex1).toFixed(1)} ms)`,
  );

  for (const term of ['a', 'op', 'chopin nocturne']) {
    const sample = searchCatalogue(data, term, [], 'zh-CN');
    measure(
      `searchCatalogue("${term}") [${sample.results.length}r/${sample.composers.length}c]`,
      () => searchCatalogue(data, term, [], 'zh-CN'),
    );
  }

  // Simulate Browser filter/sort passes (all pieces sorted by name, and nocturne genre page)
  const collator = new Intl.Collator('zh-CN', { numeric: true });
  measure('Browser filter+sort (all, order=name)', () => {
    const available = data.pieces.slice();
    const composers = [...new Set(available.map((p) => p.composer))].sort((a, b) =>
      composerName(a).localeCompare(composerName(b)),
    );
    const matches = inCycleOrder(available.slice(), '');
    matches.sort((a, b) => collator.compare(a.name, b.name));
    return composers.length + matches.length;
  });

  measure('Browser filter+sort (genre=nocturne)', () => {
    const available = data.pieces.filter((p) => p.genres.includes('nocturne'));
    const composers = [...new Set(available.map((p) => p.composer))].sort((a, b) =>
      composerName(a).localeCompare(composerName(b)),
    );
    const matches = inCycleOrder(available.slice(), 'nocturne');
    return composers.length + matches.length;
  });

  // Also measure Genres + Eras counts (linear vs precomputed if available)
  measure('Genres+Eras multi-pass linear counts', () => {
    let total = 0;
    for (const id of Object.keys(genres))
      total += data.pieces.filter((p) => p.genres.includes(id)).length;
    for (const id of Object.keys(eras))
      total += data.pieces.filter((p) => p.periods.includes(id)).length;
    total += data.pieces.filter((p) => p.periods.includes('unknown')).length;
    return total;
  });

  if (data.genreCounts && data.periodCounts) {
    measure('Genres+Eras precomputed Map counts', () => {
      let total = 0;
      for (const id of Object.keys(genres)) total += data.genreCounts.get(id) ?? 0;
      for (const id of Object.keys(eras)) total += data.periodCounts.get(id) ?? 0;
      total += data.periodCounts.get('unknown') ?? 0;
      return total;
    });
  }

  if (dumpGoldenPath) {
    const queries = [
      'a',
      'op',
      'chopin nocturne',
      'chopin nocturnes',
      '肖邦 夜曲',
      '贝多芬 月光',
      '平均律 第二册',
      '第一乐章',
      'movement 1',
      '无言歌 春之歌',
      '周杰伦',
    ];
    const snapshot = {};
    for (const q of queries) {
      const matched = matchAlbums(index, q, '').map((a) => a.id);
      const cat = searchCatalogue(data, q, [], 'zh-CN');
      snapshot[q] = {
        matchAlbums: matched,
        composers: cat.composers,
        series: cat.series.map((a) => a.id),
        results: cat.results.map((p) => ({
          id: p.id,
          name: p.name,
          subtitle: p.subtitle,
          position: p.position,
        })),
      };
    }
    writeFileSync(dumpGoldenPath, JSON.stringify(snapshot, null, 2));
    console.log(`Saved golden snapshot to ${dumpGoldenPath}`);
  }
} finally {
  await server.close();
}
