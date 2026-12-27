import { describe, expect, it } from 'vitest';
import { signedInOwner, type AccountEnv } from '../../worker/auth';
import { workerMessage } from '../../worker/i18n';
import { limited, publicLimit, writeLimit } from '../../worker/limits';
import { playbackMetric } from '../../worker/playback';
import {
  createAnalyticsDataset,
  createClerkTokenFactory,
  createRateLimiter,
} from '../helpers/cloudflare';

describe('worker/auth (Clerk RS256 JWT verification)', () => {
  it('accepts valid signed tokens and rejects expired, pending, wrong-origin, wrong-issuer, and tampered tokens', async () => {
    const clerk = await createClerkTokenFactory();
    const otherClerk = await createClerkTokenFactory('clerk.opuslin.test', 'https://opuslin.uk');
    const env: AccountEnv = {
      APP_ORIGIN: clerk.appOrigin,
      CLERK_PUBLISHABLE_KEY: clerk.publishableKey,
      CLERK_JWT_KEY: clerk.jwtKey,
    };

    const reqWith = (token?: string) =>
      new Request('https://opuslin.uk/api/library', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

    // Valid token -> returns subject
    expect(await signedInOwner(reqWith(await clerk.sign({ sub: 'user_abc123' })), env)).toBe(
      'user_abc123',
    );

    // Missing / malformed header
    expect(await signedInOwner(reqWith(), env)).toBeNull();
    expect(await signedInOwner(reqWith('not-a-jwt'), env)).toBeNull();

    // Expired token
    expect(await signedInOwner(reqWith(await clerk.sign({ expiresIn: '-2m' })), env)).toBeNull();

    // Pending session status
    expect(await signedInOwner(reqWith(await clerk.sign({ sts: 'pending' })), env)).toBeNull();

    // Foreign azp origin
    expect(
      await signedInOwner(reqWith(await clerk.sign({ azp: 'https://evil.example' })), env),
    ).toBeNull();

    // Wrong issuer
    expect(
      await signedInOwner(reqWith(await clerk.sign({ issuer: 'https://other.clerk.test' })), env),
    ).toBeNull();

    // Invalid sid / sub formats
    expect(await signedInOwner(reqWith(await clerk.sign({ sid: 'invalid_sid' })), env)).toBeNull();
    expect(await signedInOwner(reqWith(await clerk.sign({ sub: 'admin_root' })), env)).toBeNull();

    // Signature from another keypair
    expect(await signedInOwner(reqWith(await otherClerk.sign()), env)).toBeNull();
  });
});

describe('worker/limits', () => {
  it('routes request patterns to isolated rate-limit buckets and returns 429 with Retry-After', async () => {
    const publicReads = createRateLimiter(1);
    const largeFiles = createRateLimiter(1);
    const packReads = createRateLimiter(2);
    const libraryWrites = createRateLimiter(1);
    const env = {
      PUBLIC_READS: publicReads,
      LARGE_FILES: largeFiles,
      PACK_READS: packReads,
      LIBRARY_WRITES: libraryWrites,
    };

    // Catalog hits PUBLIC_READS under "catalog:<ip>"
    const req1 = new Request('https://opuslin.uk/api/catalog/composers', {
      headers: { 'CF-Connecting-IP': '203.0.113.5' },
    });
    expect(await publicLimit(req1, '/api/catalog/composers', env)).toBeUndefined();
    const blocked = await publicLimit(req1, '/api/catalog/composers', env);
    expect(blocked?.status).toBe(429);
    expect(blocked?.headers.get('Retry-After')).toBe('60');
    expect(await blocked?.json()).toEqual({ code: 'rate_limited' });

    // D1-backed SPA SEO routes hit PUBLIC_READS under "seo:<ip>"
    const playlistReq = new Request('https://opuslin.uk/playlists/classical-essentials', {
      headers: { 'CF-Connecting-IP': '203.0.113.5' },
    });
    expect(await publicLimit(playlistReq, '/playlists/classical-essentials', env)).toBeUndefined();
    const editorReq = new Request('https://opuslin.uk/editor/probe-0', {
      headers: { 'CF-Connecting-IP': '203.0.113.5' },
    });
    const seoBlocked = await publicLimit(editorReq, '/editor/probe-0', env);
    expect(seoBlocked?.status).toBe(429);
    expect(publicReads.calls).toContain('seo:203.0.113.5');

    // Non-range binary hits LARGE_FILES, while Range binary routes to PACK_READS
    const binaryReq = new Request('https://opuslin.uk/soundfonts/piano.sf2', {
      headers: { 'CF-Connecting-IP': '203.0.113.5' },
    });
    expect(await publicLimit(binaryReq, '/soundfonts/piano.sf2', env)).toBeUndefined();
    expect(largeFiles.calls).toEqual(['binary:203.0.113.5']);

    const rangeBinaryReq = new Request('https://opuslin.uk/soundfonts/piano.sf2', {
      headers: { 'CF-Connecting-IP': '203.0.113.5', Range: 'bytes=0-1023' },
    });
    expect(await publicLimit(rangeBinaryReq, '/soundfonts/piano.sf2', env)).toBeUndefined();
    expect(packReads.calls).toEqual(['binary:203.0.113.5']);

    // Write pause flag takes precedence with 503
    const paused = await writeLimit({ ...env, PAUSE_WRITES: '1' }, 'user_1');
    expect(paused?.status).toBe(503);
    expect(await paused?.json()).toEqual({ code: 'paused' });

    // Write rate limit triggers after quota
    expect(await writeLimit(env, 'user_1')).toBeUndefined();
    expect((await writeLimit(env, 'user_1'))?.status).toBe(429);
    expect(limited(30).headers.get('Retry-After')).toBe('30');
  });
});

describe('worker/playback', () => {
  it('validates method, origin, privacy signals, and writes fixed metric labels only', () => {
    const dataset = createAnalyticsDataset();
    const makeReq = (init?: RequestInit & { url?: string }) =>
      new Request(init?.url ?? 'https://opuslin.uk/api/playback', {
        method: init?.method ?? 'POST',
        headers: {
          Origin: 'https://opuslin.uk',
          'Sec-Fetch-Site': 'same-origin',
          'X-Opuslin-Playback': 'record/fast',
          ...(init?.headers as Record<string, string> | undefined),
        },
        body: init?.body,
      });

    expect(playbackMetric(makeReq({ method: 'GET' }), dataset).status).toBe(405);
    expect(
      playbackMetric(makeReq({ headers: { Origin: 'https://evil.test' } }), dataset).status,
    ).toBe(403);
    expect(
      playbackMetric(makeReq({ headers: { 'Sec-Fetch-Site': 'cross-site' } }), dataset).status,
    ).toBe(403);
    expect(
      playbackMetric(makeReq({ url: 'https://opuslin.uk/api/playback?leak=1' }), dataset).status,
    ).toBe(400);
    expect(playbackMetric(makeReq({ headers: { Cookie: 'session=abc' } }), dataset).status).toBe(
      400,
    );
    expect(
      playbackMetric(makeReq({ headers: { 'X-Opuslin-Playback': 'record/hacked' } }), dataset)
        .status,
    ).toBe(400);

    // DNT / Sec-GPC honor privacy without writing a datapoint
    expect(playbackMetric(makeReq({ headers: { DNT: '1' } }), dataset).status).toBe(204);
    expect(playbackMetric(makeReq({ headers: { 'Sec-GPC': '1' } }), dataset).status).toBe(204);
    expect(dataset.points).toHaveLength(0);

    // Missing dataset binding -> 404
    expect(playbackMetric(makeReq(), undefined).status).toBe(404);

    // Valid telemetry event
    expect(
      playbackMetric(makeReq({ headers: { 'X-Opuslin-Playback': 'score/delayed' } }), dataset)
        .status,
    ).toBe(204);
    expect(dataset.points).toEqual([{ indexes: ['score'], blobs: ['score', 'delayed'] }]);
  });
});

describe('worker/i18n', () => {
  it('returns localized worker messages for every supported locale', () => {
    expect(workerMessage('zh-CN', '请先登录')).toBe('请先登录');
    expect(workerMessage('en', '请先登录')).toBe('Sign in first');
    expect(workerMessage('ja', '请先登录')).toBe('先にログインしてください');
    expect(workerMessage('de', '请先登录')).toBe('Bitte zuerst anmelden');
    expect(workerMessage('fr', '未找到作品')).toBe('Œuvre introuvable');
  });
});
