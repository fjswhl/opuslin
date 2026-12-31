import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkSite, checkWwwRedirect } from '../../scripts/production-check.mjs';

function mockLiveFetch(overrides: Record<string, Response> = {}) {
  return vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (url in overrides) return overrides[url];
    switch (url) {
      case 'https://opuslin.uk/':
        expect(init?.redirect).toBe('error');
        return new Response('<html><title>Opuslin</title></html>', { status: 200 });
      case 'https://opuslin.uk/help/en/':
        expect(init?.redirect).toBe('error');
        return new Response('<html>Privacy policy</html>', { status: 200 });
      case 'https://opuslin.uk/licenses/':
        expect(init?.redirect).toBe('error');
        return new Response('<html>Download source</html>', { status: 200 });
      case 'https://opuslin.uk/api/account/options':
        expect(init?.redirect).toBe('error');
        return new Response(JSON.stringify({ publishableKey: 'pk_live_test' }), { status: 200 });
      case 'https://opuslin.uk/api/catalog/scores?limit=1':
        expect(init?.redirect).toBe('error');
        return new Response(JSON.stringify({ items: [{ id: '1' }] }), { status: 200 });
      case 'https://www.opuslin.uk/':
        expect(init?.redirect).toBe('manual');
        return new Response(null, {
          status: 301,
          headers: { Location: 'https://opuslin.uk/' },
        });
      default:
        throw new Error(`Unexpected fetch URL: ${url}`);
    }
  });
}

describe('scripts/production-check.mjs', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('checkSite probes all five apex endpoints and the www.opuslin.uk 301 redirect', async () => {
    const fetchMock = mockLiveFetch();
    vi.stubGlobal('fetch', fetchMock);
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    await checkSite();

    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      'https://opuslin.uk/',
      'https://opuslin.uk/help/en/',
      'https://opuslin.uk/licenses/',
      'https://opuslin.uk/api/account/options',
      'https://opuslin.uk/api/catalog/scores?limit=1',
      'https://www.opuslin.uk/',
    ]);
    expect(logSpy).toHaveBeenCalledTimes(1);
  });

  it('checkWwwRedirect rejects non-301 responses', async () => {
    vi.stubGlobal(
      'fetch',
      mockLiveFetch({
        'https://www.opuslin.uk/': new Response(null, {
          status: 302,
          headers: { Location: 'https://opuslin.uk/' },
        }),
      }),
    );

    await expect(checkWwwRedirect()).rejects.toThrow(
      'Unexpected HTTP 302 for https://www.opuslin.uk/',
    );
  });

  it('checkWwwRedirect rejects wrong Location targets without logging header values', async () => {
    vi.stubGlobal(
      'fetch',
      mockLiveFetch({
        'https://www.opuslin.uk/': new Response(null, {
          status: 301,
          headers: { Location: 'https://evil.example/secret-token' },
        }),
      }),
    );

    try {
      await checkWwwRedirect();
      expect.unreachable('Expected checkWwwRedirect to throw');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      expect(message).toContain('Unexpected canonical redirect target for https://www.opuslin.uk/');
      expect(message).not.toContain('evil.example');
      expect(message).not.toContain('secret-token');
    }
  });

  it('deploy.yml runs read-only post-deploy smoke checks with bounded retries and no Cloudflare secrets', () => {
    const workflow = readFileSync(resolve('.github/workflows/deploy.yml'), 'utf8');
    expect(workflow).toContain('permissions:\n  contents: read');

    const deployStepIdx = workflow.indexOf('- name: Deploy Worker + static assets');
    const verifyStepIdx = workflow.indexOf('- name: Verify live site and www redirect');
    expect(deployStepIdx).toBeGreaterThan(-1);
    expect(verifyStepIdx).toBeGreaterThan(deployStepIdx);

    const verifyStep = workflow.slice(verifyStepIdx);
    expect(verifyStep).toContain('node scripts/production-check.mjs --site-only');
    expect(verifyStep).toContain('max_attempts=');
    expect(verifyStep).toContain('sleep');
    expect(verifyStep).not.toContain('CLOUDFLARE_API_TOKEN');
    expect(verifyStep).not.toContain('CLOUDFLARE_ACCOUNT_ID');
    expect(verifyStep).not.toContain('continue-on-error');
  });
});
