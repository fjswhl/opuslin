import { useEffect } from 'react';
import { create } from 'zustand';
import { canonicalPathname, type Page } from '../navigation';
import type { Locale } from '../i18n';

export const CANONICAL_ORIGIN = 'https://opuslin.uk';
export const DEFAULT_SOCIAL_IMAGE = `${CANONICAL_ORIGIN}/social/opuslin.jpg`;

export type OgType = 'website' | 'music.song' | 'music.album' | 'music.playlist' | 'profile';

export interface SeoMetaInput {
  locale: Locale;
  title: string;
  description: string;
  canonicalPath: string;
  ogType?: OgType;
  image?: string;
  imageAlt?: string;
  robots?: string;
  ldJson?: Record<string, unknown> | null;
}

export type SeoMetaOverride = Partial<Omit<SeoMetaInput, 'locale'>>;

export interface RouteSeoContext {
  locale: Locale;
  page: Page;
  pathname: string;
  record: number;
  editorTitle: string;
  editorArtist: string;
  selectedPresetId: string | null | undefined;
}

interface SeoOverrideState {
  path: string | null;
  meta: SeoMetaOverride | null;
}

export const useSeoOverride = create<SeoOverrideState>(() => ({
  path: null,
  meta: null,
}));

export function usePageSeo(path: string | null, meta: SeoMetaOverride | null, depsKey: string) {
  useEffect(() => {
    if (!path || !meta) return;
    const normalized = canonicalPathname(path);
    useSeoOverride.setState({ path: normalized, meta });
    return () => {
      const current = useSeoOverride.getState();
      if (current.path === normalized) {
        useSeoOverride.setState({ path: null, meta: null });
      }
    };
  }, [path, depsKey]);
}

export function buildBreadcrumbLd(items: readonly [name: string, path: string][]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name,
      item: CANONICAL_ORIGIN + (path.startsWith('/') ? path : '/' + path),
    })),
  };
}

let syncSeq = 0;

export function syncRouteSeo(ctx: RouteSeoContext, override: SeoOverrideState) {
  const seq = ++syncSeq;
  void import('./seoRuntime')
    .then(({ applyDocumentSeo, buildBaseRouteSeo }) => {
      if (seq !== syncSeq) return;
      const base = buildBaseRouteSeo(ctx);
      const clean = canonicalPathname(ctx.pathname);
      const merged = override.path === clean && override.meta ? { ...base, ...override.meta } : base;
      applyDocumentSeo(merged);
    })
    .catch(() => {
      /* Offline fallback: keep current document head tags. */
    });
}
