// Offline resumable batch precompiler & R2 uploader for all Opuslin catalog scores.
// Precompiles LilyPond (.ly) into gzipped s1/*.bin + p1/*.playback.bin packs and
// MusicXML (.mxl / .musicxml / .xml) into drift-free relative-SVG-path Brotli s2/*.br packs.
import { execFile as execFileCallback } from 'node:child_process';
import { createHash, createHmac, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import {
  appendFile,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import {
  brotliCompressSync,
  brotliDecompressSync,
  constants as zlibConstants,
  gunzipSync,
  gzipSync,
} from 'node:zlib';
import { createReusableCompiler } from '@sightread/lilypond-wasm';
import tone from '@tonejs/midi';
import { DOMParser as LinkedomDOMParser } from 'linkedom';
import { createServer } from 'vite';
import { storageKey } from '../catalog/objects.mjs';
import {
  PRECOMPILED_PLAYBACK_VERSION,
  PRECOMPILED_SHEET_VERSION,
  PRECOMPILED_XML_SHEET_VERSION,
  precompiledPlaybackKey,
  precompiledSheetKey,
  precompiledXmlSheetKey,
} from '../catalog/precompiled.mjs';

let i18nPluginFactory = null;
try {
  const mod = await import('./i18n-plugin.mjs');
  if (typeof mod.i18nMessages === 'function') {
    i18nPluginFactory = mod.i18nMessages;
  }
} catch {
  // Older checkouts without domain-split i18n virtual modules do not need this plugin.
}

function optionalI18nPlugins() {
  return i18nPluginFactory ? [i18nPluginFactory()] : [];
}

export const SHEET_VERSION = PRECOMPILED_SHEET_VERSION;
export const XML_SHEET_VERSION = PRECOMPILED_XML_SHEET_VERSION;
export const PLAYBACK_VERSION = PRECOMPILED_PLAYBACK_VERSION;

export function sheetObjectKey(hash, kind, version = SHEET_VERSION) {
  return precompiledSheetKey(hash, kind, version);
}

export function xmlSheetObjectKey(hash, kind, version = XML_SHEET_VERSION) {
  return precompiledXmlSheetKey(hash, kind, version);
}

export function playbackObjectKey(hash, version = PLAYBACK_VERSION) {
  return precompiledPlaybackKey(hash, version);
}

const execFile = promisify(execFileCallback);
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SHA256_RE = /^[a-f0-9]{64}$/;
const EMPTY_SHA256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
const PRECOMPILABLE_EXTS = new Set(['ly', 'mxl', 'musicxml', 'xml']);
const TEXT_SCORE_EXTS = new Set(['ly', 'musicxml', 'xml']);
const SHEET_KINDS = ['wide', 'compact'];
const PACK_FILE_RE = /^([a-f0-9]{64})\.(?:(wide|compact|playback)\.(bin)|(wide|compact)\.(br))$/;
const XML_BROTLI_QUALITY = 10;

const USAGE = `Usage: node scripts/precompile-catalog-sheets.mjs [options]

Options:
  --format ly|xml|all        Score formats to precompile (default: all)
  --limit N                  Process at most N deduplicated scores
  --score <id[,id...]>       Filter by score ID (repeatable or comma-separated)
  --collection <name[,...]>  Filter by collection manifest name or score.collection
  --concurrency N            Parallel LilyPond workers / Chromium pages / uploads (default: 2)
  --out <dir>                Output directory for .bin packs (default: .cache/precompiled)
  --force                    Recompile existing valid cached .bin files and overwrite in R2
  --upload-local             Upload .bin packs to local Wrangler R2 (BIG_FILES)
  --persist-to <dir>         Local Wrangler persistence dir for --upload-local
  --upload-remote            Upload .bin packs to remote Cloudflare R2 (auto-selects R2 S3 keys
                             when R2_ACCESS_KEY_ID+R2_SECRET_ACCESS_KEY are set, else API v4 token)
  --upload-s3                Upload .bin packs via R2 S3-compatible API (SigV4, high throughput)
  --upload-wrangler          Upload .bin packs via logged-in Wrangler OAuth CLI (no API token)
  --r2-bucket <name>         Remote R2 bucket name (default: pianora-assets)
  --upload-only              Skip compilation; upload all valid .bin files in --out
  --verify                   Re-read and validate .bin files in --out and print stats
  --catalog-origin <url>     Remote catalog fallback origin (default: https://opuslin.uk)
  --files-dir <dir>          Extra local directory containing restored score files
  --no-remote-fetch          Disable remote score downloads when files are absent locally
  --recycle-every N          Recycle WASM compiler / Chromium page every N scores (default: 20)
  --timeout-ms N             Per-score compile timeout in ms (default: 120000)
  --preserve-crlf            Hash seed text files without LF normalization on Windows
  -h, --help                 Show this help message
`;

function sha256Hex(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function hmacSha256(key, data) {
  return createHmac('sha256', key).update(data).digest();
}

function encodeS3PathSegment(segment) {
  return encodeURIComponent(segment).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function s3ObjectUrl(endpointBase, bucket, key) {
  const encodedBucket = encodeS3PathSegment(bucket);
  const encodedKey = key.split('/').map(encodeS3PathSegment).join('/');
  return `${endpointBase.replace(/\/+$/, '')}/${encodedBucket}/${encodedKey}`;
}

export function resolveR2S3Config(env = process.env) {
  const accessKeyId = env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY?.trim();
  const accountId = (env.CLOUDFLARE_ACCOUNT_ID || env.R2_ACCOUNT_ID)?.trim();
  const explicitEndpoint = env.R2_S3_ENDPOINT?.trim();
  if (!accessKeyId || !secretAccessKey) return null;
  if (!explicitEndpoint && !/^[0-9a-f]{32}$/.test(accountId ?? '')) return null;
  return {
    accessKeyId,
    secretAccessKey,
    accountId: accountId || '',
    endpointBase: (explicitEndpoint || `https://${accountId}.r2.cloudflarestorage.com`).replace(
      /\/+$/,
      '',
    ),
    region: env.R2_REGION?.trim() || 'auto',
  };
}

export function signS3Request({
  method,
  url,
  accessKeyId,
  secretAccessKey,
  region = 'auto',
  service = 's3',
  contentType,
  payloadHash = EMPTY_SHA256,
  date = new Date(),
}) {
  const parsed = new URL(url);
  const amzDate = date.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const headersToSign = new Map([
    ['host', parsed.host],
    ['x-amz-content-sha256', payloadHash],
    ['x-amz-date', amzDate],
  ]);
  if (contentType) {
    headersToSign.set('content-type', contentType);
  }
  const sortedNames = [...headersToSign.keys()].sort();
  const canonicalHeaders = sortedNames
    .map((name) => `${name}:${headersToSign.get(name).trim().replace(/\s+/g, ' ')}\n`)
    .join('');
  const signedHeaders = sortedNames.join(';');
  const queryParams = [...parsed.searchParams.entries()]
    .map(([k, v]) => [encodeS3PathSegment(k), encodeS3PathSegment(v)])
    .sort(([aK, aV], [bK, bV]) => (aK === bK ? aV.localeCompare(bV) : aK.localeCompare(bK)));
  const canonicalQuery = queryParams.map(([k, v]) => `${k}=${v}`).join('&');
  const canonicalRequest = [
    method.toUpperCase(),
    parsed.pathname,
    canonicalQuery,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');
  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, 'aws4_request');
  const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const requestHeaders = {
    'x-amz-content-sha256': payloadHash,
    'x-amz-date': amzDate,
    Authorization:
      `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, ` +
      `SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
  if (contentType) {
    requestHeaders['Content-Type'] = contentType;
  }
  return { headers: requestHeaders, amzDate, signature, signedHeaders, canonicalRequest };
}

function normalizeLfBuffer(bytes) {
  if (!bytes.includes(0x0d)) return bytes;
  return Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
}

function parsePositiveInt(raw, flagName) {
  if (raw === undefined) return undefined;
  if (!/^\d+$/.test(String(raw))) {
    throw new Error(`Invalid value for ${flagName}: ${raw} (expected positive integer)`);
  }
  const n = Number.parseInt(String(raw), 10);
  if (!Number.isSafeInteger(n) || n < 1) {
    throw new Error(`Invalid value for ${flagName}: ${raw} (expected >= 1)`);
  }
  return n;
}

function splitListValues(values) {
  if (!values) return [];
  const items = [];
  for (const v of Array.isArray(values) ? values : [values]) {
    for (const part of String(v).split(',')) {
      const trimmed = part.trim();
      if (trimmed) items.push(trimmed);
    }
  }
  return items;
}

function formatError(err) {
  if (err instanceof Error) return err.message || err.name;
  return String(err);
}

function formatKB(bytes) {
  return `${(bytes / 1024).toFixed(1)}KB`;
}

function localPackPath(outDir, hash, kind, format = 'ly') {
  if (kind === 'playback') {
    return join(outDir, PLAYBACK_VERSION, `${hash}.playback.bin`);
  }
  if (format === 'xml') {
    return join(outDir, XML_SHEET_VERSION, `${hash}.${kind}.br`);
  }
  return join(outDir, SHEET_VERSION, `${hash}.${kind}.bin`);
}

function objectKeyForArtifact(item) {
  if (item.kind === 'playback') return playbackObjectKey(item.hash);
  if (item.ext === 'br' || item.format === 'xml') {
    return xmlSheetObjectKey(item.hash, item.kind);
  }
  return sheetObjectKey(item.hash, item.kind);
}

const SVG_PATH_TAG_RE = /<path\b(?:[^>"']|"[^"]*"|'[^']*')*>/g;
const SVG_D_ATTR_RE = /(\bd\s*=\s*)(["'])([^"']*)\2/;
const SVG_PATH_TOKEN_RE =
  /([MmLlHhVvCcSsQqTtAaZz])|([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)|([,\s]+)|(\S)/g;

function round2(n) {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) || r === 0 ? 0 : r;
}

function formatSvgNum(n) {
  const r = round2(n);
  if (r === 0) return '0';
  return r.toFixed(2).replace(/\.?0+$/, '');
}

function appendSvgNumber(out, valStr, prevWasCmd) {
  if (prevWasCmd || valStr.startsWith('-')) {
    return out + valStr;
  }
  return `${out} ${valStr}`;
}

/**
 * Converts absolute SVG `<path d="...">` commands (`M/L/H/V/C/S/Q/T/Z`) into
 * zero-drift relative commands (`M x0 y0 ... c/l/h/v/s/q/t/z`) by tracking the
 * exact cumulative emitted position `(rx, ry)` rounded to 2 decimals.
 * Paths containing `A`/`a` arcs or unexpected tokens are preserved verbatim.
 */
export function relativizeSvgPathData(d) {
  if (typeof d !== 'string' || !d.trim()) return d;
  const commands = [];
  let current = null;
  SVG_PATH_TOKEN_RE.lastIndex = 0;
  for (let match = SVG_PATH_TOKEN_RE.exec(d); match !== null; match = SVG_PATH_TOKEN_RE.exec(d)) {
    if (match[3]) continue; // whitespace / comma
    if (match[4]) return d; // unexpected character -> bail out safely
    if (match[1]) {
      const cmd = match[1];
      if (cmd === 'A' || cmd === 'a') return d;
      current = { cmd, nums: [] };
      commands.push(current);
    } else if (match[2]) {
      if (!current) return d;
      const val = Number(match[2]);
      if (!Number.isFinite(val) || Math.abs(val) >= 1e12) return d;
      current.nums.push(val);
    }
  }
  if (commands.length === 0) return d;
  if (commands[0].cmd !== 'M' && commands[0].cmd !== 'm') return d;

  let out = '';
  let lastOutCmd = '';
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let rx = 0;
  let ry = 0;
  let rsx = 0;
  let rsy = 0;
  let isFirstMove = true;

  const emitCmd = (cmdLetter, values) => {
    const needCmd = cmdLetter !== lastOutCmd;
    if (needCmd) out += cmdLetter;
    let prevWasCmd = needCmd;
    for (let i = 0; i < values.length; i++) {
      out = appendSvgNumber(out, formatSvgNum(values[i]), prevWasCmd);
      prevWasCmd = false;
    }
    lastOutCmd = cmdLetter;
  };

  for (const { cmd, nums } of commands) {
    const upper = cmd.toUpperCase();
    const isRel = cmd !== upper;

    if (upper === 'Z') {
      if (nums.length !== 0) return d;
      cx = sx;
      cy = sy;
      rx = rsx;
      ry = rsy;
      out += 'z';
      lastOutCmd = 'z';
      continue;
    }

    if (upper === 'M') {
      if (nums.length < 2 || nums.length % 2 !== 0) return d;
      const x0 = nums[0];
      const y0 = nums[1];
      if (isFirstMove) {
        cx = x0;
        cy = y0;
        sx = cx;
        sy = cy;
        const ex = round2(cx);
        const ey = round2(cy);
        rx = ex;
        ry = ey;
        rsx = ex;
        rsy = ey;
        emitCmd('M', [ex, ey]);
        // Subsequent coordinate pairs after M are implicit L/l, never repeat M.
        lastOutCmd = '';
        isFirstMove = false;
      } else {
        cx = isRel ? cx + x0 : x0;
        cy = isRel ? cy + y0 : y0;
        sx = cx;
        sy = cy;
        const dx = round2(cx - rx);
        const dy = round2(cy - ry);
        rx = round2(rx + dx);
        ry = round2(ry + dy);
        rsx = rx;
        rsy = ry;
        emitCmd('m', [dx, dy]);
        lastOutCmd = '';
      }
      for (let i = 2; i < nums.length; i += 2) {
        const x = nums[i];
        const y = nums[i + 1];
        cx = isRel ? cx + x : x;
        cy = isRel ? cy + y : y;
        const dx = round2(cx - rx);
        const dy = round2(cy - ry);
        rx = round2(rx + dx);
        ry = round2(ry + dy);
        emitCmd('l', [dx, dy]);
      }
      continue;
    }

    if (upper === 'L' || upper === 'T') {
      if (nums.length < 2 || nums.length % 2 !== 0) return d;
      const outLetter = upper.toLowerCase();
      for (let i = 0; i < nums.length; i += 2) {
        const x = nums[i];
        const y = nums[i + 1];
        cx = isRel ? cx + x : x;
        cy = isRel ? cy + y : y;
        const dx = round2(cx - rx);
        const dy = round2(cy - ry);
        rx = round2(rx + dx);
        ry = round2(ry + dy);
        emitCmd(outLetter, [dx, dy]);
      }
      continue;
    }

    if (upper === 'H') {
      if (nums.length < 1) return d;
      for (let i = 0; i < nums.length; i++) {
        cx = isRel ? cx + nums[i] : nums[i];
        const dx = round2(cx - rx);
        rx = round2(rx + dx);
        emitCmd('h', [dx]);
      }
      continue;
    }

    if (upper === 'V') {
      if (nums.length < 1) return d;
      for (let i = 0; i < nums.length; i++) {
        cy = isRel ? cy + nums[i] : nums[i];
        const dy = round2(cy - ry);
        ry = round2(ry + dy);
        emitCmd('v', [dy]);
      }
      continue;
    }

    if (upper === 'C') {
      if (nums.length < 6 || nums.length % 6 !== 0) return d;
      for (let i = 0; i < nums.length; i += 6) {
        const ax1 = isRel ? cx + nums[i] : nums[i];
        const ay1 = isRel ? cy + nums[i + 1] : nums[i + 1];
        const ax2 = isRel ? cx + nums[i + 2] : nums[i + 2];
        const ay2 = isRel ? cy + nums[i + 3] : nums[i + 3];
        const ax = isRel ? cx + nums[i + 4] : nums[i + 4];
        const ay = isRel ? cy + nums[i + 5] : nums[i + 5];
        const dx1 = round2(ax1 - rx);
        const dy1 = round2(ay1 - ry);
        const dx2 = round2(ax2 - rx);
        const dy2 = round2(ay2 - ry);
        const dx = round2(ax - rx);
        const dy = round2(ay - ry);
        cx = ax;
        cy = ay;
        rx = round2(rx + dx);
        ry = round2(ry + dy);
        emitCmd('c', [dx1, dy1, dx2, dy2, dx, dy]);
      }
      continue;
    }

    if (upper === 'S' || upper === 'Q') {
      if (nums.length < 4 || nums.length % 4 !== 0) return d;
      const outLetter = upper.toLowerCase();
      for (let i = 0; i < nums.length; i += 4) {
        const ax1 = isRel ? cx + nums[i] : nums[i];
        const ay1 = isRel ? cy + nums[i + 1] : nums[i + 1];
        const ax = isRel ? cx + nums[i + 2] : nums[i + 2];
        const ay = isRel ? cy + nums[i + 3] : nums[i + 3];
        const dx1 = round2(ax1 - rx);
        const dy1 = round2(ay1 - ry);
        const dx = round2(ax - rx);
        const dy = round2(ay - ry);
        cx = ax;
        cy = ay;
        rx = round2(rx + dx);
        ry = round2(ry + dy);
        emitCmd(outLetter, [dx1, dy1, dx, dy]);
      }
      continue;
    }

    return d;
  }

  return out || d;
}

export function relativizeSvgPaths(svg) {
  if (typeof svg !== 'string' || !svg.includes('<path')) return svg;
  return svg.replace(SVG_PATH_TAG_RE, (tag) =>
    tag.replace(SVG_D_ATTR_RE, (_m, prefix, quote, pathData) => {
      const optimized = relativizeSvgPathData(pathData);
      return `${prefix}${quote}${optimized}${quote}`;
    }),
  );
}

async function writeFileAtomic(targetPath, data) {
  await mkdir(dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.${process.pid}.${randomUUID().slice(0, 8)}.tmp`;
  await writeFile(tmpPath, data);
  let lastErr;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await rename(tmpPath, targetPath);
      return;
    } catch (err) {
      lastErr = err;
      const code = err && typeof err === 'object' ? err.code : '';
      if ((code === 'EPERM' || code === 'EBUSY' || code === 'EACCES') && attempt < 3) {
        await new Promise((r) => setTimeout(r, 50 * (attempt + 1)));
        continue;
      }
      await rm(tmpPath, { force: true }).catch(() => {});
      throw err;
    }
  }
  await rm(tmpPath, { force: true }).catch(() => {});
  throw lastErr;
}

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

export function validateFollowScoreLayout(layout, expectedPageCount) {
  if (!layout || typeof layout !== 'object') {
    return 'Missing layout object for MusicXML sheet pack';
  }
  if (!Array.isArray(layout.pages) || layout.pages.length !== expectedPageCount) {
    return `layout.pages length (${layout.pages?.length ?? 'missing'}) !== pages.length (${expectedPageCount})`;
  }
  for (let i = 0; i < layout.pages.length; i++) {
    const box = layout.pages[i]?.box;
    if (!Array.isArray(box) || box.length !== 4 || !box.every(isFiniteNumber)) {
      return `layout.pages[${i}].box is invalid`;
    }
  }
  if (!Array.isArray(layout.rows) || layout.rows.length === 0) {
    return 'layout.rows must be a non-empty array';
  }
  for (let i = 0; i < layout.rows.length; i++) {
    const row = layout.rows[i];
    if (
      !row ||
      !Number.isInteger(row.page) ||
      row.page < 0 ||
      row.page >= expectedPageCount ||
      !isFiniteNumber(row.moment) ||
      !isFiniteNumber(row.end) ||
      !isFiniteNumber(row.left) ||
      !isFiniteNumber(row.right) ||
      !isFiniteNumber(row.top) ||
      !isFiniteNumber(row.bottom)
    ) {
      return `layout.rows[${i}] has invalid geometry`;
    }
  }
  if (!Array.isArray(layout.measures) || layout.measures.length === 0) {
    return 'layout.measures must be a non-empty array';
  }
  for (let i = 0; i < layout.measures.length; i++) {
    const m = layout.measures[i];
    if (
      !m ||
      !Number.isInteger(m.row) ||
      m.row < 0 ||
      m.row >= layout.rows.length ||
      !isFiniteNumber(m.moment) ||
      !isFiniteNumber(m.end) ||
      !isFiniteNumber(m.left) ||
      !isFiniteNumber(m.right)
    ) {
      return `layout.measures[${i}] has invalid geometry`;
    }
  }
  return null;
}

export function validatePackBuffer(buffer, expected = {}) {
  if (!Buffer.isBuffer(buffer) && !(buffer instanceof Uint8Array)) {
    return { ok: false, error: 'Pack is not a Buffer/Uint8Array' };
  }
  if (buffer.byteLength === 0) {
    return { ok: false, error: 'Empty pack file' };
  }
  const isGzipMagic = buffer.byteLength >= 2 && buffer[0] === 0x1f && buffer[1] === 0x8b;
  const encoding =
    expected.ext === 'br' ? 'br' : expected.ext === 'bin' ? 'gzip' : isGzipMagic ? 'gzip' : 'br';
  let rawJson;
  try {
    rawJson = (encoding === 'br' ? brotliDecompressSync(buffer) : gunzipSync(buffer)).toString(
      'utf8',
    );
  } catch (err) {
    return {
      ok: false,
      error: `Invalid ${encoding === 'br' ? 'brotli' : 'gzip'} payload: ${formatError(err)}`,
    };
  }
  let pack;
  try {
    pack = JSON.parse(rawJson);
  } catch (err) {
    return { ok: false, error: `Invalid JSON payload: ${formatError(err)}` };
  }
  if (!pack || typeof pack !== 'object') {
    return { ok: false, error: 'Decoded pack is not a JSON object' };
  }

  const kind = expected.kind ?? (pack.v === PLAYBACK_VERSION ? 'playback' : pack.kind);
  if (expected.hash && pack.hash !== expected.hash) {
    return { ok: false, error: `Pack hash mismatch: expected ${expected.hash}, got ${pack.hash}` };
  }
  if (typeof pack.hash !== 'string' || !SHA256_RE.test(pack.hash)) {
    return { ok: false, error: `Invalid pack hash: ${String(pack.hash)}` };
  }

  if (kind === 'playback') {
    if (encoding !== 'gzip') {
      return { ok: false, error: 'Playback packs must be gzip-compressed .bin files' };
    }
    if (pack.v !== PLAYBACK_VERSION) {
      return {
        ok: false,
        error: `Expected playback version ${PLAYBACK_VERSION}, got ${String(pack.v)}`,
      };
    }
    if (typeof pack.midiBase64 !== 'string' || !pack.midiBase64.length) {
      return { ok: false, error: 'Missing midiBase64 in playback pack' };
    }
    let midiBytes;
    try {
      midiBytes = Buffer.from(pack.midiBase64, 'base64');
      if (midiBytes.length < 14 || midiBytes.subarray(0, 4).toString('ascii') !== 'MThd') {
        throw new Error('decoded MIDI missing MThd header');
      }
      const parsedMidi = new tone.Midi(midiBytes);
      if (!(parsedMidi.duration > 0)) {
        return { ok: false, error: 'Decoded MIDI has zero duration' };
      }
    } catch (err) {
      return { ok: false, error: `Invalid MIDI in playback pack: ${formatError(err)}` };
    }
    if (typeof pack.expressionText !== 'string' || !pack.expressionText.trim()) {
      return { ok: false, error: 'Missing or empty expressionText in playback pack' };
    }
    if (typeof pack.ornamentText !== 'string') {
      return { ok: false, error: 'Invalid ornamentText in playback pack' };
    }
    if (!Array.isArray(pack.rawAnnotations)) {
      return { ok: false, error: 'Invalid rawAnnotations in playback pack' };
    }
    if (!Array.isArray(pack.writtenChords)) {
      return { ok: false, error: 'Invalid writtenChords in playback pack' };
    }
    return {
      ok: true,
      pack,
      kind: 'playback',
      format: 'ly',
      ext: 'bin',
      uncompressedBytes: Buffer.byteLength(rawJson),
    };
  }

  if (kind !== 'wide' && kind !== 'compact') {
    return { ok: false, error: `Invalid pack kind: ${String(kind)}` };
  }
  const expectedVersion = encoding === 'br' ? XML_SHEET_VERSION : SHEET_VERSION;
  if (pack.v !== expectedVersion) {
    return { ok: false, error: `Expected sheet version ${expectedVersion}, got ${String(pack.v)}` };
  }
  if (pack.kind !== kind) {
    return { ok: false, error: `Pack kind mismatch: expected ${kind}, got ${String(pack.kind)}` };
  }
  if (encoding === 'br' && pack.format !== 'xml') {
    return {
      ok: false,
      error: `Brotli ${XML_SHEET_VERSION} packs must have format "xml", got ${String(pack.format)}`,
    };
  }
  if (pack.format !== 'ly' && pack.format !== 'xml') {
    return { ok: false, error: `Invalid pack format: ${String(pack.format)}` };
  }
  if (expected.format && pack.format !== expected.format) {
    return {
      ok: false,
      error: `Pack format mismatch: expected ${expected.format}, got ${pack.format}`,
    };
  }
  if (!Array.isArray(pack.pages) || pack.pages.length === 0) {
    return { ok: false, error: 'pages must be a non-empty array' };
  }
  for (let i = 0; i < pack.pages.length; i++) {
    const p = pack.pages[i];
    if (typeof p !== 'string' || !p.includes('</svg>')) {
      return { ok: false, error: `pages[${i}] is not a valid SVG string` };
    }
  }
  if (pack.format === 'ly') {
    if (!pack.pages.some((p) => p.includes('data-row-ink'))) {
      return { ok: false, error: 'LilyPond SVG pages missing data-row-ink markers' };
    }
  } else {
    const layoutErr = validateFollowScoreLayout(pack.layout, pack.pages.length);
    if (layoutErr) return { ok: false, error: layoutErr };
  }
  return {
    ok: true,
    pack,
    kind,
    format: pack.format,
    ext: encoding === 'br' ? 'br' : 'bin',
    pageCount: pack.pages.length,
    uncompressedBytes: Buffer.byteLength(rawJson),
  };
}

async function readValidCachedPack(filePath, expected) {
  if (!existsSync(filePath)) return null;
  try {
    const bytes = await readFile(filePath);
    const check = validatePackBuffer(bytes, expected);
    if (!check.ok) return null;
    return { bytes, ...check };
  } catch {
    return null;
  }
}

async function loadManifestSpecs() {
  const specs = [
    {
      manifestName: 'seed',
      manifestPath: resolve(REPO_ROOT, 'catalog/seed/manifest.json'),
      baseDir: resolve(REPO_ROOT, 'catalog/seed/files'),
    },
    {
      manifestName: 'works-editions',
      manifestPath: resolve(REPO_ROOT, 'catalog/works/editions/manifest.json'),
      baseDir: resolve(REPO_ROOT, 'catalog/works/editions'),
    },
  ];
  const collectionsDir = resolve(REPO_ROOT, 'catalog/collections');
  const collectionFiles = (await readdir(collectionsDir))
    .filter((name) => name.endsWith('.json'))
    .sort((a, b) => a.localeCompare(b));
  for (const fileName of collectionFiles) {
    specs.push({
      manifestName: fileName.slice(0, -'.json'.length),
      manifestPath: join(collectionsDir, fileName),
      baseDir: resolve(REPO_ROOT, 'catalog/editions'),
    });
  }
  return specs;
}

function buildLocalCandidates(entry, baseDir, extraFilesDir) {
  const candidates = [];
  const fileBase = basename(entry.file);
  if (extraFilesDir) {
    candidates.push(resolve(extraFilesDir, entry.file));
    candidates.push(resolve(extraFilesDir, fileBase));
    const entryHash =
      typeof entry.sha256 === 'string' && SHA256_RE.test(entry.sha256.toLowerCase())
        ? entry.sha256.toLowerCase()
        : null;
    const ext = extname(entry.file).slice(1).toLowerCase();
    if (entryHash && ext) {
      candidates.push(resolve(extraFilesDir, `${entryHash}.${ext}`));
    }
  }
  if (baseDir) {
    candidates.push(resolve(baseDir, entry.file));
  }
  candidates.push(resolve(REPO_ROOT, 'catalog/seed/featured', fileBase));
  candidates.push(resolve(REPO_ROOT, 'catalog/editions', entry.file));
  candidates.push(resolve(REPO_ROOT, 'scores', entry.file));
  candidates.push(resolve(REPO_ROOT, 'scores', fileBase));
  return [...new Set(candidates)];
}

async function readLocalMatchingBytes(candidates, ext, expectedHash, preserveCrlf) {
  const isText = TEXT_SCORE_EXTS.has(ext);
  for (const candidate of candidates) {
    if (!existsSync(candidate)) continue;
    let st;
    try {
      st = await stat(candidate);
    } catch {
      continue;
    }
    if (!st.isFile()) continue;
    const raw = await readFile(candidate);
    if (expectedHash) {
      if (sha256Hex(raw) === expectedHash) {
        return { bytes: raw, hash: expectedHash, source: candidate };
      }
      if (isText) {
        const lf = normalizeLfBuffer(raw);
        if (lf !== raw && sha256Hex(lf) === expectedHash) {
          return { bytes: lf, hash: expectedHash, source: candidate };
        }
      }
      continue;
    }
    // Seed entries without manifest sha256: normalize CRLF->LF for text files to match
    // git HEAD / Linux CI / production D1 catalog_files unless --preserve-crlf is set.
    const bytes = isText && !preserveCrlf ? normalizeLfBuffer(raw) : raw;
    return { bytes, hash: sha256Hex(bytes), source: candidate };
  }
  return null;
}

async function fetchWithRetry(url, init = {}, maxAttempts = 6) {
  let lastError;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: init.signal ?? AbortSignal.timeout(45_000),
      });
      if ((response.status === 429 || response.status >= 500) && attempt < maxAttempts - 1) {
        const retryAfter = Number(response.headers.get('retry-after')) || 0;
        const delaySec = Math.max(retryAfter, Math.min(60, 2 ** attempt));
        await response.body?.cancel().catch(() => {});
        await new Promise((r) => setTimeout(r, (delaySec + Math.random()) * 1000));
        continue;
      }
      return response;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts - 1) {
        const delaySec = Math.min(30, 2 ** attempt);
        await new Promise((r) => setTimeout(r, (delaySec + Math.random()) * 1000));
        continue;
      }
      throw err;
    }
  }
  throw lastError ?? new Error(`Failed request to ${url}`);
}

