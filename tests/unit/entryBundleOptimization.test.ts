import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { normalizeSearch, searchTerms } from '../../catalog/searchText';
import { scoreTitleRevision } from '../../catalog/scoreTitleRevision';
import {
  editionSearchNames,
  ensureScoreTitles,
  hasScoreTitles,
  localizeScore,
  matchSong,
  scoreSearchNames,
  scoreTitleRevision as searchTitleRevision,
} from '../../catalog/search';
import { computeBuildScoreTitleRevision } from '../../scripts/score-titles.mjs';
import { keyNames } from '@/engine/keyNames';
import { keyNames as harmonyKeyNames } from '@/engine/harmony';
import { sharedKey } from '@/store/scoreKeys';

describe('entry bundle decoupling and score title externalization', () => {
  it('tokenizes search text identically from zero-data catalog/searchText.ts', () => {
    expect(normalizeSearch('BWV846 · Prélude –《月光》')).toBe('bwv 846 prelude 月光 ');
    expect(searchTerms('Chopin Op.9 No.2')).toEqual(['chopin', 'op', '9', 'no', '2']);
  });

  it('exports keyNames from src/engine/keyNames.ts and preserves sharedKey parsing', () => {
    expect(keyNames).toEqual(harmonyKeyNames);
    expect(keyNames).toHaveLength(15);
    expect(sharedKey('/key/bach_wtc1_prelude1/2/dorian/smart')).toEqual({
      id: 'bach_wtc1_prelude1',
      choice: { semitones: 2, arrangement: { mode: 'dorian', smart: true } },
    });
    expect(sharedKey('/key/bach_wtc1_prelude1/2/invalidMode/smart')).toBeUndefined();
  });

  it('computes identical scoreTitleRevision at build time and runtime', () => {
    const buildRev = computeBuildScoreTitleRevision(process.cwd());
    expect(buildRev).toBe(scoreTitleRevision);
    expect(buildRev).toBe(searchTitleRevision);
    expect(buildRev).toMatch(/^[0-9a-z]+$/);
  });

  it('preserves localizeScore, scoreSearchNames, editionSearchNames, and matchSong behavior', async () => {
    await ensureScoreTitles();
    expect(hasScoreTitles()).toBe(true);

    const rawTitles = JSON.parse(
      readFileSync(join(process.cwd(), 'catalog/score-titles.json'), 'utf8'),
    ) as Record<string, { name: string; nameEn: string; aliases: string }>;
    const [sampleId, sampleEntry] = Object.entries(rawTitles)[0];

    expect(localizeScore({ id: sampleId, name: 'orig', nameEn: 'origEn' })).toEqual({
      id: sampleId,
      name: sampleEntry.name,
      nameEn: sampleEntry.nameEn,
    });
    expect(scoreSearchNames(sampleId, '巴赫')).toContain(sampleEntry.name);
    expect(editionSearchNames([sampleId, 'a', 'b'])).toEqual(['a', 'b', sampleEntry.aliases]);
    expect(matchSong('无词歌第1首')).toBeTypeOf('function');
  });

  it('keeps main entry chunk and BUILD.core within budget and excludes deferred modules', () => {
    const swPath = join(process.cwd(), 'dist/sw.js');
    const assetsDir = join(process.cwd(), 'dist/assets');
    if (!existsSync(swPath) || !existsSync(assetsDir)) return;

    const entryFile = readdirSync(assetsDir).find(
      (name) => /^index-[^.]+\.js$/.test(name) && statSync(join(assetsDir, name)).size > 100_000,
    );
    expect(entryFile).toBeDefined();

    const entryCode = readFileSync(join(assetsDir, entryFile!), 'utf8');
    const entryBytes = Buffer.byteLength(entryCode);
    expect(entryBytes).toBeLessThan(420_000);
    expect(entryCode).not.toContain('radix-select-content-available-height');
    expect(entryCode).not.toContain('half-diminished');
    // Representative score-titles.json payload entries must not be inlined into the entry chunk.
    expect(entryCode).not.toContain('pdmx_4712961');
    expect(entryCode).not.toContain('Venetian Boat Song');

    const swCode = readFileSync(swPath, 'utf8');
    const match = swCode.match(/^const BUILD = (\{.*\});/m);
    expect(match).not.toBeNull();
    const build = JSON.parse(match![1]) as { core: string[]; warm: string[]; assets: string[] };

    const measure = (paths: string[]) => {
      let total = 0;
      for (const path of paths) {
        const diskPath = path.startsWith('/assets/')
          ? join(process.cwd(), 'dist', path)
          : join(process.cwd(), 'public', path);
        total += statSync(diskPath).size;
      }
      return total;
    };

    const coreBytes = measure(build.core);
    const warmBytes = measure(build.warm);

    expect(coreBytes).toBeLessThan(650_000);
    expect(build.core.some((p) => p.includes('Workspace-'))).toBe(false);
    expect(build.core.some((p) => p.includes('StudioPanel-'))).toBe(false);
    expect(build.core.some((p) => p.includes('MyPerformances-'))).toBe(false);
    expect(build.warm.some((p) => p.includes('Workspace-'))).toBe(true);
    expect(build.warm.some((p) => p.includes('StudioPanel-'))).toBe(true);
    expect(build.warm.some((p) => p.includes('MyPerformances-'))).toBe(true);
    expect(build.warm.every((p) => build.assets.includes(p))).toBe(true);
    expect(build.warm.every((p) => !build.core.includes(p))).toBe(true);
    expect(warmBytes).toBeGreaterThan(0);
    expect(build.core.some((p) => p.includes('score-titles-'))).toBe(false);
    expect(build.warm.some((p) => p.includes('score-titles-'))).toBe(false);
    expect(build.assets.some((p) => /^\/assets\/score-titles-[^.]+\.json$/.test(p))).toBe(true);
    expect(build.core.some((p) => p.includes('album-search-index-'))).toBe(false);
    expect(build.warm.some((p) => p.includes('album-search-index-'))).toBe(false);
    expect(build.assets.some((p) => /^\/assets\/album-search-index-[^.]+\.json$/.test(p))).toBe(true);
    expect(entryCode).not.toContain('bach-wtc-1');
  });
});
