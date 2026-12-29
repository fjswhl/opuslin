export const PRECOMPILED_SHEET_VERSION = 's1';
export const PRECOMPILED_PLAYBACK_VERSION = 'p1';
export const PRECOMPILED_ROUTE_PREFIX = '/api/catalog/precompiled/';
export const PRECOMPILED_OBJECT_PREFIX = 'catalog/precompiled/';

const CATALOG_FILE_URL_PATTERN =
  /^\/api\/catalog\/files\/([a-f0-9]{64})\.(ly|xml|mxl|musicxml)$/;
const PRECOMPILED_ARTIFACT_PATH_PATTERN =
  /^([a-z][a-z0-9]{0,7})\/([a-f0-9]{64})\.(wide|compact|playback)\.bin$/;

export function parseCatalogFileUrl(url) {
  if (typeof url !== 'string') return null;
  const match = CATALOG_FILE_URL_PATTERN.exec(url);
  if (!match) return null;
  const [, hash, ext] = match;
  return {
    hash,
    ext,
    file: `${hash}.${ext}`,
    format: ext === 'ly' ? 'ly' : 'xml',
  };
}

export function parsePrecompiledArtifactPath(suffix) {
  if (typeof suffix !== 'string') return null;
  const match = PRECOMPILED_ARTIFACT_PATH_PATTERN.exec(suffix);
  if (!match) return null;
  const [, version, hash, kind] = match;
  return {
    version,
    hash,
    kind,
    key: `${PRECOMPILED_OBJECT_PREFIX}${version}/${hash}.${kind}.bin`,
    etag: `"${version}-${hash}-${kind}"`,
  };
}

export function precompiledSheetKey(
  hash,
  kind,
  version = PRECOMPILED_SHEET_VERSION,
) {
  return `${PRECOMPILED_OBJECT_PREFIX}${version}/${hash}.${kind}.bin`;
}

export function precompiledPlaybackKey(
  hash,
  version = PRECOMPILED_PLAYBACK_VERSION,
) {
  return `${PRECOMPILED_OBJECT_PREFIX}${version}/${hash}.playback.bin`;
}

export function precompiledSheetUrl(
  hash,
  kind,
  version = PRECOMPILED_SHEET_VERSION,
) {
  return `${PRECOMPILED_ROUTE_PREFIX}${version}/${hash}.${kind}.bin`;
}

export function precompiledPlaybackUrl(
  hash,
  version = PRECOMPILED_PLAYBACK_VERSION,
) {
  return `${PRECOMPILED_ROUTE_PREFIX}${version}/${hash}.playback.bin`;
}