async function fetchRawScoreFromR2(hash, ext, r2Bucket) {
  const objectName = `${hash}.${ext}`;
  const key = storageKey(objectName);
  const s3Config = resolveR2S3Config();
  let res;

  if (s3Config) {
    const url = s3ObjectUrl(s3Config.endpointBase, r2Bucket, key);
    const { headers } = signS3Request({
      method: 'GET',
      url,
      accessKeyId: s3Config.accessKeyId,
      secretAccessKey: s3Config.secretAccessKey,
      region: s3Config.region,
    });
    res = await fetchWithRetry(url, { method: 'GET', redirect: 'error', headers });
  } else {
    const token = process.env.CLOUDFLARE_API_TOKEN;
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    if (!token || !/^[0-9a-f]{32}$/.test(accountId ?? '')) return null;
    const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${r2Bucket}/objects/${key}`;
    res = await fetchWithRetry(url, {
      method: 'GET',
      redirect: 'error',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  if (res.status === 401 || res.status === 403 || res.status === 404) {
    await res.body?.cancel().catch(() => {});
    return null;
  }
  if (!res.ok) {
    await res.body?.cancel().catch(() => {});
    throw new Error(`R2 GET ${key} HTTP ${res.status}`);
  }
  let bytes = Buffer.from(await res.arrayBuffer());
  if (key.endsWith('.gz')) {
    bytes = gunzipSync(bytes);
  }
  if (sha256Hex(bytes) !== hash) {
    throw new Error(`R2 checksum mismatch for ${key}: expected ${hash}, got ${sha256Hex(bytes)}`);
  }
  return { bytes, hash, source: `r2://${r2Bucket}/${key}` };
}

async function fetchRawScoreFromOrigin(job, catalogOrigin) {
  if (!catalogOrigin) return null;
  const origin = catalogOrigin.replace(/\/+$/, '');
  const url = `${origin}/api/catalog/files/${job.hash}.${job.ext}`;
  const res = await fetchWithRetry(url, { method: 'GET' });
  if (res.status === 404) {
    await res.body?.cancel().catch(() => {});
    return null;
  }
  if (!res.ok) {
    await res.body?.cancel().catch(() => {});
    throw new Error(`GET ${url} HTTP ${res.status}`);
  }
  const bytes = Buffer.from(await res.arrayBuffer());
  const actual = sha256Hex(bytes);
  if (actual !== job.hash) {
    throw new Error(`Origin checksum mismatch for ${url}: expected ${job.hash}, got ${actual}`);
  }
  return { bytes, hash: job.hash, source: url };
}

async function loadRawScoreBytes(job, options) {
  if (job.cachedBytes) {
    return { bytes: job.cachedBytes, hash: job.hash, source: job.cachedSource };
  }
  const local = await readLocalMatchingBytes(
    job.localCandidates,
    job.ext,
    job.hash,
    options.preserveCrlf,
  );
  if (local) return local;

  if (options.noRemoteFetch) {
    throw new Error(
      `Score file not found locally for ${job.primaryId} (${job.file}) and --no-remote-fetch is set`,
    );
  }

  // Prefer direct R2 API read when credentials are configured to avoid public Worker rate limits.
  const fromR2 = await fetchRawScoreFromR2(job.hash, job.ext, options.r2Bucket).catch(() => null);
  if (fromR2) return fromR2;

  const fromOrigin = await fetchRawScoreFromOrigin(job, options.catalogOrigin);
  if (fromOrigin) return fromOrigin;

  throw new Error(
    `Score file missing locally and remotely for ${job.primaryId} (${job.file}, sha256=${job.hash})`,
  );
}

async function discoverCatalogJobs(options) {
  const specs = await loadManifestSpecs();
  const scoreFilters = new Set(options.scores);
  const matchedScoreIds = new Set();
  const collectionFilters = options.collections.map((c) => c.toLowerCase());

  const allMatchingEntries = [];
  let totalCatalogEntries = 0;

  for (const spec of specs) {
    const manifest = JSON.parse(await readFile(spec.manifestPath, 'utf8'));
    const scores = Array.isArray(manifest.scores) ? manifest.scores : [];
    for (const entry of scores) {
      if (!entry || typeof entry.file !== 'string' || typeof entry.id !== 'string') continue;
      const ext = extname(entry.file).slice(1).toLowerCase();
      if (!PRECOMPILABLE_EXTS.has(ext)) continue;
      totalCatalogEntries++;

      const format = ext === 'ly' ? 'ly' : 'xml';
      if (scoreFilters.size > 0) {
        if (!scoreFilters.has(entry.id)) continue;
        matchedScoreIds.add(entry.id);
      }
      if (options.format !== 'all' && format !== options.format) continue;
      if (collectionFilters.length > 0) {
        const manifestLower = spec.manifestName.toLowerCase();
        const colLower = String(entry.collection ?? '').toLowerCase();
        const matched = collectionFilters.some(
          (f) => manifestLower === f || colLower === f || colLower.includes(f),
        );
        if (!matched) continue;
      }

      allMatchingEntries.push({
        id: entry.id,
        file: entry.file,
        ext,
        format,
        collection: entry.collection ?? '',
        manifestName: spec.manifestName,
        baseDir: spec.baseDir,
        manifestSha256:
          typeof entry.sha256 === 'string' && SHA256_RE.test(entry.sha256.toLowerCase())
            ? entry.sha256.toLowerCase()
            : null,
        localCandidates: buildLocalCandidates(entry, spec.baseDir, options.filesDir),
      });
    }
  }

  if (scoreFilters.size > 0) {
    const unknown = [...scoreFilters].filter((id) => !matchedScoreIds.has(id));
    if (unknown.length > 0) {
      throw new Error(`Unknown score ID(s) not found in catalog manifests: ${unknown.join(', ')}`);
    }
  }

  // Deduplicate by raw SHA-256 hash so identical files referenced by multiple entries compile once.
  const jobsByHash = new Map();
  const discoveryFailures = [];

  for (const entry of allMatchingEntries) {
    let hash = entry.manifestSha256;
    let cachedBytes = null;
    let cachedSource = null;

    if (!hash) {
      const local = await readLocalMatchingBytes(
        entry.localCandidates,
        entry.ext,
        null,
        options.preserveCrlf,
      );
      if (local) {
        hash = local.hash;
        cachedBytes = local.bytes;
        cachedSource = local.source;
      } else if (!options.noRemoteFetch && options.catalogOrigin) {
        try {
          const origin = options.catalogOrigin.replace(/\/+$/, '');
          const metaRes = await fetchWithRetry(`${origin}/api/catalog/scores/${entry.id}`);
          if (metaRes.ok) {
            const meta = await metaRes.json();
            const m = String(meta?.url ?? '').match(
              /^\/api\/catalog\/files\/([a-f0-9]{64})\.[a-z0-9]+$/,
            );
            if (m) hash = m[1];
          } else {
            await metaRes.body?.cancel().catch(() => {});
          }
        } catch {
          // Recorded below as discovery failure.
        }
      }
    }

    if (!hash) {
      discoveryFailures.push({
        id: entry.id,
        ids: [entry.id],
        hash: null,
        format: entry.format,
        file: entry.file,
        manifest: entry.manifestName,
        stage: 'discover',
        error: `Unable to determine SHA-256 for ${entry.id} (${entry.file})`,
        at: new Date().toISOString(),
      });
      continue;
    }

    const existing = jobsByHash.get(hash);
    if (existing) {
      if (!existing.ids.includes(entry.id)) existing.ids.push(entry.id);
      for (const cand of entry.localCandidates) {
        if (!existing.localCandidates.includes(cand)) existing.localCandidates.push(cand);
      }
      if (!existing.cachedBytes && cachedBytes) {
        existing.cachedBytes = cachedBytes;
        existing.cachedSource = cachedSource;
      }
    } else {
      jobsByHash.set(hash, {
        hash,
        ext: entry.ext,
        format: entry.format,
        primaryId: entry.id,
        ids: [entry.id],
        file: entry.file,
        collection: entry.collection,
        manifestName: entry.manifestName,
        localCandidates: entry.localCandidates,
        cachedBytes,
        cachedSource,
      });
    }
  }

  let jobs = [...jobsByHash.values()];
  if (options.limit !== undefined && jobs.length > options.limit) {
    jobs = jobs.slice(0, options.limit);
  }

  return {
    totalCatalogEntries,
    matchedEntries: allMatchingEntries.length,
    deduplicatedJobs: jobsByHash.size,
    jobs,
    discoveryFailures,
  };
}

function ensureNodeSvgDomGlobals() {
  if (typeof globalThis.DOMParser === 'undefined') {
    globalThis.DOMParser = LinkedomDOMParser;
  }
  if (typeof globalThis.XMLSerializer === 'undefined') {
    globalThis.XMLSerializer = class NodeXMLSerializer {
      serializeToString(node) {
        return String(node);
      }
    };
  }
}

function resolveBrowserChannel() {
  const envChannel = process.env.PLAYWRIGHT_CHANNEL || process.env.PIANORA_BROWSER;
  if (envChannel) {
    return envChannel === 'chromium' ? undefined : envChannel;
  }
  if (process.env.CI) return undefined;
  const localChromePaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
  ];
  if (localChromePaths.some((p) => existsSync(p))) return 'chrome';
  const localEdgePaths = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  if (localEdgePaths.some((p) => existsSync(p))) return 'msedge';
  return undefined;
}

