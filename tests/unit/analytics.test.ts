import { describe, expect, it } from 'vitest';
import type { CaptureResult } from 'posthog-js';
import {
  durationBucket,
  hashUserId,
  resultCountBucket,
  routeGroupFromPath,
  sanitizeEvent,
  sanitizePathname,
  sanitizeSearchQuery,
  sanitizeTextForException,
  sanitizeUrl,
  shouldEnableAnalytics,
  sizeBucket,
} from '@/lib/analyticsRuntime';

describe('analytics privacy sanitization and guards', () => {
  it('scrubs private share tokens from paths and URLs while preserving safe query params', () => {
    const token = '0123456789abcdef0123456789abcdef';
    expect(sanitizePathname(`/studio/${token}`)).toBe('/studio/:share');
    expect(sanitizePathname(`/p/${token}/audio`)).toBe('/p/:share/audio');
    expect(sanitizeUrl(`https://opuslin.uk/studio/${token}?secret=abc&t=46`)).toBe(
      'https://opuslin.uk/studio/:share?t=46',
    );
    expect(sanitizeUrl(`https://opuslin.uk/listen/chopin_op9_2/v1/?t=46&email=a@b.com`)).toBe(
      'https://opuslin.uk/listen/chopin_op9_2/v1/?t=46',
    );
  });

  it('redacts local paths, emails, bearer tokens and share IDs from exception messages and events', () => {
    const raw =
      'Failed loading C:\\Users\\alice\\secret.mxl at /studio/0123456789abcdef0123456789abcdef for alice@example.com Bearer abc.def.ghi';
    const scrubbed = sanitizeTextForException(raw);
    expect(scrubbed).not.toContain('alice');
    expect(scrubbed).not.toContain('secret.mxl');
    expect(scrubbed).not.toContain('0123456789abcdef0123456789abcdef');
    expect(scrubbed).not.toContain('abc.def.ghi');
    expect(scrubbed).toContain('/studio/:share');
    expect(scrubbed).toContain('[email]');
    expect(scrubbed).toContain('Bearer [token]');

    const ev = {
      event: '$exception',
      properties: {
        $current_url: 'https://opuslin.uk/studio/0123456789abcdef0123456789abcdef?token=1',
        $pathname: '/studio/0123456789abcdef0123456789abcdef',
        $exception_list: [
          {
            value: 'Error in /Users/bob/private.ly',
            stacktrace: { frames: [{ filename: 'file:///Users/bob/private.ly' }] },
          },
        ],
      },
    } as unknown as CaptureResult;

    const clean = sanitizeEvent(ev);
    expect(clean?.properties?.$current_url).toBe('https://opuslin.uk/studio/:share');
    expect(clean?.properties?.$pathname).toBe('/studio/:share');
    const list = clean?.properties?.$exception_list as Array<{
      value: string;
      stacktrace: { frames: Array<{ filename: string }> };
    }>;
    expect(list[0].value).toBe('Error in [path]');
    expect(list[0].stacktrace.frames[0].filename).toBe('[path]');
  });

  it('sanitizes search queries and maps route groups and buckets', () => {
    expect(sanitizeSearchQuery('  Chopin   Op.9/2  ')).toBe('Chopin Op.9/2');
    expect(sanitizeSearchQuery('user@example.com')).toBeUndefined();
    expect(sanitizeSearchQuery('https://example.com')).toBeUndefined();
    expect(sanitizeSearchQuery('a'.repeat(60))).toHaveLength(40);

    expect(routeGroupFromPath('/')).toBe('discover');
    expect(routeGroupFromPath('/browse/genre/nocturne')).toBe('browse');
    expect(routeGroupFromPath('/studio/0123456789abcdef0123456789abcdef')).toBe('studio');
    expect(routeGroupFromPath('/stand/score/bach_wtc1_prelude1')).toBe('stand');

    expect(sizeBucket(50 * 1024)).toBe('<100KB');
    expect(sizeBucket(500 * 1024)).toBe('100KB-1MB');
    expect(sizeBucket(2 * 1024 * 1024)).toBe('>1MB');
    expect(durationBucket(400)).toBe('<1s');
    expect(durationBucket(2500)).toBe('1-3s');
    expect(durationBucket(12000)).toBe('10-30s');
    expect(resultCountBucket(0)).toBe('0');
    expect(resultCountBucket(3)).toBe('1-5');
    expect(resultCountBucket(25)).toBe('20+');
  });

  it('enforces key format, production host, DNT, GPC and webdriver opt-out guards', () => {
    const cleanNav = {
      doNotTrack: null,
      globalPrivacyControl: false,
      webdriver: false,
    } as unknown as Navigator;
    expect(shouldEnableAnalytics('phc_test123', 'opuslin.uk', false, cleanNav)).toBe(true);
    expect(shouldEnableAnalytics('', 'opuslin.uk', false, cleanNav)).toBe(false);
    expect(shouldEnableAnalytics('invalid_key', 'opuslin.uk', false, cleanNav)).toBe(false);
    expect(shouldEnableAnalytics('phc_test123', '127.0.0.1', false, cleanNav)).toBe(false);
    expect(shouldEnableAnalytics('phc_test123', '127.0.0.1', true, cleanNav)).toBe(true);
    expect(
      shouldEnableAnalytics('phc_test123', 'opuslin.uk', false, {
        ...cleanNav,
        doNotTrack: '1',
      } as Navigator),
    ).toBe(false);
    expect(
      shouldEnableAnalytics('phc_test123', 'opuslin.uk', false, {
        ...cleanNav,
        globalPrivacyControl: true,
      } as unknown as Navigator),
    ).toBe(false);
    expect(
      shouldEnableAnalytics('phc_test123', 'opuslin.uk', false, {
        ...cleanNav,
        webdriver: true,
      } as Navigator),
    ).toBe(false);
  });

  it('hashes Clerk user IDs irreversibly into stable pseudonyms', async () => {
    const h1 = await hashUserId('user_2abcXYZ123');
    const h2 = await hashUserId('user_2abcXYZ123');
    const h3 = await hashUserId('user_different');
    expect(h1).toMatch(/^u_[a-f0-9]{32}$/);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).not.toContain('2abcXYZ123');
  });
});
