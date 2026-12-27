import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  buildGhDownloadArgs,
  buildWranglerPutArgs,
  computeFileMd5,
  extractReleasedAssets,
  isMatchingEtag,
  loadReleasedAssets,
  normalizeEtag,
  parseCliArgs,
  probeRemoteAsset,
  syncReleasedAssets,
} from '../../scripts/sync-released-assets.mjs';
import { buildPackAssets, RUNTIME_WASM_PATH } from '../../scripts/prepare-asset-packs.mjs';

const noopLogger = { log: () => {}, warn: () => {}, error: () => {} };

describe('ETag normalization and comparison', () => {
  it('normalizes quoted, weak, uppercase, and whitespace-padded ETags', () => {
    expect(normalizeEtag('"465a8bc6fdefd85c72214b2703dfbdfb"')).toBe(
      '465a8bc6fdefd85c72214b2703dfbdfb',
    );
    expect(normalizeEtag('W/"465a8bc6fdefd85c72214b2703dfbdfb"')).toBe(
      '465a8bc6fdefd85c72214b2703dfbdfb',
    );
    expect(normalizeEtag('w/"465A8BC6FDEFD85C72214B2703DFBDFB"')).toBe(
      '465A8BC6FDEFD85C72214B2703DFBDFB',
    );
    expect(normalizeEtag('  "23ee68e16f161f68ec13c725fa17520c"  ')).toBe(
      '23ee68e16f161f68ec13c725fa17520c',
    );
    expect(normalizeEtag('23ee68e16f161f68ec13c725fa17520c')).toBe(
      '23ee68e16f161f68ec13c725fa17520c',
    );
  });

  it('returns null for missing or empty ETags', () => {
    expect(normalizeEtag(null)).toBeNull();
    expect(normalizeEtag(undefined)).toBeNull();
    expect(normalizeEtag('')).toBeNull();
    expect(normalizeEtag('   ')).toBeNull();
    expect(normalizeEtag('""')).toBeNull();
    expect(normalizeEtag('W/""')).toBeNull();
  });

  it('matches case-insensitively and rejects missing, mismatched, and multipart ETags', () => {
    const rev = '4fbda26bc0441df0aea0461e07ac9dcc';
    expect(isMatchingEtag(`"${rev}"`, rev)).toBe(true);
    expect(isMatchingEtag(`W/"${rev.toUpperCase()}"`, rev)).toBe(true);
    expect(isMatchingEtag(rev.toUpperCase(), rev)).toBe(true);

    // Stale ETag from live cdn.opuslin.uk probe (r2-revision-head-probe.log)
    expect(isMatchingEtag('"3e18800659df6bdc664d041fa1d4ed56"', rev)).toBe(false);
    // Multipart ETag containing a hyphen must always be treated as stale
    expect(isMatchingEtag(`"${rev}-12"`, rev)).toBe(false);
    expect(
      isMatchingEtag('"23ee68e16f161f68ec13c725fa17520c-8"', '23ee68e16f161f68ec13c725fa17520c-8'),
    ).toBe(false);
    // Missing / empty
    expect(isMatchingEtag(null, rev)).toBe(false);
    expect(isMatchingEtag('""', rev)).toBe(false);
    expect(isMatchingEtag(`"${rev}"`, '')).toBe(false);
  });
});

