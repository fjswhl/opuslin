import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  BROWSE_ERA_IDS,
  BROWSE_GENRE_IDS,
  canonicalPathname,
  hasSafeEncodedSegment,
  isAppRoute,
  isSharedStudioRoute,
  legacyHashToUrl,
} from '@/appRoutes';

describe('appRoutes', () => {
  describe('isAppRoute', () => {
    it('accepts all top-level primary routes and dynamic detail routes', () => {
      const validPaths = [
        '/',
        '/index.html',
        '/library',
        '/library/',
        '/picks',
        '/works',
        '/albums',
        '/composers',
        '/playlists',
        '/playlists/classical-essentials',
        '/playlists/midnight-sleep/',
        '/records',
        '/profile',
        '/about',
        '/transcribe',
        '/identify',
        '/editor',
        '/studio',
        '/stand',
        '/listen',
        '/browse',
        '/browse/scores',
        '/browse/all',
        '/browse/sets',
        '/browse/themes',
        '/browse/genres',
        '/browse/periods',
        '/listen/bach_goldberg_aria/v1/',
        '/listen/beethoven_pathetique_1/v1',
        '/works/12345',
        '/albums/chopin-nocturnes_op9',
        '/composers/C.%20P.%20E.%20Bach',
        '/editor/chopin_op9_2',
        '/studio/0123456789abcdef0123456789abcdef',
        '/stand/score/bach_wtc1_prelude1',
        '/stand/track/',
        '/stand/record/clair_de_lune',
        '/key/chopin_op9_2/-3',
        '/key/chopin_op9_2/5/dorian/smart',
        '/key/chopin_op9_2/0/minor/standard',
      ];
      for (const path of validPaths) {
        expect(isAppRoute(path), `expected ${path} to be an app route`).toBe(true);
      }
    });

    it('accepts every configured browse genre and era id', () => {
      for (const genre of BROWSE_GENRE_IDS) {
        expect(isAppRoute(`/browse/genre/${genre}`)).toBe(true);
        expect(isAppRoute(`/browse/genre/${genre}/`)).toBe(true);
      }
      for (const era of BROWSE_ERA_IDS) {
        expect(isAppRoute(`/browse/period/${era}`)).toBe(true);
        expect(isAppRoute(`/browse/period/${era}/`)).toBe(true);
      }
    });

    it('rejects scanner probes, missing assets, unknown genres/eras, and malformed dynamic IDs', () => {
      const invalidPaths = [
        '/.env',
        '/wp-login.php',
        '/assets/index-abc123.js',
        '/api/library',
        '/p/0123456789abcdef0123456789abcdef',
        '/browse/genre/heavy-metal',
        '/browse/period/renaissance',
        '/works/not-a-number',
        '/works/12345678901', // > 10 digits
        '/studio/short-hash',
        '/studio/0123456789ABCDEF0123456789ABCDEF', // uppercase hex disallowed
        '/listen/UPPERCASE/v1/',
        '/key/chopin_op9_2/5/dorian/invalid',
        '/playlists/INVALID_SLUG',
        '/playlists/a/b',
        '/composers/', // empty composer segment
      ];
      for (const path of invalidPaths) {
        expect(isAppRoute(path), `expected ${path} to be rejected`).toBe(false);
      }
    });

    it('blocks encoded path traversal and delimiter smuggling in dynamic segments', () => {
      const unsafePaths = [
        '/composers/..',
        '/composers/.',
        '/composers/%2e%2e',
        '/composers/Bach%2F..%2Fadmin',
        '/composers/Bach%5Csecret',
        '/composers/Bach%3Fquery=1',
        '/composers/Bach%23frag',
        '/composers/%ZZinvalid',
        '/stand/score/%2e%2e',
        '/stand/track/a%2Fb',
      ];
      for (const path of unsafePaths) {
        expect(hasSafeEncodedSegment(path), `expected ${path} segment to be unsafe`).toBe(false);
        expect(isAppRoute(path), `expected ${path} to be rejected`).toBe(false);
      }
    });
  });

  describe('isSharedStudioRoute', () => {
    it('matches only 32-char lowercase hex shared studio links', () => {
      expect(isSharedStudioRoute('/studio/a0b1c2d3e4f5061728394a5b6c7d8e9f')).toBe(true);
      expect(isSharedStudioRoute('/studio/a0b1c2d3e4f5061728394a5b6c7d8e9f/')).toBe(true);
      expect(isSharedStudioRoute('/studio')).toBe(false);
      expect(isSharedStudioRoute('/studio/nothex')).toBe(false);
    });
  });

  describe('canonicalPathname', () => {
    it('normalizes legacy root aliases and trailing slashes while preserving special routes', () => {
      expect(canonicalPathname('')).toBe('/');
      expect(canonicalPathname('/')).toBe('/');
      expect(canonicalPathname('/index.html')).toBe('/');
      expect(canonicalPathname('/library')).toBe('/');
      expect(canonicalPathname('/library/')).toBe('/');
      expect(canonicalPathname('/listen')).toBe('/picks');
      expect(canonicalPathname('/listen/')).toBe('/picks');
      expect(canonicalPathname('/listen/clair_de_lune/v1')).toBe('/listen/clair_de_lune/v1/');
      expect(canonicalPathname('/listen/clair_de_lune/v1/')).toBe('/listen/clair_de_lune/v1/');
      expect(canonicalPathname('/stand/score/')).toBe('/stand/score/');
      expect(canonicalPathname('/browse/scores/')).toBe('/browse/scores');
      expect(canonicalPathname('/works/42/')).toBe('/works/42');
    });

    it('is idempotent across arbitrary valid pathnames', () => {
      const routeArb = fc.oneof(
        fc.constantFrom(
          '/',
          '/index.html',
          '/library',
          '/library/',
          '/listen',
          '/listen/',
          '/picks',
          '/browse/scores/',
        ),
        fc.constantFrom(...BROWSE_GENRE_IDS).map((g) => `/browse/genre/${g}/`),
        fc.constantFrom(...BROWSE_ERA_IDS).map((e) => `/browse/period/${e}/`),
        fc.stringMatching(/^[a-z0-9_]{1,16}$/).map((id) => `/listen/${id}/v1`),
        fc.integer({ min: 1, max: 999999 }).map((n) => `/works/${n}/`),
      );
      fc.assert(
        fc.property(routeArb, (path) => {
          const once = canonicalPathname(path);
          expect(canonicalPathname(once)).toBe(once);
        }),
      );
    });
  });

  describe('legacyHashToUrl', () => {
    it('translates legacy hash routes with query parameters to canonical paths', () => {
      expect(legacyHashToUrl('#editor')).toBe('/editor');
      expect(legacyHashToUrl('#studio')).toBe('/studio');
      expect(legacyHashToUrl('#library')).toBe('/');
      expect(legacyHashToUrl('#listen?t=42')).toBe('/listen?t=42');
      expect(legacyHashToUrl('#listen/clair_de_lune/v1?t=15')).toBe(
        '/listen/clair_de_lune/v1/?t=15',
      );
      expect(legacyHashToUrl('#browse/genre/nocturne?q=chopin')).toBe(
        '/browse/genre/nocturne?q=chopin',
      );
      expect(legacyHashToUrl('#playlists/midnight-sleep')).toBe('/playlists/midnight-sleep');
      expect(legacyHashToUrl('#key/chopin_op9_2/-2/minor/smart?t=8')).toBe(
        '/key/chopin_op9_2/-2/minor/smart?t=8',
      );
    });

    it('ignores Clerk internal #/... hashes, empty hashes, unknown anchors, and invalid subroutes', () => {
      expect(legacyHashToUrl('')).toBeNull();
      expect(legacyHashToUrl('#')).toBeNull();
      expect(legacyHashToUrl('#/sign-in')).toBeNull();
      expect(legacyHashToUrl('#/verify-email-address')).toBeNull();
      expect(legacyHashToUrl('#section-credits')).toBeNull();
      expect(legacyHashToUrl('#works/not-a-number')).toBeNull();
      expect(legacyHashToUrl('#composers/%2e%2e')).toBeNull();
    });
  });
});
