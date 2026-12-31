/**
 * Split an OpuslinRubato v12 (`OR12`) flat W8 binary (`rubato_v12_wg.bin`) into
 * gzipped stride-4 `.pack` chunks under `public/performance-packs/rubato_wg-<sha256>.pack`
 * and optionally update `src/engine/performance/graphs.json`.
 *
 * Usage:
 *   node scripts/pack-v12-r2.mjs --input <path/to/rubato_v12_wg.bin> [--chunk-mib 8] [--out public/performance-packs] [--write-manifest] [--dry-run]
 */

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const MAGIC_ORV12 = 0x3231524f; // "OR12" little-endian
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const GRAPHS_PATH = join(ROOT, 'src/engine/performance/graphs.json');

const hash = (algo, data) => createHash(algo).update(data).digest('hex');

export function validateOrv12Binary(bytes) {
  if (bytes.byteLength < 16) {
    throw new Error(`ORV12 binary too small (${bytes.byteLength} bytes)`);
  }
  const dv = new DataView(bytes.buffer, bytes.byteOffset, 16);
  const magic = dv.getUint32(0, true);
  if (magic !== MAGIC_ORV12) {
    throw new Error(
      `Expected OR12 magic 0x${MAGIC_ORV12.toString(16)}, got 0x${magic.toString(16)}`,
    );
  }
  const formatVersion = dv.getUint32(4, true);
  const headerLen = dv.getUint32(8, true);
  const dataOffset = dv.getUint32(12, true);
  if (formatVersion !== 1 || 16 + headerLen > dataOffset || dataOffset > bytes.byteLength) {
    throw new Error(
      `Invalid OR12 header layout (ver=${formatVersion}, headerLen=${headerLen}, dataOffset=${dataOffset})`,
    );
  }
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(16, 16 + headerLen)));
  if (header?.config?.version !== 12) {
    throw new Error(`Expected config.version === 12, got ${header?.config?.version}`);
  }
  return { header, dataOffset };
}

export async function packOrv12Binary({
  inputPath,
  outDir = join(ROOT, 'public/performance-packs'),
  chunkSize = 8 * 1024 * 1024,
  stride = 4,
  writeManifest = false,
  dryRun = false,
  dropLegacyOnnx = false,
}) {
  const bytes = await readFile(resolve(inputPath));
  const { header } = validateOrv12Binary(bytes);
  const revision = hash('md5', bytes);
  const parts = [];
  let wireBytes = 0;

  if (!dryRun) {
    await mkdir(resolve(outDir), { recursive: true });
  }

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const raw = bytes.subarray(offset, offset + chunkSize);
    let data = raw;
    if (stride > 1) {
      data = Buffer.allocUnsafe(raw.length);
      let dest = 0;
      for (let lane = 0; lane < stride; lane++) {
        for (let i = lane; i < raw.length; i += stride) data[dest++] = raw[i];
      }
    }
    const packed = gzipSync(data, { level: 6 });
    const digest = hash('sha256', packed);
    parts.push(digest);
    wireBytes += packed.length;
    if (!dryRun) {
      await writeFile(join(resolve(outDir), `rubato_wg-${digest}.pack`), packed);
    }
  }

  const entry = {
    version: 12,
    size: bytes.length,
    chunkSize,
    stride,
    parts,
    revision,
  };

  if (writeManifest && !dryRun) {
    const graphs = JSON.parse(await readFile(GRAPHS_PATH, 'utf8'));
    if (dropLegacyOnnx) {
      delete graphs['rubato-encoder'];
      delete graphs['rubato-flow'];
      delete graphs['rubato-macro'];
      delete graphs['rubato_ornaments'];
    }
    graphs.rubato_wg = entry;
    await writeFile(GRAPHS_PATH, JSON.stringify(graphs, null, 2) + '\n', 'utf8');
  }

  return {
    entry,
    wireBytes,
    tensorCount: Object.keys(header.tensors ?? {}).length,
    rawMiB: bytes.length / (1024 * 1024),
    wireMiB: wireBytes / (1024 * 1024),
  };
}

function parseCliArgs(argv) {
  const opts = {
    inputPath: '',
    outDir: join(ROOT, 'public/performance-packs'),
    chunkSize: 8 * 1024 * 1024,
    stride: 4,
    writeManifest: false,
    dryRun: false,
    dropLegacyOnnx: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--input' || a === '-i') opts.inputPath = argv[++i] ?? '';
    else if (a === '--out' || a === '-o') opts.outDir = argv[++i] ?? opts.outDir;
    else if (a === '--chunk-mib')
      opts.chunkSize = Math.max(1024 * 1024, Math.round(Number(argv[++i]) * 1024 * 1024));
    else if (a === '--chunk-bytes') opts.chunkSize = Math.max(1024 * 1024, Number(argv[++i]));
    else if (a === '--stride') opts.stride = Math.max(1, Number(argv[++i]));
    else if (a === '--write-manifest') opts.writeManifest = true;
    else if (a === '--drop-legacy-onnx') opts.dropLegacyOnnx = true;
    else if (a === '--dry-run') opts.dryRun = true;
  }
  return opts;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const opts = parseCliArgs(process.argv.slice(2));
  if (!opts.inputPath) {
    console.error(
      'Usage: node scripts/pack-v12-r2.mjs --input <rubato_v12_wg.bin> [--chunk-mib 4] [--write-manifest] [--dry-run]',
    );
    process.exit(2);
  }
  const res = await packOrv12Binary(opts);
  console.log(
    `[pack-v12-r2] OR12 ${res.rawMiB.toFixed(3)} MiB -> ${res.wireMiB.toFixed(3)} MiB wire` +
      ` · ${res.entry.parts.length} packs (chunk=${res.entry.chunkSize}, stride=${res.entry.stride})` +
      ` · md5=${res.entry.revision} · tensors=${res.tensorCount}` +
      (opts.dryRun ? ' [DRY RUN]' : opts.writeManifest ? ' [MANIFEST UPDATED]' : ''),
  );
}
