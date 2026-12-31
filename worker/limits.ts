import { PRECOMPILED_ROUTE_PREFIX } from '../catalog/precompiled.mjs';

// Each Cloudflare rate limit is per edge location. Use D1 for durable account
// quotas. Keep different request patterns separate, especially media ranges.
export interface Protection {
  PUBLIC_READS?: RateLimit;
  LARGE_FILES?: RateLimit;
  PACK_READS?: RateLimit;
  LIBRARY_WRITES?: RateLimit;
  PAUSE_WRITES?: string;
  PAUSE_SHARING?: string;
}

export function limited(retry = 60) {
  return Response.json(
    { code: 'rate_limited' },
    {
      status: 429,
      headers: {
        'Cache-Control': 'private, no-store',
        'Retry-After': String(retry),
      },
    },
  );
}

export async function publicLimit(req: Request, path: string, env: Protection) {
  const group =
    path === '/api/playback'
      ? 'playback'
      : path.startsWith('/api/pulse/')
        ? 'pulse'
        : path.startsWith('/api/catalog/files/') || path.startsWith(PRECOMPILED_ROUTE_PREFIX)
          ? 'scores'
          : path.startsWith('/presets/')
            ? 'redirects'
            : path.startsWith('/api/catalog/')
              ? 'catalog'
              : path.startsWith('/p/')
                ? 'shared'
                : path.startsWith('/recordings/')
                  ? 'audio'
                  : /^\/(performance-)?packs\//.test(path)
                    ? 'pack'
                    : path.startsWith('/playlists/') || path.startsWith('/editor/')
                      ? 'seo'
                      : path.startsWith('/api/')
                        ? 'account'
                        : 'binary';
  const limiter =
    group === 'pack' || group === 'audio' || (req.headers.has('Range') && group === 'binary')
      ? env.PACK_READS
      : group === 'binary'
        ? env.LARGE_FILES
        : env.PUBLIC_READS;
  if (!limiter) return;
  // Cloudflare supplies this header. Do not store or log network addresses.
  const address = req.headers.get('CF-Connecting-IP') || 'local';
  const result = await limiter.limit({ key: group + ':' + address });
  if (!result.success) return limited();
}

export async function writeLimit(env: Protection, owner: string) {
  if (env.PAUSE_WRITES === '1')
    return Response.json(
      { code: 'paused' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  if (env.LIBRARY_WRITES && !(await env.LIBRARY_WRITES.limit({ key: owner })).success)
    return limited();
}