describe('Dynamic asset manifest loading', () => {
  it('loads all released assets dynamically from src/engine/assetSources.json', async () => {
    const raw = JSON.parse(readFileSync('src/engine/assetSources.json', 'utf8')) as Record<
      string,
      { path: string; revision: string; release: string }
    >;
    const assets = await loadReleasedAssets();

    expect(assets.length).toBe(Object.keys(raw).length);
    expect(assets.map((a) => a.key)).toEqual(Object.keys(raw));
    for (const asset of assets) {
      expect(asset.path).toBe(raw[asset.key].path);
      expect(asset.revision).toBe(raw[asset.key].revision);
      expect(asset.release).toBe(raw[asset.key].release);
    }
  });

  it('discovers newly added entries automatically and skips incomplete entries', () => {
    const manifest = {
      existing: {
        path: '/models/existing.bin',
        revision: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        release: 'existing-v1',
      },
      newAsset: {
        path: '/soundfonts/new_piano.sf3',
        revision: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
        release: 'piano-sf3-v2',
      },
      incompleteNoRelease: {
        path: '/models/local.bin',
        revision: 'cccccccccccccccccccccccccccccccc',
      },
      incompleteNull: null,
    };

    const assets = extractReleasedAssets(manifest);
    expect(assets).toEqual([
      {
        key: 'existing',
        path: '/models/existing.bin',
        revision: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        release: 'existing-v1',
      },
      {
        key: 'newAsset',
        path: '/soundfonts/new_piano.sf3',
        revision: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
        release: 'piano-sf3-v2',
      },
    ]);

    const packAssets = buildPackAssets(manifest);
    expect(packAssets.map((a) => a.path)).toEqual([
      '/models/existing.bin',
      '/soundfonts/new_piano.sf3',
      RUNTIME_WASM_PATH,
    ]);
  });

  it('derives prepare-asset-packs.mjs asset list dynamically from src/engine/assetSources.json', () => {
    const raw = JSON.parse(readFileSync('src/engine/assetSources.json', 'utf8')) as Record<
      string,
      { path: string; revision: string; release: string }
    >;
    const packAssets = buildPackAssets(raw);
    expect(packAssets).toHaveLength(Object.keys(raw).length + 1);
    expect(packAssets.at(-1)).toEqual({ path: RUNTIME_WASM_PATH });
  });
});

