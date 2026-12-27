/**
 * Zero-ORT WebAssembly 128-bit SIMD Browser Web Worker runner for `OpuslinStreamCRNN v2`
 * (`score_follow_stream.bin` flat `OSF2` weights).
 *
 * - ZERO ONNX Runtime import or external WASM runtime download (~10+ MB saved!).
 * - Lazily downloads the ~1.36 MB flat `OSF2` binary on demand (zero impact on 1 MiB PWA core).
 * - Validates the `OSF2` header & tensor directory BEFORE persisting to the browser Cache API
 *   (`pianora-score-follow-osf2-v1`), preventing SPA `200 OK` HTML fallbacks from poisoning
 *   the cache and auto-evicting any corrupt cached entries.
 * - Executes synchronous single-frame incremental causal inference in ~0.20 ms/frame via
 *   hand-written 128-bit WASM SIMD (`streamCrnnWasm.ts`) with automatic JS fallback.
 */

import { downloadBytes } from '../download';
import { createStreamCrnnWasmRunner, parseOsf2, type StreamCrnnRunner } from './streamCrnnWasm';

const MODEL_CACHE_NAME = 'pianora-score-follow-osf2-v1';

function normalizeOsf2Url(modelUrl: string): string {
  try {
    const parsed = new URL(
      modelUrl,
      typeof location !== 'undefined' ? location.href : 'http://localhost',
    );
    if (parsed.pathname.endsWith('/score_follow_stream.onnx')) {
      parsed.pathname = parsed.pathname.replace(
        /\/score_follow_stream\.onnx$/,
        '/score_follow_stream.bin',
      );
    }
    return parsed.href;
  } catch {
    return modelUrl.replace(/score_follow_stream\.onnx/, 'score_follow_stream.bin');
  }
}

async function downloadValidatedOsf2(url: string): Promise<Uint8Array<ArrayBuffer>> {
  const bytes = await downloadBytes(url);
  // Reject SPA `200 OK` HTML responses or truncated payloads before fallback/caching.
  parseOsf2(bytes);
  return bytes;
}

async function fetchOsf2BytesWithOriginFallback(url: string): Promise<Uint8Array<ArrayBuffer>> {
  try {
    return await downloadValidatedOsf2(url);
  } catch (err) {
    // Before R2 publishes `score_follow_stream.bin` (or if remote returns non-OSF2 HTML),
    // gracefully fall back to same-origin `/models/...`.
    if (typeof location !== 'undefined') {
      try {
        const parsed = new URL(url, location.href);
        if (parsed.origin !== location.origin) {
          const localUrl = new URL(parsed.pathname + parsed.search, location.origin).href;
          return await downloadValidatedOsf2(localUrl);
        }
      } catch {
        /* Fall through to rethrow original error */
      }
    }
    throw err;
  }
}

async function fetchModelBytesCached(url: string): Promise<Uint8Array<ArrayBuffer>> {
  let cache: Cache | null = null;
  if (typeof caches !== 'undefined') {
    try {
      cache = await caches.open(MODEL_CACHE_NAME);
      const hit = await cache.match(url);
      if (hit && hit.ok) {
        try {
          const cachedBytes = new Uint8Array(await hit.arrayBuffer());
          parseOsf2(cachedBytes);
          return cachedBytes;
        } catch {
          // Evict corrupt/poisoned cache entry and fall through to network refetch.
          await cache.delete(url).catch(() => {});
        }
      }
    } catch {
      /* Private browsing / disabled Cache API */
      cache = null;
    }
  }
  const bytes = await fetchOsf2BytesWithOriginFallback(url);
  if (cache) {
    try {
      await cache.put(
        url,
        new Response(bytes, { headers: { 'Content-Type': 'application/octet-stream' } }),
      );
    } catch {
      /* Storage quota full — still use in-memory bytes cleanly. */
    }
  }
  return bytes;
}

export async function createWebNeuralStepRunner(modelUrl: string): Promise<StreamCrnnRunner> {
  const osf2Url = normalizeOsf2Url(modelUrl);
  const bytes = await fetchModelBytesCached(osf2Url);
  return createStreamCrnnWasmRunner(bytes);
}
