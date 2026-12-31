import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../../worker/index';
import {
  createAccountD1,
  createAssetsFetcher,
  createCatalogD1,
  createClerkTokenFactory,
  createExecutionContext,
  createMemoryR2,
  createRateLimiter,
} from '../helpers/cloudflare';

describe('worker/pulse (PostHog same-origin reverse proxy)', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  async function makeEnv(posthogHost?: string) {
    const clerk = await createClerkTokenFactory('clerk.opuslin.test', 'https://opuslin.uk');
    const publicReads = createRateLimiter(10);
    return {
      env: {
        ASSETS: createAssetsFetcher({}),
        BIG_FILES: createMemoryR2(),
        CATALOG: createCatalogD1(),
        DB: createAccountD1(),
        PRIVATE_SCORES: createMemoryR2(),
        APP_ORIGIN: clerk.appOrigin,
        CLERK_PUBLISHABLE_KEY: clerk.publishableKey,
        CLERK_JWT_KEY: clerk.jwtKey,
        PUBLIC_READS: publicReads,
        POSTHOG_HOST: posthogHost,
      },
      publicReads,
    };
  }

  it('rejects non-POST methods, non-allowlisted paths, cross-origin requests and oversized bodies', async () => {
    const { env } = await makeEnv();
    const ctx = createExecutionContext();

    const getRes = await worker.fetch(
      new Request('https://opuslin.uk/api/pulse/e/', { method: 'GET' }),
      env,
      ctx,
    );
    expect(getRes.status).toBe(405);

    const badPath = await worker.fetch(
      new Request('https://opuslin.uk/api/pulse/flags/', {
        method: 'POST',
        headers: { Origin: 'https://opuslin.uk', 'Sec-Fetch-Site': 'same-origin' },
        body: '{}',
      }),
      env,
      ctx,
    );
    expect(badPath.status).toBe(404);

    const crossOrigin = await worker.fetch(
      new Request('https://opuslin.uk/api/pulse/e/', {
        method: 'POST',
        headers: { Origin: 'https://evil.example', 'Sec-Fetch-Site': 'cross-site' },
        body: '{}',
      }),
      env,
      ctx,
    );
    expect(crossOrigin.status).toBe(403);

    const oversized = await worker.fetch(
      new Request('https://opuslin.uk/api/pulse/e/', {
        method: 'POST',
        headers: { Origin: 'https://opuslin.uk', 'Sec-Fetch-Site': 'same-origin' },
        body: 'x'.repeat(256 * 1024 + 1),
      }),
      env,
      ctx,
    );
    expect(oversized.status).toBe(413);
  });

  it('forwards allowlisted ingest requests while stripping Cookie, Authorization, Referer and unsafe query params', async () => {
    const { env } = await makeEnv('evil.example.com');
    const ctx = createExecutionContext();

    let forwardedUrl = '';
    let forwardedHeaders: Headers | undefined;
    let forwardedRedirect: RequestInit['redirect'];
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      forwardedUrl = String(input);
      forwardedHeaders = new Headers(init?.headers);
      forwardedRedirect = init?.redirect;
      return new Response('{"status":1}', {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as typeof fetch;

    const res = await worker.fetch(
      new Request(
        'https://opuslin.uk/api/pulse/e/?ip=1&ver=1.467.2&compression=gzip-js&evil=drop',
        {
          method: 'POST',
          headers: {
            Origin: 'https://opuslin.uk',
            'Sec-Fetch-Site': 'same-origin',
            'Content-Type': 'application/json',
            Cookie: '__session=secret-clerk-cookie',
            Authorization: 'Bearer secret-jwt',
            Referer: 'https://opuslin.uk/studio/0123456789abcdef0123456789abcdef',
            'CF-Connecting-IP': '203.0.113.42',
            'User-Agent': 'OpuslinTest/1.0',
          },
          body: JSON.stringify({ event: 'piece_opened' }),
        },
      ),
      env,
      ctx,
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(forwardedUrl).toBe('https://us.i.posthog.com/e/?ip=1&ver=1.467.2&compression=gzip-js');
    expect(forwardedRedirect).toBe('manual');
    expect(forwardedHeaders?.get('cookie')).toBeNull();
    expect(forwardedHeaders?.get('authorization')).toBeNull();
    expect(forwardedHeaders?.get('referer')).toBeNull();
    expect(forwardedHeaders?.get('x-forwarded-for')).toBe('203.0.113.42');
    expect(forwardedHeaders?.get('user-agent')).toBe('OpuslinTest/1.0');
  });

  it('degrades gracefully to 204 instead of 5xx when upstream PostHog fails or returns 503', async () => {
    const { env } = await makeEnv('eu.i.posthog.com');
    const ctx = createExecutionContext();

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toContain('https://eu.i.posthog.com/batch/');
      return new Response('unavailable', { status: 503 });
    }) as typeof fetch;

    const res503 = await worker.fetch(
      new Request('https://opuslin.uk/api/pulse/batch/', {
        method: 'POST',
        headers: { Origin: 'https://opuslin.uk', 'Sec-Fetch-Site': 'same-origin' },
        body: '[]',
      }),
      env,
      ctx,
    );
    expect(res503.status).toBe(204);

    globalThis.fetch = vi.fn(async () => {
      throw new Error('network timeout');
    }) as typeof fetch;

    const resErr = await worker.fetch(
      new Request('https://opuslin.uk/api/pulse/e/', {
        method: 'POST',
        headers: { Origin: 'https://opuslin.uk', 'Sec-Fetch-Site': 'same-origin' },
        body: '{}',
      }),
      env,
      ctx,
    );
    expect(resErr.status).toBe(204);
  });
});
