import type { Plugin } from 'vite';

export const CANONICAL_ORIGIN: string;
export const HELP_HREFLANG_LINKS: readonly (readonly [lang: string, href: string])[];
export function xmlEscape(value: string): string;
export function buildSitemaps(options: {
  seoIndex: {
    composers: Record<string, unknown>;
    albums: Record<string, [string, string, string, number, number, 1?]>;
    works: Record<string, unknown>;
  };
  playlists: readonly { id: string }[];
  featured?: readonly { score: string }[];
  lastmod?: string;
}): Map<string, string>;
export function seoSitemaps(): Plugin;