describe('Remote HEAD probe and sync behavior', () => {
  it('treats HTTP 200 with stale ETag on cdn.opuslin.uk as stale and downloads, verifies, and publishes', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'opuslin-asset-sync-'));
    const updatedPayload = Buffer.from('updated-abbey-steinway-soundfont-binary');
    const updatedMd5 = createHash('md5').update(updatedPayload).digest('hex');
    const staleEtag = '"3e18800659df6bdc664d041fa1d4ed56"';
    const freshMd5 = '23ee68e16f161f68ec13c725fa17520c';

    const requestedUrls: string[] = [];
    const server = createServer((req, res) => {
      requestedUrls.push(`${req.method} ${req.url}`);
      if (req.url?.startsWith('/soundfonts/abbey_steinway_d.sf3')) {
        // Matches live cdn.opuslin.uk probe: HTTP 200 with stale ETag despite ?rev= update
        res.writeHead(200, { ETag: staleEtag });
        res.end();
        return;
      }
      if (req.url?.startsWith('/models/muscriptor_medium_q4.bin')) {
        res.writeHead(200, { ETag: `"${freshMd5}"` });
        res.end();
        return;
      }
      res.writeHead(404);
      res.end();
    });

    await new Promise<void>((resolveListen) =>
      server.listen(0, '127.0.0.1', () => resolveListen()),
    );
    const { port } = server.address() as AddressInfo;
    const origin = `http://127.0.0.1:${port}`;

    try {
      const commands: Array<{ command: string; args: string[] }> = [];
      const runCmd = vi.fn(async (command: string, args: string[]) => {
        commands.push({ command, args });
        if (command === 'gh') {
          const dirIndex = args.indexOf('--dir');
          const patternIndex = args.indexOf('--pattern');
          await writeFile(join(args[dirIndex + 1], args[patternIndex + 1]), updatedPayload);
        }
      });

      const assets = [
        {
          key: 'abbey',
          path: '/soundfonts/abbey_steinway_d.sf3',
          revision: updatedMd5,
          release: 'piano-sf3-v1',
        },
        {
          key: 'transcriberMedium',
          path: '/models/muscriptor_medium_q4.bin',
          revision: freshMd5,
          release: 'muscriptor-medium-q4-v1',
        },
      ];

      // Download-only mode (build job)
      const buildSummary = await syncReleasedAssets({
        assets,
        origin,
        publish: false,
        publicDir: tempDir,
        runCmd,
        verifyMd5: computeFileMd5,
        logger: noopLogger,
      });

      expect(buildSummary).toEqual({
        checked: 2,
        skipped: 1,
        downloaded: ['/soundfonts/abbey_steinway_d.sf3'],
        uploaded: [],
      });
      expect(requestedUrls).toEqual([
        `HEAD /soundfonts/abbey_steinway_d.sf3?rev=${updatedMd5}`,
        `HEAD /models/muscriptor_medium_q4.bin?rev=${freshMd5}`,
      ]);
      expect(commands).toEqual([
        {
          command: 'gh',
          args: buildGhDownloadArgs(assets[0], join(tempDir, 'soundfonts')),
        },
      ]);

      // Publish mode (deploy job)
      commands.length = 0;
      const deploySummary = await syncReleasedAssets({
        assets,
        origin,
        publish: true,
        publicDir: tempDir,
        runCmd,
        verifyMd5: computeFileMd5,
        logger: noopLogger,
      });

      expect(deploySummary).toEqual({
        checked: 2,
        skipped: 1,
        downloaded: ['/soundfonts/abbey_steinway_d.sf3'],
        uploaded: ['/soundfonts/abbey_steinway_d.sf3'],
      });
      expect(commands).toEqual([
        {
          command: 'gh',
          args: buildGhDownloadArgs(assets[0], join(tempDir, 'soundfonts')),
        },
        {
          command: 'node_modules/.bin/wrangler',
          args: buildWranglerPutArgs(
            assets[0],
            join(tempDir, 'soundfonts', 'abbey_steinway_d.sf3'),
          ),
        },
      ]);
    } finally {
      server.close();
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('aborts before R2 upload when downloaded file MD5 does not match revision', async () => {
    const tempDir = await mkdtemp(join(tmpdir(), 'opuslin-asset-md5-'));
    try {
      const commands: string[] = [];
      const fetchMock = vi.fn(
        async () => new Response(null, { status: 404 }),
      ) as unknown as typeof fetch;
      const runCmd = vi.fn(async (command: string, args: string[]) => {
        commands.push(command);
        if (command === 'gh') {
          const dirIndex = args.indexOf('--dir');
          const patternIndex = args.indexOf('--pattern');
          await writeFile(
            join(args[dirIndex + 1], args[patternIndex + 1]),
            Buffer.from('corrupt-payload'),
          );
        }
      });

      await expect(
        syncReleasedAssets({
          assets: [
            {
              key: 'abbey',
              path: '/soundfonts/abbey_steinway_d.sf3',
              revision: '4fbda26bc0441df0aea0461e07ac9dcc',
              release: 'piano-sf3-v1',
            },
          ],
          origin: 'https://cdn.opuslin.uk',
          publish: true,
          publicDir: tempDir,
          fetchImpl: fetchMock,
          runCmd,
          verifyMd5: computeFileMd5,
          logger: noopLogger,
        }),
      ).rejects.toThrow(/MD5 mismatch/);

      expect(commands).toEqual(['gh']);
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it('treats non-200 status and missing ETag as stale', async () => {
    const asset = {
      path: '/models/test.bin',
      revision: '4fbda26bc0441df0aea0461e07ac9dcc',
    };

    const status404 = await probeRemoteAsset(
      asset,
      'https://cdn.opuslin.uk',
      (async () => new Response(null, { status: 404 })) as unknown as typeof fetch,
    );
    expect(status404.fresh).toBe(false);

    const status204 = await probeRemoteAsset(
      asset,
      'https://cdn.opuslin.uk',
      (async () =>
        new Response(null, {
          status: 204,
          headers: { etag: `"${asset.revision}"` },
        })) as unknown as typeof fetch,
    );
    expect(status204.fresh).toBe(false);

    const missingEtag = await probeRemoteAsset(
      asset,
      'https://cdn.opuslin.uk',
      (async () => new Response(null, { status: 200 })) as unknown as typeof fetch,
    );
    expect(missingEtag.fresh).toBe(false);
  });

  it('parses CLI flags and rejects unknown flags', () => {
    expect(parseCliArgs([])).toEqual({ publish: false });
    expect(parseCliArgs(['--download'])).toEqual({ publish: false });
    expect(parseCliArgs(['--publish'])).toEqual({ publish: true });
    expect(() => parseCliArgs(['--bogus'])).toThrow(/Unknown argument/);
  });
});

describe('deploy.yml workflow invariants', () => {
  it('uses shared sync script without inline node -e, hardcoded key allowlist, or curl -fsSI', () => {
    const workflow = readFileSync('.github/workflows/deploy.yml', 'utf8');
    expect(workflow).not.toContain('node -e');
    expect(workflow).not.toContain('curl -fsSI');
    expect(workflow).not.toContain('transkunBackbone');
    expect(workflow).toContain('run: node scripts/sync-released-assets.mjs');
    expect(workflow).toContain('run: node scripts/sync-released-assets.mjs --publish');
    expect(workflow).toContain(
      "PIANORA_PACK_ORIGIN: ${{ vars.VITE_R2_PUBLIC_ORIGIN || 'https://opuslin.uk' }}",
    );
  });
});
