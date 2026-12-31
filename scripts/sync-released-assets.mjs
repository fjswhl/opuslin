// Sync released binary assets from GitHub Releases with ETag verification against PIANORA_PACK_ORIGIN.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, rm } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const DEFAULT_MANIFEST_URL = new URL('../src/engine/assetSources.json', import.meta.url);
export const R2_BUCKET = 'pianora-assets';
export const R2_CONTENT_TYPE = 'application/octet-stream';

export function extractReleasedAssets(manifest) {
  if (!manifest || typeof manifest !== 'object') return [];
  const items = [];
  for (const [key, entry] of Object.entries(manifest)) {
    if (!entry || typeof entry !== 'object') continue;
    const { path, revision, release } = entry;
    if (
      typeof path !== 'string' ||
      path.length === 0 ||
      typeof revision !== 'string' ||
      revision.length === 0 ||
      typeof release !== 'string' ||
      release.length === 0
    ) {
      continue;
    }
    if (!path.startsWith('/') || path.split('/').includes('..')) {
      throw new Error(`Invalid asset path for "${key}": ${path}`);
    }
    items.push({ key, path, revision, release });
  }
  return items;
}

export async function loadReleasedAssets(manifestPath = DEFAULT_MANIFEST_URL) {
  const raw = await readFile(manifestPath, 'utf8');
  return extractReleasedAssets(JSON.parse(raw));
}

export function normalizeEtag(etag) {
  if (typeof etag !== 'string') return null;
  let value = etag.trim();
  if (/^W\//i.test(value)) {
    value = value.slice(2).trim();
  }
  if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
    value = value.slice(1, -1).trim();
  }
  return value.length > 0 ? value : null;
}

export function isMatchingEtag(etag, expectedRevision) {
  if (typeof expectedRevision !== 'string') return false;
  const expected = expectedRevision.trim().toLowerCase();
  if (!expected) return false;
  const normalized = normalizeEtag(etag);
  if (!normalized || normalized.includes('-')) return false;
  return normalized.toLowerCase() === expected;
}

export async function probeRemoteAsset(asset, origin, fetchImpl = fetch) {
  if (!origin) {
    return { fresh: false, reason: 'missing-origin' };
  }
  const url = new URL(asset.path, origin);
  url.searchParams.set('rev', asset.revision);
  try {
    const response = await fetchImpl(url, {
      method: 'HEAD',
      redirect: 'manual',
      signal: AbortSignal.timeout(30000),
    });
    const etag = response.headers.get('etag');
    if (response.status !== 200) {
      return { fresh: false, status: response.status, etag, reason: `status-${response.status}` };
    }
    if (!isMatchingEtag(etag, asset.revision)) {
      return { fresh: false, status: response.status, etag, reason: 'etag-mismatch' };
    }
    return { fresh: true, status: response.status, etag, reason: 'etag-match' };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { fresh: false, reason: `probe-error: ${message}` };
  }
}

export function computeFileMd5(filePath) {
  return new Promise((resolveHash, rejectHash) => {
    const hash = createHash('md5');
    const stream = createReadStream(filePath);
    stream.on('error', rejectHash);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolveHash(hash.digest('hex')));
  });
}

export function runCommand(command, args) {
  return new Promise((resolveCmd, rejectCmd) => {
    const child = spawn(command, args, { stdio: 'inherit', shell: false });
    child.on('error', rejectCmd);
    child.on('exit', (code, signal) => {
      if (code === 0) {
        resolveCmd();
        return;
      }
      const detail = signal ? `signal ${signal}` : `exit code ${code}`;
      rejectCmd(new Error(`${command} ${args.join(' ')} failed with ${detail}`));
    });
  });
}

export function buildGhDownloadArgs(asset, dir) {
  return [
    'release',
    'download',
    asset.release,
    '--pattern',
    basename(asset.path),
    '--dir',
    dir,
    '--clobber',
  ];
}

export function buildWranglerPutArgs(asset, localPath) {
  return [
    'r2',
    'object',
    'put',
    `${R2_BUCKET}${asset.path}`,
    '--file',
    localPath,
    '--content-type',
    R2_CONTENT_TYPE,
    '--remote',
  ];
}

export async function syncReleasedAssets(options = {}) {
  const {
    assets = await loadReleasedAssets(options.manifestPath),
    origin = process.env.PIANORA_PACK_ORIGIN || '',
    publish = false,
    publicDir = 'public',
    fetchImpl = fetch,
    runCmd = runCommand,
    verifyMd5 = computeFileMd5,
    logger = console,
  } = options;

  const summary = { checked: 0, skipped: 0, downloaded: [], uploaded: [] };

  for (const asset of assets) {
    summary.checked += 1;
    const probe = await probeRemoteAsset(asset, origin, fetchImpl);
    if (probe.fresh) {
      summary.skipped += 1;
      logger.log(`[assets] skip ${asset.path} (etag matches ${asset.revision})`);
      continue;
    }

    logger.log(
      `[assets] sync ${asset.path} (${probe.reason}${probe.etag ? `, remote etag=${probe.etag}` : ''})`,
    );
    const localPath = join(publicDir, asset.path.replace(/^\/+/, ''));
    const dir = dirname(localPath);
    await mkdir(dir, { recursive: true });

    await runCmd('gh', buildGhDownloadArgs(asset, dir));

    const actualMd5 = await verifyMd5(localPath);
    if (actualMd5.toLowerCase() !== asset.revision.toLowerCase()) {
      await rm(localPath, { force: true }).catch(() => {});
      throw new Error(
        `MD5 mismatch for ${asset.path}: expected ${asset.revision}, got ${actualMd5}`,
      );
    }
    summary.downloaded.push(asset.path);

    if (publish) {
      await runCmd('node_modules/.bin/wrangler', buildWranglerPutArgs(asset, localPath));
      summary.uploaded.push(asset.path);
    }
  }

  return summary;
}

export function parseCliArgs(argv) {
  let publish = false;
  for (const arg of argv) {
    if (arg === '--publish') {
      publish = true;
    } else if (arg === '--download') {
      publish = false;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return { publish };
}

async function main() {
  const { publish } = parseCliArgs(process.argv.slice(2));
  await syncReleasedAssets({ publish });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await main();
}