class LilyPondPool {
  constructor({ concurrency, recycleEvery, timeoutMs }) {
    this.concurrency = concurrency;
    this.recycleEvery = recycleEvery;
    this.timeoutMs = timeoutMs;
    this.viteServer = null;
    this.mods = null;
    this.midiOnlyBytes = null;
    this.svgLayoutBytes = null;
    this.slots = [];
  }

  async init() {
    ensureNodeSvgDomGlobals();
    this.viteServer = await createServer({
      root: REPO_ROOT,
      configFile: false,
      appType: 'custom',
      plugins: optionalI18nPlugins(),
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      optimizeDeps: { noDiscovery: true },
      logLevel: 'error',
    });
    const loadEngine = (name) => this.viteServer.ssrLoadModule(`/src/engine/${name}.ts`);
    const [
      { injectSchemeHook },
      { lilyLayout },
      { readScoreFiles },
      { readLilyChords },
      { readFollowScore, performanceOrder },
      midiOnlySource,
    ] = await Promise.all([
      loadEngine('lilyAnnotations'),
      loadEngine('lilyLayout'),
      loadEngine('scoreFiles'),
      loadEngine('harmony'),
      loadEngine('followScore'),
      readFile(resolve(REPO_ROOT, 'src/engine/midiOnly.ily'), 'utf8'),
    ]);
    const encoder = new TextEncoder();
    this.mods = {
      injectSchemeHook,
      readScoreFiles,
      readLilyChords,
      readFollowScore,
      performanceOrder,
    };
    this.midiOnlyBytes = encoder.encode(midiOnlySource);
    this.svgLayoutBytes = {
      wide: encoder.encode(lilyLayout(false)),
      compact: encoder.encode(lilyLayout(true)),
    };
    this.slots = Array.from({ length: this.concurrency }, () => ({
      compiler: null,
      uses: 0,
    }));
  }

