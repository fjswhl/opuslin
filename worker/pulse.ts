// Best-effort same-origin reverse proxy for PostHog event ingestion.
// Strips cookies, authorization and referrer headers, enforces strict path
// and origin allowlists, and never emits 5xx so upstream hiccups cannot
// trigger site availability alerts.

const ALLOWED_UPSTREAM_HOSTS = new Set(['us.i.posthog.com', 'eu.i.posthog.com']);
const ALLOWED_INGEST_PATH = /^\/(?:e|batch|s|i\/v0\/e)\/?$/;
const ALLOWED_QUERY_KEYS = new Set(['ip', 'ver', 'compression', '_', 'beacon']);
const MAX_BODY_BYTES = 256 * 1024;
const PREFIX = '/api/pulse';

export interface PulseEnv {
  POSTHOG_HOST?: string;
}

const baseHeaders = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
  Vary: 'Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site',
};

function upstreamHost(configured?: string): string {
  const host = configured?.trim().toLowerCase();
  return host && ALLOWED_UPSTREAM_HOSTS.has(host) ? host : 'us.i.posthog.com';
}

export async function pulseProxy(request: Request, env: PulseEnv): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { ...baseHeaders, Allow: 'POST' } });
  }
  const url = new URL(request.url);
  const suffix = url.pathname.slice(PREFIX.length);
  if (!ALLOWED_INGEST_PATH.test(suffix)) {
    return new Response(null, { status: 404, headers: baseHeaders });
  }
  const fetchSite = request.headers.get('sec-fetch-site');
  if (
    (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') ||
    request.headers.get('origin') !== url.origin
  ) {
    return new Response(null, { status: 403, headers: baseHeaders });
  }
  const declaredLength = request.headers.get('content-length');
  if (declaredLength !== null) {
    const size = Number(declaredLength);
    if (!Number.isSafeInteger(size) || size < 0 || size > MAX_BODY_BYTES) {
      return new Response(null, { status: 413, headers: baseHeaders });
    }
  }
  let body: ArrayBuffer;
  try {
    body = await request.arrayBuffer();
  } catch {
    return new Response(null, { status: 400, headers: baseHeaders });
  }
  if (body.byteLength > MAX_BODY_BYTES) {
    return new Response(null, { status: 413, headers: baseHeaders });
  }

  const target = new URL(`https://${upstreamHost(env.POSTHOG_HOST)}${suffix}`);
  for (const [key, value] of url.searchParams.entries()) {
    if (ALLOWED_QUERY_KEYS.has(key) && value.length <= 64) {
      target.searchParams.set(key, value);
    }
  }

  const headers = new Headers();
  const contentType = request.headers.get('content-type');
  if (contentType) headers.set('content-type', contentType);
  const contentEncoding = request.headers.get('content-encoding');
  if (contentEncoding) headers.set('content-encoding', contentEncoding);
  const userAgent = request.headers.get('user-agent');
  if (userAgent) headers.set('user-agent', userAgent);
  const acceptLanguage = request.headers.get('accept-language');
  if (acceptLanguage) headers.set('accept-language', acceptLanguage);
  const clientIp = request.headers.get('cf-connecting-ip');
  if (clientIp) headers.set('x-forwarded-for', clientIp);

  try {
    const upstream = await fetch(target.toString(), {
      method: 'POST',
      headers,
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(5000),
    });
    if (upstream.status >= 300 && upstream.status < 400) {
      await upstream.body?.cancel();
      return new Response(null, { status: 204, headers: baseHeaders });
    }
    if (upstream.status >= 500) {
      await upstream.body?.cancel();
      return new Response(null, { status: 204, headers: baseHeaders });
    }
    const responseHeaders = new Headers(baseHeaders);
    const upstreamType = upstream.headers.get('content-type');
    if (upstreamType) responseHeaders.set('content-type', upstreamType);
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch (error) {
    console.warn('Pulse proxy failed', error instanceof Error ? error.message : String(error));
    return new Response(null, { status: 204, headers: baseHeaders });
  }
}
