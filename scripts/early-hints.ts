import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { HtmlTagDescriptor, Plugin, ResolvedConfig } from 'vite';
import { CANONICAL_ORIGIN } from '../src/lib/seoShared';

interface EntryBundleItem {
  type: string;
  isEntry?: boolean;
  fileName: string;
  viteMetadata?: {
    importedCss?: Set<string>;
  };
}

const EARLY_HINT_ROUTES = new Set(['/', '/listen/*']);

export function normalizeDnsPrefetchOrigin(rawOrigin?: string): string | null {
  const trimmed = rawOrigin?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.origin === CANONICAL_ORIGIN) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function extractEarlyHintLinks(
  bundle: Record<string, EntryBundleItem>,
): string[] {
  const cssLinks: string[] = [];
  const jsLinks: string[] = [];
  const seen = new Set<string>();

  const entries = Object.values(bundle)
    .filter((item) => item.type === 'chunk' && item.isEntry)
    .sort((a, b) => a.fileName.localeCompare(b.fileName));

  for (const entry of entries) {
    const cssFiles = [...(entry.viteMetadata?.importedCss ?? [])].sort();
    for (const css of cssFiles) {
      const path = css.startsWith('/') ? css : `/${css}`;
      if (seen.has(path)) continue;
      seen.add(path);
      cssLinks.push(`<${path}>; rel=preload; as=style; crossorigin`);
    }
    const jsPath = entry.fileName.startsWith('/') ? entry.fileName : `/${entry.fileName}`;
    if (!seen.has(jsPath)) {
      seen.add(jsPath);
      jsLinks.push(`<${jsPath}>; rel=preload; as=script; crossorigin`);
    }
  }

  return [...cssLinks, ...jsLinks];
}

export function injectEarlyHintsHeaders(
  headersContent: string,
  links: readonly string[],
  routes: ReadonlySet<string> = EARLY_HINT_ROUTES,
): string {
  if (links.length === 0) return headersContent;
  const eol = headersContent.includes('\r\n') ? '\r\n' : '\n';
  const lines = headersContent.split(eol);
  const out: string[] = [];

  for (const line of lines) {
    out.push(line);
    if (!/^\s/.test(line) && routes.has(line.trim())) {
      for (const link of links) {
        out.push(`  Link: ${link}`);
      }
    }
  }

  return out.join(eol);
}

// Emits Cloudflare 103 Early Hints preload Link headers into dist/_headers for
// entry CSS/JS chunks, and adds a lightweight dns-prefetch hint when large R2
// assets are served from a separate public origin (e.g. https://cdn.opuslin.uk).
export function earlyHints(): Plugin {
  let outDir = '';
  let copyPublicDir = true;
  let links: string[] = [];

  return {
    name: 'opuslin-early-hints',
    apply: 'build',
    configResolved(config: ResolvedConfig) {
      outDir = resolve(config.root, config.build.outDir);
      copyPublicDir = config.build.copyPublicDir !== false;
    },
    transformIndexHtml(): HtmlTagDescriptor[] {
      const origin = normalizeDnsPrefetchOrigin(process.env.VITE_R2_PUBLIC_ORIGIN);
      if (!origin) return [];
      return [
        {
          tag: 'link',
          attrs: { rel: 'dns-prefetch', href: origin },
          injectTo: 'head',
        },
      ];
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        links = extractEarlyHintLinks(bundle as unknown as Record<string, EntryBundleItem>);
      },
    },
    closeBundle() {
      if (!copyPublicDir || !outDir || links.length === 0) return;
      const headersPath = resolve(outDir, '_headers');
      if (!existsSync(headersPath)) return;
      const current = readFileSync(headersPath, 'utf8');
      writeFileSync(headersPath, injectEarlyHintsHeaders(current, links), 'utf8');
    },
  };
}