  ensureCompiler(slot) {
    if (!slot.compiler) {
      slot.compiler = createReusableCompiler();
      slot.uses = 0;
    }
    return slot.compiler;
  }

  recycleSlot(slot) {
    if (slot.compiler) {
      try {
        slot.compiler.dispose();
      } catch {
        // Ignore disposal errors.
      }
      slot.compiler = null;
      slot.uses = 0;
    }
  }

  async compileJob(slot, job, sourceText, missingKinds, outDir) {
    const { injectSchemeHook, readScoreFiles, readLilyChords, readFollowScore, performanceOrder } =
      this.mods;
    const hookedSource = injectSchemeHook(sourceText);
    const writtenArtifacts = [];
    let widePages = null;

    try {
      const compiler = this.ensureCompiler(slot);

      for (const kind of SHEET_KINDS) {
        if (!missingKinds.has(kind)) continue;
        const settings = 'pianora-svg.ily';
        const result = await compiler.compile(hookedSource, {
          format: 'svg',
          includeSettings: settings,
          files: { [settings]: this.svgLayoutBytes[kind] },
          signal: AbortSignal.timeout(this.timeoutMs),
        });
        const { svgPages } = readScoreFiles(result.files);
        const pack = {
          v: SHEET_VERSION,
          hash: job.hash,
          kind,
          format: 'ly',
          pages: svgPages,
        };
        const gz = gzipSync(JSON.stringify(pack), { level: 9 });
        const check = validatePackBuffer(gz, { hash: job.hash, kind, format: 'ly' });
        if (!check.ok) {
          throw new Error(`LilyPond ${kind} sheet validation failed: ${check.error}`);
        }
        const target = localPackPath(outDir, job.hash, kind);
        await writeFileAtomic(target, gz);
        writtenArtifacts.push({ kind, path: target, bytes: gz.length, pageCount: svgPages.length });
        if (kind === 'wide') widePages = svgPages;
      }

      if (missingKinds.has('playback')) {
        const settings = 'pianora-midi.ily';
        const result = await compiler.compile(hookedSource, {
          format: 'midi',
          includeSettings: settings,
          files: { [settings]: this.midiOnlyBytes },
          signal: AbortSignal.timeout(this.timeoutMs),
        });
        const { midi, rawAnnotations, chordText, ornamentText, expressionText } = readScoreFiles(
          result.files,
        );
        const scoreMidi = new tone.Midi(midi);
        let writtenChords = readLilyChords(chordText, scoreMidi.header.ppq);

        // Exact parity with BrowserLilyPondEngine.compile() in src/engine/lilypond.ts:
        // ChordNames follows printed order; playback MIDI may unfold voltas.
        if (writtenChords.length && sourceText.includes('\\repeat')) {
          if (!widePages) {
            const cachedWide = await readValidCachedPack(localPackPath(outDir, job.hash, 'wide'), {
              hash: job.hash,
              kind: 'wide',
              format: 'ly',
            });
            if (cachedWide?.pack?.pages) {
              widePages = cachedWide.pack.pages;
            } else {
              const svgSettings = 'pianora-svg.ily';
              const svgRes = await compiler.compile(hookedSource, {
                format: 'svg',
                includeSettings: svgSettings,
                files: { [svgSettings]: this.svgLayoutBytes.wide },
                signal: AbortSignal.timeout(this.timeoutMs),
              });
              widePages = readScoreFiles(svgRes.files).svgPages;
            }
          }
          const score = readFollowScore(widePages);
          const order = performanceOrder(score, scoreMidi);
          if (order !== score.measures) {
            const marks = writtenChords;
            writtenChords = [];
            const whole = 4 * scoreMidi.header.ppq;
            let tick = 0;
            for (const bar of order) {
              const start = Math.round(bar.moment * whole);
              const end = Math.round(bar.end * whole);
              for (const mark of marks) {
                const stop = Math.min(mark.endTick ?? end, end);
                if (stop <= start || mark.tick >= end) continue;
                writtenChords.push({
                  ...mark,
                  tick: tick + Math.max(0, mark.tick - start),
                  endTick: tick + stop - start,
                });
              }
              tick += end - start;
            }
          }
        }

        const midiBase64 = Buffer.from(midi.buffer, midi.byteOffset, midi.byteLength).toString(
          'base64',
        );
        const playbackPack = {
          v: PLAYBACK_VERSION,
          hash: job.hash,
          midiBase64,
          expressionText,
          ornamentText,
          rawAnnotations,
          writtenChords,
        };
        const gz = gzipSync(JSON.stringify(playbackPack), { level: 9 });
        const check = validatePackBuffer(gz, { hash: job.hash, kind: 'playback', format: 'ly' });
        if (!check.ok) {
          throw new Error(`LilyPond playback validation failed: ${check.error}`);
        }
        const target = localPackPath(outDir, job.hash, 'playback');
        await writeFileAtomic(target, gz);
        writtenArtifacts.push({ kind: 'playback', path: target, bytes: gz.length });
      }

      slot.uses++;
      if (slot.uses >= this.recycleEvery) {
        this.recycleSlot(slot);
      }
      return writtenArtifacts;
    } catch (err) {
      // Recycle the WASM worker immediately after any error or timeout.
      this.recycleSlot(slot);
      throw err;
    }
  }

