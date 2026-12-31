import { describe, expect, it } from 'vitest';
import worker, { buildCanonicalRedirect } from '../../worker/wwwRedirect';

describe('worker/wwwRedirect (www.opuslin.uk canonical redirect)', () => {
  it('redirects GET and HEAD requests to https://opuslin.uk with 301 preserving path and query', () => {
    const getRes = worker.fetch(
      new Request('https://www.opuslin.uk/works/1458?tab=score&lang=zh-CN', { method: 'GET' }),
    );
    expect(getRes.status).toBe(301);
    expect(getRes.headers.get('location')).toBe(
      'https://opuslin.uk/works/1458?tab=score&lang=zh-CN',
    );
    expect(getRes.headers.get('strict-transport-security')).toBe(
      'max-age=31536000; includeSubDomains',
    );
    expect(getRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(getRes.headers.get('cache-control')).toBe('public, max-age=3600');

    const headRes = worker.fetch(
      new Request('https://www.opuslin.uk/help/en/', { method: 'HEAD' }),
    );
    expect(headRes.status).toBe(301);
    expect(headRes.headers.get('location')).toBe('https://opuslin.uk/help/en/');
  });

  it('upgrades plain HTTP without sending HSTS', () => {
    const res = buildCanonicalRedirect(new Request('http://www.opuslin.uk/', { method: 'GET' }));
    expect(res.status).toBe(301);
    expect(res.headers.get('location')).toBe('https://opuslin.uk/');
    expect(res.headers.get('strict-transport-security')).toBeNull();
  });

  it('uses 308 Permanent Redirect for non-GET/HEAD requests', () => {
    const res = worker.fetch(new Request('https://www.opuslin.uk/api/library', { method: 'POST' }));
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe('https://opuslin.uk/api/library');
  });

  it('cannot open-redirect protocol-relative paths to third-party hosts', () => {
    const res = worker.fetch(
      new Request('https://www.opuslin.uk//evil.example/path', { method: 'GET' }),
    );
    expect(res.status).toBe(301);
    const target = new URL(res.headers.get('location') ?? '');
    expect(target.origin).toBe('https://opuslin.uk');
    expect(target.pathname).toBe('//evil.example/path');
  });
});
