import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { albums as featuredAlbums } from '@/store/featured';
import {
  albumShardHash,
  indexAlbums,
  loadScoreAlbum,
  matchAlbums,
  type Album,
} from '@/components/repertoire/albumIndex';
import type { EditionArt } from '@/components/records/coverDesign';

const worksDir = join(process.cwd(), 'catalog/works');
const shardsDir = join(worksDir, 'album-shards');
const rawAlbums = JSON.parse(readFileSync(join(worksDir, 'albums.json'), 'utf8')) as Album[];
const rawOpenings = JSON.parse(readFileSync(join(worksDir, 'openings.json'), 'utf8')) as Record<
  string,
  EditionArt
>;

describe('static album lookup shards and lazy search indexing', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('keeps featured composerSlug in sync with albums.json', () => {
    const index = indexAlbums(structuredClone(rawAlbums), rawOpenings);
    for (const item of featuredAlbums) {
      expect(item.composerSlug).toBe(index.byScore.get(item.score)?.composer);
    }
  });

  it('emits 64 deterministic shard files covering all scores, albums, aliases, and cycles', () => {
    const files = readdirSync(shardsDir)
      .filter((name) => name.endsWith('.json'))
      .sort();
    expect(files.length).toBe(64);
    expect(files.filter((f) => /^s[0-9a-f]{2}\.json$/.test(f)).length).toBe(24);
    expect(files.filter((f) => /^a[0-9a-f]{2}\.json$/.test(f)).length).toBe(39);
    expect(files).toContain('cycles.json');

    const index = indexAlbums(structuredClone(rawAlbums), rawOpenings);

    const scoreMap = new Map<string, string>();
    for (const f of files.filter((name) => name.startsWith('s'))) {
      const data = JSON.parse(readFileSync(join(shardsDir, f), 'utf8')) as Record<string, string>;
      for (const [k, v] of Object.entries(data)) scoreMap.set(k, v);
    }

    const albumMap = new Map<string, Album>();
    for (const f of files.filter((name) => name.startsWith('a'))) {
      const data = JSON.parse(readFileSync(join(shardsDir, f), 'utf8')) as Record<string, Album>;
      for (const [k, v] of Object.entries(data)) albumMap.set(k, v);
    }

    const cyclesMap = JSON.parse(readFileSync(join(shardsDir, 'cycles.json'), 'utf8')) as Record<
      string,
      Album
    >;

    for (const [scoreId, fullAlbum] of index.byScore.entries()) {
      const expectedScoreFile = `s${(albumShardHash(scoreId) % 24).toString(16).padStart(2, '0')}.json`;
      expect(files).toContain(expectedScoreFile);
      const mappedId = scoreMap.get(scoreId);
      expect(mappedId, `score ${scoreId} missing from score shards`).toBe(fullAlbum.id);
      const shardAlbum = albumMap.get(mappedId!);
      expect(shardAlbum, `album ${mappedId} missing from album shards`).toBeDefined();
      expect(shardAlbum!.composer).toBe(fullAlbum.composer);
      expect(shardAlbum!.name).toBe(fullAlbum.name);
      expect(shardAlbum!.en).toBe(fullAlbum.en);
      expect(shardAlbum!.art).toEqual(fullAlbum.art);
      expect(shardAlbum!.tracks.length).toBe(fullAlbum.tracks.length);
    }

    for (const [cycleId, fullCycle] of index.cycles.entries()) {
      const shardCycle = cyclesMap[cycleId];
      expect(shardCycle, `cycle ${cycleId} missing from cycles.json`).toBeDefined();
      expect(shardCycle.composer).toBe(fullCycle.composer);
      expect(shardCycle.tracks.length).toBe(fullCycle.tracks.length);
      expect(shardCycle.art).toEqual(fullCycle.art);
    }
  });

  it('loads single score, album alias, and cycle via shards without fetching albums.json', async () => {
    const requested: string[] = [];
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      requested.push(url);
      const file = url.split('/').pop()!.split('?')[0];
      const match = file.match(/^((?:s|a)[0-9a-f]{2}|cycles)(?:-[A-Za-z0-9_-]+)?\.json$/);
      const diskName = match ? `${match[1]}.json` : file;
      const body = readFileSync(join(shardsDir, diskName), 'utf8');
      return new Response(body, { status: 200, headers: { 'content-type': 'application/json' } });
    }) as typeof fetch;

    const nocturne = await loadScoreAlbum('chopin_op9_2');
    expect(nocturne?.id).toBe('chopin-nocturnes-op-9');
    expect(nocturne?.composer).toBe('Chopin');
    expect(nocturne?.art).toEqual(rawOpenings['chopin-nocturnes-op-9']);

    // Second lookup for another score in the same album should hit in-memory cache with 0 fetches
    const fetchesBeforeSibling = requested.length;
    const sibling = await loadScoreAlbum('chopin_op9_1');
    expect(sibling?.id).toBe('chopin-nocturnes-op-9');
    expect(requested.length).toBe(fetchesBeforeSibling);

    // Legacy alias lookup
    const aliased = await loadScoreAlbum(undefined, 'bach-1af892317972');
    expect(aliased?.id).toBe('bach-0d619b1b0aca');

    // Cycle lookup
    const cycle = await loadScoreAlbum(undefined, 'chopin-nocturnes');
    expect(cycle?.id).toBe('chopin-nocturnes');
    expect(cycle?.tracks.length).toBeGreaterThan(10);

    // Unknown score returns undefined cleanly
    const unknown = await loadScoreAlbum('nonexistent_score_id_xyz');
    expect(unknown).toBeUndefined();

    // Never touched full albums.json or openings.json
    expect(requested.some((u) => /albums\.json|openings\.json/.test(u))).toBe(false);
  });

  it('completes indexAlbums in under 10 ms without eager search normalization', () => {
    // Warm up JIT once
    indexAlbums(structuredClone(rawAlbums), rawOpenings);

    const samples: number[] = [];
    for (let i = 0; i < 9; i++) {
      const clone = structuredClone(rawAlbums);
      const start = performance.now();
      const idx = indexAlbums(clone, rawOpenings);
      const elapsed = performance.now() - start;
      samples.push(elapsed);
      expect(idx.byScore.size).toBeGreaterThan(3800);
      expect(idx.byId.size).toBeGreaterThan(900);
    }
    samples.sort((a, b) => a - b);
    const median = samples[Math.floor(samples.length / 2)];
    expect(median).toBeLessThan(10);

    // Empty search returns full album list without triggering lazy normalization
    const idx = indexAlbums(structuredClone(rawAlbums), rawOpenings);
    const all = matchAlbums(idx, '', '');
    expect(all.length).toBe(rawAlbums.length);

    // Non-empty search lazily normalizes and returns expected hits
    expect(matchAlbums(idx, '肖邦 Op. 9', '').map((a) => a.id)).toContain('chopin-nocturnes-op-9');
    expect(matchAlbums(idx, '平均律 第一册', '').map((a) => a.id)[0]).toBe('bach-wtc-1');
    expect(matchAlbums(idx, '巴赫 六首帕蒂塔', '').map((a) => a.id)[0]).toBe('bach-partitas');
  });
});