  async close() {
    for (const slot of this.slots) {
      this.recycleSlot(slot);
    }
    this.slots = [];
    if (this.viteServer) {
      await this.viteServer.close();
      this.viteServer = null;
    }
  }
}

class MusicXmlPool {
  constructor({ concurrency, recycleEvery, timeoutMs }) {
    this.concurrency = concurrency;
    this.recycleEvery = recycleEvery;
    this.timeoutMs = timeoutMs;
    this.viteServer = null;
    this.origin = null;
    this.browser = null;
    this.context = null;
    this.pendingSources = new Map();
    this.slots = [];
  }

  async init() {
    const pendingSources = this.pendingSources;
    const sourceMiddlewarePlugin = {
      name: 'opuslin-precompile-source-middleware',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.method === 'GET' && req.url?.startsWith('/__precompile_source/')) {
            const token = req.url.slice('/__precompile_source/'.length).split('?')[0];
            const entry = pendingSources.get(token);
            if (!entry) {
              res.statusCode = 404;
              res.end('Not found');
              return;
            }
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/octet-stream');
            res.setHeader('Cache-Control', 'no-store');
            res.end(entry.bytes);
            return;
          }
          next();
        });
      },
    };

    this.viteServer = await createServer({
      root: REPO_ROOT,
      configFile: false,
      plugins: [sourceMiddlewarePlugin, ...optionalI18nPlugins()],
      resolve: {
        alias: { '@': resolve(REPO_ROOT, 'src') },
      },
      server: {
        host: '127.0.0.1',
        port: 0,
        hmr: false,
        ws: false,
        watch: null,
      },
      optimizeDeps: {
        exclude: ['@sightread/lilypond-wasm', 'onnxruntime-web'],
      },
      logLevel: 'error',
    });
    await this.viteServer.listen();
    const addr = this.viteServer.httpServer?.address();
    if (!addr || typeof addr === 'string') {
      throw new Error('Failed to bind local Vite precompile server port');
    }
    this.origin = `http://127.0.0.1:${addr.port}`;

    const { chromium } = await import('@playwright/test');
    const managedExists = existsSync(chromium.executablePath());
    const channel =
      process.env.PLAYWRIGHT_CHANNEL || process.env.PIANORA_BROWSER
        ? resolveBrowserChannel()
        : managedExists
          ? undefined
          : resolveBrowserChannel();

    this.browser = await chromium.launch({
      headless: true,
      ...(channel ? { channel } : {}),
      args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
    });
    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 900 },
      deviceScaleFactor: 1,
    });

    this.slots = Array.from({ length: this.concurrency }, () => ({
      page: null,
      uses: 0,
    }));
  }

  async ensurePage(slot) {
    if (slot.page && !slot.page.isClosed()) {
      return slot.page;
    }
    const page = await this.context.newPage();
    page.setDefaultTimeout(this.timeoutMs);
    await page.goto(`${this.origin}/scripts/precompile-xml-harness.html`, {
      waitUntil: 'domcontentloaded',
      timeout: this.timeoutMs,
    });
    await page.waitForFunction(() => Boolean(window.__OPUSLIN_PRECOMPILE__?.ready), null, {
      timeout: this.timeoutMs,
    });
    slot.page = page;
    slot.uses = 0;
    return page;
  }

  async recycleSlot(slot) {
    const page = slot.page;
    slot.page = null;
    slot.uses = 0;
    if (page && !page.isClosed()) {
      await page.close().catch(() => {});
    }
  }

  async compileJob(slot, job, rawBytes, missingKinds, outDir) {
    const token = randomUUID();
    this.pendingSources.set(token, { bytes: rawBytes });
    const kinds = SHEET_KINDS.filter((k) => missingKinds.has(k));
    const fileName = basename(job.file);

    let timer;
    try {
      const page = await this.ensurePage(slot);
      const evalPromise = page.evaluate(
        async (payload) => window.__OPUSLIN_PRECOMPILE__.renderScore(payload),
        {
          sourceUrl: `/__precompile_source/${token}`,
          fileName,
          kinds,
        },
      );
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`MusicXML render timed out after ${this.timeoutMs}ms`)),
          this.timeoutMs,
        );
      });
      const rendered = await Promise.race([evalPromise, timeoutPromise]);
      clearTimeout(timer);

      const writtenArtifacts = [];
      for (const kind of kinds) {
        const entry = rendered?.outputs?.[kind];
        if (!entry) {
          throw new Error(`Missing rendered ${kind} output for ${job.primaryId}`);
        }
        const optimizedPages = entry.pages.map((svg) => relativizeSvgPaths(svg));
        const pack = {
          v: XML_SHEET_VERSION,
          hash: job.hash,
          kind,
          format: 'xml',
          pages: optimizedPages,
          layout: entry.layout,
        };
        const br = brotliCompressSync(Buffer.from(JSON.stringify(pack), 'utf8'), {
          params: {
            [zlibConstants.BROTLI_PARAM_MODE]: zlibConstants.BROTLI_MODE_TEXT,
            [zlibConstants.BROTLI_PARAM_QUALITY]: XML_BROTLI_QUALITY,
          },
        });
        const check = validatePackBuffer(br, { hash: job.hash, kind, format: 'xml', ext: 'br' });
        if (!check.ok) {
          throw new Error(`MusicXML ${kind} sheet validation failed: ${check.error}`);
        }
        const target = localPackPath(outDir, job.hash, kind, 'xml');
        await writeFileAtomic(target, br);
        writtenArtifacts.push({
          kind,
          ext: 'br',
          path: target,
          bytes: br.length,
          pageCount: optimizedPages.length,
        });
      }

      slot.uses++;
      if (slot.uses >= this.recycleEvery) {
        await this.recycleSlot(slot);
      }
      return writtenArtifacts;
    } catch (err) {
      clearTimeout(timer);
      await this.recycleSlot(slot);
      throw err;
    } finally {
      this.pendingSources.delete(token);
    }
  }

  async close() {
    for (const slot of this.slots) {
      await this.recycleSlot(slot);
    }
    this.slots = [];
    this.pendingSources.clear();
    if (this.context) {
      await this.context.close().catch(() => {});
      this.context = null;
    }
    if (this.browser) {
      await this.browser.close().catch(() => {});
      this.browser = null;
    }
    if (this.viteServer) {
      await this.viteServer.close().catch(() => {});
      this.viteServer = null;
    }
  }
}

