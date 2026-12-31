import { describe, expect, it } from 'vitest';
import {
  extractEarlyHintLinks,
  injectEarlyHintsHeaders,
  normalizeDnsPrefetchOrigin,
} from '../../scripts/early-hints';

describe('scripts/early-hints (Cloudflare 103 Early Hints & CDN dns-prefetch)', () => {
  it('normalizes external HTTPS R2 origins and skips empty, non-HTTPS, or same-origin values', () => {
    expect(normalizeDnsPrefetchOrigin('https://cdn.opuslin.uk')).toBe('https://cdn.opuslin.uk');
    expect(normalizeDnsPrefetchOrigin('  https://cdn.opuslin.uk/assets/  ')).toBe(
      'https://cdn.opuslin.uk',
    );
    expect(normalizeDnsPrefetchOrigin('https://opuslin.uk')).toBeNull();
    expect(normalizeDnsPrefetchOrigin('http://cdn.opuslin.uk')).toBeNull();
    expect(normalizeDnsPrefetchOrigin('')).toBeNull();
    expect(normalizeDnsPrefetchOrigin(undefined)).toBeNull();
    expect(normalizeDnsPrefetchOrigin('not-a-url')).toBeNull();
  });

  it('extracts crossorigin preload Link headers for entry CSS and JS only', () => {
    const links = extractEarlyHintLinks({
      'assets/index-abc123456789.js': {
        type: 'chunk',
        isEntry: true,
        fileName: 'assets/index-abc123456789.js',
        viteMetadata: { importedCss: new Set(['assets/index-def456.css']) },
      },
      'assets/Workspace-999999999999.js': {
        type: 'chunk',
        isEntry: false,
        fileName: 'assets/Workspace-999999999999.js',
        viteMetadata: { importedCss: new Set(['assets/lazy.css']) },
      },
      'assets/logo.svg': {
        type: 'asset',
        fileName: 'assets/logo.svg',
      },
    });

    expect(links).toEqual([
      '</assets/index-def456.css>; rel=preload; as=style; crossorigin',
      '</assets/index-abc123456789.js>; rel=preload; as=script; crossorigin',
    ]);
  });

  it('injects Link headers under / and /listen/* without modifying other header blocks', () => {
    const input = [
      '/',
      '  X-Frame-Options: SAMEORIGIN',
      '/listen/*',
      '  X-Frame-Options: SAMEORIGIN',
      '/help/*',
      '  X-Frame-Options: DENY',
      '/assets/*',
      '  Cache-Control: public, max-age=31536000, immutable',
    ].join('\n');

    const links = [
      '</assets/index-111.css>; rel=preload; as=style; crossorigin',
      '</assets/index-222.js>; rel=preload; as=script; crossorigin',
    ];

    const result = injectEarlyHintsHeaders(input, links);
    expect(result).toBe(
      [
        '/',
        '  Link: </assets/index-111.css>; rel=preload; as=style; crossorigin',
        '  Link: </assets/index-222.js>; rel=preload; as=script; crossorigin',
        '  X-Frame-Options: SAMEORIGIN',
        '/listen/*',
        '  Link: </assets/index-111.css>; rel=preload; as=style; crossorigin',
        '  Link: </assets/index-222.js>; rel=preload; as=script; crossorigin',
        '  X-Frame-Options: SAMEORIGIN',
        '/help/*',
        '  X-Frame-Options: DENY',
        '/assets/*',
        '  Cache-Control: public, max-age=31536000, immutable',
      ].join('\n'),
    );
  });
});
