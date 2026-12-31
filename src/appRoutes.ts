// Shared URL route table used by the browser router, Cloudflare Worker,
// Vite dev/preview server, and PWA service worker. Keep pure ES2022 (no DOM).

export const BROWSE_GENRE_IDS = [
  'nocturne',
  'sonata',
  'study',
  'prelude',
  'waltz',
  'variation',
  'suite',
  'impromptu',
  'mazurka',
  'polonaise',
  'ballade',
  'fugue',
  'fantasy',
  'dance',
  'song',
  'other',
] as const;

export const BROWSE_ERA_IDS = ['baroque', 'classical', 'romantic', 'modern', 'unknown'] as const;

const GENRE_GROUP = BROWSE_GENRE_IDS.join('|');
const ERA_GROUP = BROWSE_ERA_IDS.join('|');

export const APP_ROUTE_PATTERNS: readonly RegExp[] = [
  /^\/(?:index\.html|library\/?)?$/,
  /^\/(?:picks|works|albums|composers|playlists|records|profile|about|transcribe|identify|editor|studio|stand|listen)\/?$/,
  new RegExp(
    `^\\/browse(?:\\/(?:scores|all|sets|themes|genres|periods|genre\\/(?:${GENRE_GROUP})|period\\/(?:${ERA_GROUP})))?\\/?$`,
  ),
  /^\/listen\/[a-z0-9_]{1,64}\/v1\/?$/,
  /^\/works\/\d{1,10}\/?$/,
  /^\/albums\/[A-Za-z0-9_-]{1,128}\/?$/,
  /^\/playlists\/[a-z0-9-]{1,64}\/?$/,
  /^\/composers\/[^/]+$/,
  /^\/editor\/[A-Za-z0-9_-]{1,128}\/?$/,
  /^\/studio\/[0-9a-f]{32}\/?$/,
  /^\/stand\/(?:score|track|record)\/[^/]*$/,
  /^\/key\/[A-Za-z0-9_-]{1,128}\/-?\d{1,2}(?:\/[a-zA-Z]{1,32}\/(?:smart|standard))?\/?$/,
];

const SAFE_SEGMENT_ROUTES = /^\/(?:composers|stand\/(?:score|track|record))\/([^/]*)$/;

export function hasSafeEncodedSegment(pathname: string): boolean {
  const match = SAFE_SEGMENT_ROUTES.exec(pathname);
  if (!match) return true;
  if (pathname.startsWith('/composers/') && !match[1]) return false;
  try {
    const decoded = decodeURIComponent(match[1]);
    return decoded !== '.' && decoded !== '..' && !/[/?#\\]/.test(decoded);
  } catch {
    return false;
  }
}

export function isAppRoute(pathname: string): boolean {
  return (
    APP_ROUTE_PATTERNS.some((pattern) => pattern.test(pathname)) && hasSafeEncodedSegment(pathname)
  );
}

export function isSharedStudioRoute(pathname: string): boolean {
  return /^\/studio\/[0-9a-f]{32}\/?$/.test(pathname);
}

// Convert canonical pathnames (removing redundant trailing slashes while keeping
// `/`, `/listen/<score>/v1/`, and empty-id `/stand/<mode>/` intact).
export function canonicalPathname(pathname: string): string {
  if (
    !pathname ||
    pathname === '/' ||
    pathname === '/index.html' ||
    pathname === '/library' ||
    pathname === '/library/'
  ) {
    return '/';
  }
  if (pathname === '/listen' || pathname === '/listen/') {
    return '/picks';
  }
  const listenMatch = /^(\/listen\/[a-z0-9_]{1,64}\/v1)\/?$/.exec(pathname);
  if (listenMatch) return listenMatch[1] + '/';
  if (/^\/stand\/(?:score|track|record)\/$/.test(pathname)) return pathname;
  return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

const LEGACY_HASH_ROOTS = new Set([
  'library',
  'browse',
  'picks',
  'works',
  'composers',
  'albums',
  'playlists',
  'records',
  'listen',
  'profile',
  'about',
  'transcribe',
  'identify',
  'editor',
  'studio',
  'stand',
  'key',
]);

// Translate legacy `/#route` fragments into clean path + search URLs.
// Ignores Clerk internal `#/...` hashes and normal in-page `#anchor` fragments.
export function legacyHashToUrl(hash: string): string | null {
  if (!hash || hash === '#' || hash.startsWith('#/')) return null;
  const raw = hash.slice(1);
  const qIndex = raw.indexOf('?');
  const pathPart = qIndex >= 0 ? raw.slice(0, qIndex) : raw;
  const searchPart = qIndex >= 0 ? raw.slice(qIndex) : '';
  const root = pathPart.split('/')[0];
  if (!LEGACY_HASH_ROOTS.has(root)) return null;
  if (pathPart === 'listen') return '/listen' + searchPart;
  const candidate = '/' + pathPart;
  if (!isAppRoute(candidate)) return null;
  return canonicalPathname(candidate) + searchPart;
}