async function listPackFiles(outDir) {
  const results = [];
  const walk = async (dir) => {
    if (!existsSync(dir)) return;
    const entries = await readdir(dir, { withFileTypes: true });
    for (const ent of entries) {
      const fullPath = join(dir, ent.name);
      if (ent.isDirectory()) {
        await walk(fullPath);
      } else if (ent.isFile() && (ent.name.endsWith('.bin') || ent.name.endsWith('.br'))) {
        results.push(fullPath);
      }
    }
  };
  await walk(outDir);
  results.sort((a, b) => a.localeCompare(b));
  return results;
}

async function runVerify(outDir, allowedHashes = null) {
  const started = Date.now();
  const files = await listPackFiles(outDir);
  const failures = [];
  const sizes = [];
  const byKind = {
    wide: { count: 0, totalBytes: 0, maxBytes: 0 },
    compact: { count: 0, totalBytes: 0, maxBytes: 0 },
    playback: { count: 0, totalBytes: 0, maxBytes: 0 },
  };
  const byFormat = {
    ly: { count: 0, totalBytes: 0 },
    xml: { count: 0, totalBytes: 0 },
  };

  let checked = 0;
  let validCount = 0;
  let totalBytes = 0;

  for (const filePath of files) {
    const name = basename(filePath);
    const match = PACK_FILE_RE.exec(name);
    if (!match) {
      checked++;
      failures.push({
        file: filePath,
        error:
          'Filename does not match <64hex>.(wide|compact|playback).bin or <64hex>.(wide|compact).br',
      });
      continue;
    }
    const [, hash, binKind, binExt, brKind, brExt] = match;
    const kind = binKind || brKind;
    const ext = binExt || brExt;
    if (allowedHashes && !allowedHashes.has(hash)) continue;
    checked++;

    const parentDir = basename(dirname(filePath));
    const expectedDir =
      kind === 'playback' ? PLAYBACK_VERSION : ext === 'br' ? XML_SHEET_VERSION : SHEET_VERSION;
    if (parentDir !== expectedDir && resolve(dirname(filePath)) !== resolve(outDir)) {
      failures.push({
        file: filePath,
        hash,
        kind,
        ext,
        error: `Unexpected version directory "${parentDir}" (expected "${expectedDir}")`,
      });
      continue;
    }

    let bytes;
    try {
      bytes = await readFile(filePath);
    } catch (err) {
      failures.push({ file: filePath, hash, kind, ext, error: `Read failed: ${formatError(err)}` });
      continue;
    }

    const res = validatePackBuffer(bytes, { hash, kind, ext });
    if (!res.ok) {
      failures.push({ file: filePath, hash, kind, ext, error: res.error });
      continue;
    }

    validCount++;
    totalBytes += bytes.length;
    sizes.push(bytes.length);
    const kb = byKind[kind];
    kb.count++;
    kb.totalBytes += bytes.length;
    if (bytes.length > kb.maxBytes) kb.maxBytes = bytes.length;

    const fb = byFormat[res.format];
    if (fb) {
      fb.count++;
      fb.totalBytes += bytes.length;
    }
  }

  const avgBytes = sizes.length ? totalBytes / sizes.length : 0;
  const maxBytes = sizes.length ? Math.max(...sizes) : 0;
  const minBytes = sizes.length ? Math.min(...sizes) : 0;

  const summarizeBucket = (b) => ({
    count: b.count,
    totalMB: Number((b.totalBytes / (1024 * 1024)).toFixed(3)),
    avgKB: b.count ? Number((b.totalBytes / b.count / 1024).toFixed(2)) : 0,
    ...(b.maxBytes !== undefined ? { maxKB: Number((b.maxBytes / 1024).toFixed(2)) } : {}),
  });

  return {
    mode: 'verify',
    outDir,
    count: checked,
    validCount,
    failedCount: failures.length,
    totalBytes,
    totalMB: Number((totalBytes / (1024 * 1024)).toFixed(3)),
    avgKB: Number((avgBytes / 1024).toFixed(2)),
    minKB: Number((minBytes / 1024).toFixed(2)),
    maxKB: Number((maxBytes / 1024).toFixed(2)),
    byKind: {
      wide: summarizeBucket(byKind.wide),
      compact: summarizeBucket(byKind.compact),
      playback: summarizeBucket(byKind.playback),
    },
    byFormat: {
      ly: summarizeBucket(byFormat.ly),
      xml: summarizeBucket(byFormat.xml),
    },
    failures,
    elapsedSeconds: Number(((Date.now() - started) / 1000).toFixed(2)),
  };
}

function resolveWranglerBin() {
  const localBin = join(REPO_ROOT, 'node_modules/wrangler/bin/wrangler.js');
  if (existsSync(localBin)) return localBin;
  return null;
}

async function loadWranglerUploadLedger(ledgerPath) {
  const map = new Map();
  if (!existsSync(ledgerPath)) return map;
  try {
    const raw = await readFile(ledgerPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      try {
        const entry = JSON.parse(trimmed);
        if (typeof entry?.key === 'string' && typeof entry?.size === 'number') {
          map.set(entry.key, entry.size);
        }
      } catch {
        // Ignore truncated trailing line after an interrupted run.
      }
    }
  } catch {
    // Ignore unreadable ledger and re-upload cleanly.
  }
  return map;
}

async function runWranglerR2Put({ wranglerBin, bucket, key, filePath, maxAttempts = 4 }) {
  const args = [
    'r2',
    'object',
    'put',
    `${bucket}/${key}`,
    '--file',
    filePath,
    '--content-type',
    'application/octet-stream',
    '--remote',
  ];
  let lastError;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      if (wranglerBin) {
        await execFile(process.execPath, [wranglerBin, ...args], {
          cwd: REPO_ROOT,
          timeout: 120_000,
          maxBuffer: 4 * 1024 * 1024,
        });
      } else {
        const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
        await execFile(npxCmd, ['wrangler', ...args], {
          cwd: REPO_ROOT,
          timeout: 120_000,
          maxBuffer: 4 * 1024 * 1024,
        });
      }
      return;
    } catch (err) {
      lastError = err;
      const stderr =
        err && typeof err === 'object' && 'stderr' in err ? String(err.stderr || '') : '';
      // Do not retry obvious authentication/permission errors.
      if (/Authentication error|not logged in|Unauthorized|403 Forbidden/i.test(stderr)) {
        throw new Error(`wrangler r2 object put ${key} failed: ${stderr.trim().slice(0, 240)}`);
      }
      if (attempt < maxAttempts - 1) {
        const delayMs = (Math.min(20, 2 ** attempt) + Math.random()) * 1000;
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      throw new Error(
        `wrangler r2 object put ${key} failed: ${(stderr.trim() || formatError(err)).slice(0, 240)}`,
      );
    }
  }
  throw lastError ?? new Error(`wrangler r2 object put ${key} failed`);
}

async function uploadArtifacts(artifacts, options) {
  const started = Date.now();
  const s3Config = resolveR2S3Config();
  let mode;
  if (options.uploadLocal) {
    mode = 'local';
  } else if (options.uploadWrangler) {
    mode = 'wrangler';
  } else if (options.uploadS3) {
    if (!s3Config) {
      throw new Error(
        'R2 S3 upload (--upload-s3) requires R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and a 32-hex CLOUDFLARE_ACCOUNT_ID (or R2_S3_ENDPOINT)',
      );
    }
    mode = 's3';
  } else if (s3Config) {
    mode = 's3';
  } else {
    mode = 'remote';
  }

  let proxy = null;
  let tempWranglerConfig = null;
  let bucket = null;
  let endpoint = null;
  let wranglerBin = null;
  let wranglerLedgerPath = null;
  let wranglerUploaded = null;

  if (mode === 'local') {
    const { getPlatformProxy } = await import('wrangler');
    // Use an R2-only Wrangler config so local R2 uploads do not scan ./dist static assets
    // (which may contain >25 MiB local dev models outside Workers Static Assets).
    tempWranglerConfig = join(
      tmpdir(),
      `opuslin-precompile-r2-${process.pid}-${randomUUID().slice(0, 8)}.json`,
    );
    await writeFile(
      tempWranglerConfig,
      JSON.stringify({
        name: 'pianora',
        compatibility_date: '2025-09-01',
        r2_buckets: [
          {
            binding: 'BIG_FILES',
            bucket_name: options.r2Bucket,
          },
        ],
      }),
    );
    proxy = await getPlatformProxy({
      configPath: tempWranglerConfig,
      ...(options.persistTo && {
        persist: { path: resolve(options.persistTo, 'v3') },
      }),
    });
    bucket = proxy.env.BIG_FILES;
  } else if (mode === 'remote') {
    const { CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID } = process.env;
    if (!CLOUDFLARE_API_TOKEN || !/^[0-9a-f]{32}$/.test(CLOUDFLARE_ACCOUNT_ID ?? '')) {
      throw new Error(
        'Remote R2 upload requires either (1) R2_ACCESS_KEY_ID + R2_SECRET_ACCESS_KEY + CLOUDFLARE_ACCOUNT_ID (S3 API), ' +
          '(2) CLOUDFLARE_API_TOKEN + a 32-hex CLOUDFLARE_ACCOUNT_ID (Cloudflare API v4), ' +
          'or (3) --upload-wrangler (logged-in Wrangler OAuth session)',
      );
    }
    endpoint =
      `https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}` +
      `/r2/buckets/${options.r2Bucket}/objects/`;
  } else if (mode === 'wrangler') {
    wranglerBin = resolveWranglerBin();
    const safeBucket = options.r2Bucket.replace(/[^a-zA-Z0-9._-]/g, '_');
    wranglerLedgerPath = join(options.outDir, `.uploaded-wrangler-${safeBucket}.ndjson`);
    wranglerUploaded = options.force
      ? new Map()
      : await loadWranglerUploadLedger(wranglerLedgerPath);
  }

  const remoteRequest = async (key, method, body) => {
    const headers = {
      Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
    };
    if (method === 'PUT') {
      headers['Content-Type'] = 'application/octet-stream';
    }
    const res = await fetchWithRetry(
      endpoint + key,
      { method, body, redirect: 'error', headers },
      8,
    );
    if ((method === 'HEAD' || method === 'GET') && res.status === 404) {
      await res.body?.cancel().catch(() => {});
      return { exists: false, status: 404 };
    }
    if (method === 'HEAD' && res.status === 405) {
      await res.body?.cancel().catch(() => {});
      return remoteRequest(key, 'GET');
    }
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(
        `R2 ${method} ${key} HTTP ${res.status}${text ? `: ${text.slice(0, 200)}` : ''}`,
      );
    }
    const lenHeader = res.headers.get('content-length');
    await res.body?.cancel().catch(() => {});
    return {
      exists: true,
      status: res.status,
      size: lenHeader ? Number(lenHeader) : null,
    };
  };

  const s3Request = async (key, method, body) => {
    const url = s3ObjectUrl(s3Config.endpointBase, options.r2Bucket, key);
    const payloadHash = body ? sha256Hex(body) : EMPTY_SHA256;
    const { headers } = signS3Request({
      method,
      url,
      accessKeyId: s3Config.accessKeyId,
      secretAccessKey: s3Config.secretAccessKey,
      region: s3Config.region,
      contentType: method === 'PUT' ? 'application/octet-stream' : undefined,
      payloadHash,
    });
    const res = await fetchWithRetry(url, { method, body, redirect: 'error', headers }, 8);
    if (method === 'HEAD' && res.status === 404) {
      await res.body?.cancel().catch(() => {});
      return { exists: false, status: 404, size: null };
    }
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(
        `R2 S3 ${method} ${key} HTTP ${res.status}${text ? `: ${text.slice(0, 200)}` : ''}`,
      );
    }
    const lenHeader = res.headers.get('content-length');
    await res.body?.cancel().catch(() => {});
    return {
      exists: true,
      status: res.status,
      size: lenHeader ? Number(lenHeader) : null,
    };
  };

  let uploaded = 0;
  let skipped = 0;
  let failed = 0;
  let uploadedBytes = 0;
  let processed = 0;
  const failures = [];

  try {
    let cursor = 0;
    const maxUploadConcurrency = mode === 's3' ? 32 : mode === 'local' ? 4 : 8;
    const uploadConcurrency = Math.max(1, Math.min(maxUploadConcurrency, options.concurrency));
    const workers = Array.from({ length: uploadConcurrency }, async () => {
      while (cursor < artifacts.length) {
        const item = artifacts[cursor++];
        const key = objectKeyForArtifact(item);
        try {
          const bytes = await readFile(item.path);
          const check = validatePackBuffer(bytes, {
            hash: item.hash,
            kind: item.kind,
            ext: item.ext,
          });
          if (!check.ok) {
            throw new Error(`Refusing to upload invalid pack ${item.path}: ${check.error}`);
          }

          if (mode === 'local') {
            if (!options.force) {
              const head = await bucket.head(key);
              if (head && head.size === bytes.length) {
                skipped++;
                continue;
              }
            }
            await bucket.put(key, bytes, {
              httpMetadata: { contentType: 'application/octet-stream' },
            });
            const verified = await bucket.head(key);
            if (!verified || verified.size !== bytes.length) {
              throw new Error(`Local R2 size verification failed for ${key}`);
            }
            uploaded++;
            uploadedBytes += bytes.length;
          } else if (mode === 's3') {
            if (!options.force) {
              const probe = await s3Request(key, 'HEAD');
              if (probe.exists && (probe.size === null || probe.size === bytes.length)) {
                skipped++;
                continue;
              }
            }
            await s3Request(key, 'PUT', bytes);
            uploaded++;
            uploadedBytes += bytes.length;
          } else if (mode === 'wrangler') {
            if (!options.force && wranglerUploaded.get(key) === bytes.length) {
              skipped++;
              continue;
            }
            await runWranglerR2Put({
              wranglerBin,
              bucket: options.r2Bucket,
              key,
              filePath: item.path,
            });
            uploaded++;
            uploadedBytes += bytes.length;
            wranglerUploaded.set(key, bytes.length);
            if (wranglerLedgerPath) {
              await mkdir(dirname(wranglerLedgerPath), { recursive: true });
              await appendFile(
                wranglerLedgerPath,
                `${JSON.stringify({ key, size: bytes.length, at: new Date().toISOString() })}\n`,
              ).catch(() => {});
            }
          } else {
            if (!options.force) {
              const probe = await remoteRequest(key, 'HEAD');
              if (probe.exists) {
                skipped++;
                continue;
              }
            }
            await remoteRequest(key, 'PUT', bytes);
            uploaded++;
            uploadedBytes += bytes.length;
          }
        } catch (err) {
          failed++;
          failures.push({
            key,
            path: item.path,
            hash: item.hash,
            kind: item.kind,
            error: formatError(err),
          });
          console.error(`[upload:${mode}] FAIL ${key}: ${formatError(err)}`);
        } finally {
          processed++;
          if (
            artifacts.length >= 100 &&
            (processed % 100 === 0 || processed === artifacts.length)
          ) {
            const elapsedSec = ((Date.now() - started) / 1000).toFixed(1);
            console.error(
              `[upload:${mode}] ${processed}/${artifacts.length} ` +
                `(uploaded=${uploaded}, skipped=${skipped}, failed=${failed}, ${elapsedSec}s)`,
            );
          }
        }
      }
    });
    await Promise.all(workers);
  } finally {
    await proxy?.dispose();
    if (tempWranglerConfig) {
      await rm(tempWranglerConfig, { force: true }).catch(() => {});
    }
  }

  return {
    mode,
    bucket: mode === 'local' ? 'BIG_FILES (local)' : options.r2Bucket,
    total: artifacts.length,
    uploaded,
    skipped,
    failed,
    uploadedBytes,
    elapsedSeconds: Number(((Date.now() - started) / 1000).toFixed(2)),
    failures,
  };
}

async function updateFailuresFile(outDir, succeededHashes, newFailures) {
  const failuresPath = join(outDir, 'failures.json');
  const existing = new Map();
  if (existsSync(failuresPath)) {
    try {
      const prev = JSON.parse(await readFile(failuresPath, 'utf8'));
      const list = Array.isArray(prev) ? prev : Array.isArray(prev?.failures) ? prev.failures : [];
      for (const item of list) {
        const key = item.hash || item.id;
        if (key) existing.set(key, item);
      }
    } catch {
      // Ignore corrupt prior failures.json and rewrite cleanly.
    }
  }
  for (const hash of succeededHashes) {
    existing.delete(hash);
  }
  for (const fail of newFailures) {
    const key = fail.hash || fail.id;
    existing.set(key, fail);
  }
  const merged = [...existing.values()];
  await writeFileAtomic(
    failuresPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        count: merged.length,
        failures: merged,
      },
      null,
      2,
    ) + '\n',
  );
  return failuresPath;
}

async function main() {
  const { values: raw } = parseArgs({
    options: {
      format: { type: 'string', default: 'all' },
      limit: { type: 'string' },
      score: { type: 'string', multiple: true },
      collection: { type: 'string', multiple: true },
      concurrency: { type: 'string', default: '2' },
      out: { type: 'string', default: '.cache/precompiled' },
      force: { type: 'boolean', default: false },
      'upload-local': { type: 'boolean', default: false },
      'persist-to': { type: 'string' },
      'upload-remote': { type: 'boolean', default: false },
      'upload-s3': { type: 'boolean', default: false },
      'upload-wrangler': { type: 'boolean', default: false },
      'r2-bucket': { type: 'string', default: process.env.PIANORA_R2_BUCKET || 'pianora-assets' },
      'upload-only': { type: 'boolean', default: false },
      verify: { type: 'boolean', default: false },
      'catalog-origin': {
        type: 'string',
        default: process.env.PIANORA_CATALOG_ORIGIN ?? 'https://opuslin.uk',
      },
      'files-dir': { type: 'string' },
      'no-remote-fetch': { type: 'boolean', default: false },
      'recycle-every': { type: 'string', default: '20' },
      'timeout-ms': { type: 'string', default: '120000' },
      'preserve-crlf': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
    strict: true,
  });

  if (raw.help) {
    process.stdout.write(USAGE);
    return;
  }

  const format = String(raw.format).toLowerCase();
  if (!['ly', 'xml', 'all'].includes(format)) {
    throw new Error(`Invalid --format "${raw.format}". Expected ly, xml, or all.`);
  }
  const uploadModesSelected = [
    raw['upload-local'] && '--upload-local',
    raw['upload-remote'] && '--upload-remote',
    raw['upload-s3'] && '--upload-s3',
    raw['upload-wrangler'] && '--upload-wrangler',
  ].filter(Boolean);
  if (uploadModesSelected.length > 1) {
    throw new Error(`Specify at most one upload mode (got: ${uploadModesSelected.join(', ')}).`);
  }

  const options = {
    format,
    limit: parsePositiveInt(raw.limit, '--limit'),
    scores: splitListValues(raw.score),
    collections: splitListValues(raw.collection),
    concurrency: parsePositiveInt(raw.concurrency, '--concurrency') ?? 2,
    outDir: resolve(raw.out),
    force: Boolean(raw.force),
    uploadLocal: Boolean(raw['upload-local']),
    persistTo: raw['persist-to'] ? resolve(raw['persist-to']) : undefined,
    uploadRemote: Boolean(raw['upload-remote']),
    uploadS3: Boolean(raw['upload-s3']),
    uploadWrangler: Boolean(raw['upload-wrangler']),
    r2Bucket: raw['r2-bucket'],
    uploadOnly: Boolean(raw['upload-only']),
    verify: Boolean(raw.verify),
    catalogOrigin: raw['catalog-origin'],
    filesDir: raw['files-dir'] ? resolve(raw['files-dir']) : undefined,
    noRemoteFetch: Boolean(raw['no-remote-fetch']),
    recycleEvery: parsePositiveInt(raw['recycle-every'], '--recycle-every') ?? 20,
    timeoutMs: parsePositiveInt(raw['timeout-ms'], '--timeout-ms') ?? 120_000,
    preserveCrlf: Boolean(raw['preserve-crlf']),
  };

  // Standalone --verify mode: re-read and validate .bin files in --out.
  if (options.verify) {
    let allowedHashes = null;
    if (options.scores.length > 0 || options.collections.length > 0) {
      const discovery = await discoverCatalogJobs(options);
      allowedHashes = new Set(discovery.jobs.map((j) => j.hash));
    }
    const report = await runVerify(options.outDir, allowedHashes);
    console.log(JSON.stringify(report, null, 2));
    if (report.failedCount > 0 || report.count === 0) {
      process.exitCode = 1;
    }
    return;
  }

  const hasUploadTarget =
    options.uploadLocal || options.uploadRemote || options.uploadS3 || options.uploadWrangler;

  // Standalone --upload-only mode: upload all valid .bin / .br files currently in --out.
  if (options.uploadOnly) {
    if (!hasUploadTarget) {
      throw new Error(
        '--upload-only requires one of --upload-local, --upload-remote, --upload-s3, or --upload-wrangler',
      );
    }
    const files = await listPackFiles(options.outDir);
    const artifacts = [];
    for (const filePath of files) {
      const m = PACK_FILE_RE.exec(basename(filePath));
      if (!m) continue;
      const [, hash, binKind, binExt, brKind, brExt] = m;
      artifacts.push({ hash, kind: binKind || brKind, ext: binExt || brExt, path: filePath });
    }
    const uploadReport = await uploadArtifacts(artifacts, options);
    console.log(
      JSON.stringify(
        { mode: 'upload-only', outDir: options.outDir, upload: uploadReport },
        null,
        2,
      ),
    );
    if (uploadReport.failed > 0) process.exitCode = 1;
    return;
  }

  const startedAt = Date.now();
  await mkdir(options.outDir, { recursive: true });

  const discovery = await discoverCatalogJobs(options);
  const { jobs, discoveryFailures } = discovery;

  console.error(
    `[precompile] discovered ${discovery.matchedEntries} entries (${discovery.deduplicatedJobs} unique hashes)` +
      ` -> selected ${jobs.length} score(s) [format=${options.format}, concurrency=${options.concurrency}, out=${options.outDir}]`,
  );

  // Pre-check cached artifacts to support instant incremental resume without spinning up
  // LilyPond WASM or Playwright when nothing needs compiling.
  const lyToCompile = [];
  const xmlToCompile = [];
  const allArtifactsToUpload = [];
  let skippedCount = 0;
  let totalBytes = 0;

  for (const job of jobs) {
    const expectedKinds =
      job.format === 'ly' ? ['wide', 'compact', 'playback'] : ['wide', 'compact'];
    const missingKinds = new Set();
    let cachedBytesSum = 0;

    if (options.force) {
      for (const kind of expectedKinds) missingKinds.add(kind);
    } else {
      for (const kind of expectedKinds) {
        const ext = job.format === 'xml' ? 'br' : 'bin';
        const path = localPackPath(options.outDir, job.hash, kind, job.format);
        const valid = await readValidCachedPack(path, {
          hash: job.hash,
          kind,
          format: job.format,
          ext,
        });
        if (valid) {
          cachedBytesSum += valid.bytes.length;
        } else {
          missingKinds.add(kind);
        }
      }
    }

    if (missingKinds.size === 0) {
      skippedCount++;
      totalBytes += cachedBytesSum;
      for (const kind of expectedKinds) {
        allArtifactsToUpload.push({
          hash: job.hash,
          kind,
          ext: job.format === 'xml' ? 'br' : 'bin',
          format: job.format,
          path: localPackPath(options.outDir, job.hash, kind, job.format),
        });
      }
      continue;
    }

    const workItem = { job, missingKinds, expectedKinds };
    if (job.format === 'ly') lyToCompile.push(workItem);
    else xmlToCompile.push(workItem);
  }

  if (skippedCount > 0) {
    console.error(`[precompile] resuming: skipping ${skippedCount} already-valid score(s)`);
  }

  let processedCount = 0;
  const runFailures = [...discoveryFailures];
  const succeededHashes = new Set();
  const totalWork = lyToCompile.length + xmlToCompile.length;
  let completedWork = 0;

  // Phase 1: Compile LilyPond (.ly) scores via @sightread/lilypond-wasm worker pool.
  if (lyToCompile.length > 0) {
    const lyPool = new LilyPondPool({
      concurrency: Math.min(options.concurrency, lyToCompile.length),
      recycleEvery: options.recycleEvery,
      timeoutMs: options.timeoutMs,
    });
    await lyPool.init();
    try {
      let cursor = 0;
      const runSlot = async (slot) => {
        while (cursor < lyToCompile.length) {
          const { job, missingKinds, expectedKinds } = lyToCompile[cursor++];
          const jobStart = Date.now();
          try {
            const { bytes } = await loadRawScoreBytes(job, options);
            const sourceText = bytes.toString('utf8');
            const written = await lyPool.compileJob(
              slot,
              job,
              sourceText,
              missingKinds,
              options.outDir,
            );
            let jobBytes = 0;
            for (const kind of expectedKinds) {
              const p = localPackPath(options.outDir, job.hash, kind, 'ly');
              const st = await stat(p);
              jobBytes += st.size;
              allArtifactsToUpload.push({
                hash: job.hash,
                kind,
                ext: 'bin',
                format: 'ly',
                path: p,
              });
            }
            totalBytes += jobBytes;
            processedCount++;
            completedWork++;
            succeededHashes.add(job.hash);
            const parts = written.map((w) => `${w.kind}=${formatKB(w.bytes)}`).join(' ');
            const sec = ((Date.now() - jobStart) / 1000).toFixed(2);
            console.error(
              `[${completedWork}/${totalWork}] ly ${job.primaryId} (${job.hash.slice(0, 12)}) ${parts} (${sec}s)`,
            );
          } catch (err) {
            completedWork++;
            const msg = formatError(err);
            runFailures.push({
              id: job.primaryId,
              ids: job.ids,
              hash: job.hash,
              format: 'ly',
              file: job.file,
              manifest: job.manifestName,
              stage: 'compile-ly',
              error: msg,
              at: new Date().toISOString(),
            });
            console.error(
              `[${completedWork}/${totalWork}] FAIL ly ${job.primaryId} (${job.hash.slice(0, 12)}): ${msg}`,
            );
          }
        }
      };
      await Promise.all(lyPool.slots.map((slot) => runSlot(slot)));
    } finally {
      await lyPool.close();
    }
  }

  // Phase 2: Compile MusicXML (.mxl / .musicxml / .xml) scores via real Chromium + OSMD.
  if (xmlToCompile.length > 0) {
    const xmlPool = new MusicXmlPool({
      concurrency: Math.min(options.concurrency, xmlToCompile.length),
      recycleEvery: options.recycleEvery,
      timeoutMs: options.timeoutMs,
    });
    await xmlPool.init();
    try {
      let cursor = 0;
      const runSlot = async (slot) => {
        while (cursor < xmlToCompile.length) {
          const { job, missingKinds, expectedKinds } = xmlToCompile[cursor++];
          const jobStart = Date.now();
          try {
            const { bytes } = await loadRawScoreBytes(job, options);
            const written = await xmlPool.compileJob(
              slot,
              job,
              bytes,
              missingKinds,
              options.outDir,
            );
            let jobBytes = 0;
            for (const kind of expectedKinds) {
              const p = localPackPath(options.outDir, job.hash, kind, 'xml');
              const st = await stat(p);
              jobBytes += st.size;
              allArtifactsToUpload.push({
                hash: job.hash,
                kind,
                ext: 'br',
                format: 'xml',
                path: p,
              });
            }
            totalBytes += jobBytes;
            processedCount++;
            completedWork++;
            succeededHashes.add(job.hash);
            const parts = written
              .map((w) => `${w.kind}=${formatKB(w.bytes)}(${w.pageCount}p)`)
              .join(' ');
            const sec = ((Date.now() - jobStart) / 1000).toFixed(2);
            console.error(
              `[${completedWork}/${totalWork}] xml ${job.primaryId} (${job.hash.slice(0, 12)}) ${parts} (${sec}s)`,
            );
          } catch (err) {
            completedWork++;
            const msg = formatError(err);
            runFailures.push({
              id: job.primaryId,
              ids: job.ids,
              hash: job.hash,
              format: 'xml',
              file: job.file,
              manifest: job.manifestName,
              stage: 'compile-xml',
              error: msg,
              at: new Date().toISOString(),
            });
            console.error(
              `[${completedWork}/${totalWork}] FAIL xml ${job.primaryId} (${job.hash.slice(0, 12)}): ${msg}`,
            );
          }
        }
      };
      await Promise.all(xmlPool.slots.map((slot) => runSlot(slot)));
    } finally {
      await xmlPool.close();
    }
  }

  const failuresPath = await updateFailuresFile(options.outDir, succeededHashes, runFailures);

  let uploadReport = null;
  if (hasUploadTarget) {
    const uploadTargetLabel = options.uploadLocal
      ? 'local Wrangler R2'
      : options.uploadWrangler
        ? `remote R2 via Wrangler OAuth (${options.r2Bucket})`
        : options.uploadS3 || resolveR2S3Config()
          ? `remote R2 via S3 API (${options.r2Bucket})`
          : `remote R2 (${options.r2Bucket})`;
    console.error(
      `[precompile] uploading ${allArtifactsToUpload.length} artifact(s) to ${uploadTargetLabel}...`,
    );
    uploadReport = await uploadArtifacts(allArtifactsToUpload, options);
  }

  const elapsedSeconds = Number(((Date.now() - startedAt) / 1000).toFixed(2));
  const summary = {
    mode: 'precompile',
    sheetVersion: SHEET_VERSION,
    xmlSheetVersion: XML_SHEET_VERSION,
    playbackVersion: PLAYBACK_VERSION,
    outDir: options.outDir,
    format: options.format,
    selected: jobs.length,
    processed: processedCount,
    skipped: skippedCount,
    failed: runFailures.length,
    failures: runFailures.map((f) => ({
      id: f.id,
      hash: f.hash,
      format: f.format,
      error: f.error,
    })),
    failuresFile: failuresPath,
    totalBytes,
    totalMB: Number((totalBytes / (1024 * 1024)).toFixed(3)),
    elapsedSeconds,
    ...(uploadReport ? { upload: uploadReport } : {}),
  };

  console.log(JSON.stringify(summary, null, 2));
  if (runFailures.length > 0 || (uploadReport && uploadReport.failed > 0)) {
    process.exitCode = 1;
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await main();
}
