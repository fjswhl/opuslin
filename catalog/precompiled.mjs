export const PRECOMPILED_SHEET_VERSION = 's1';
export const PRECOMPILED_XML_SHEET_VERSION = 's2';
export const PRECOMPILED_PLAYBACK_VERSION = 'p1';
export const PRECOMPILED_ROUTE_PREFIX = '/api/catalog/precompiled/';
export const PRECOMPILED_OBJECT_PREFIX = 'catalog/precompiled/';

const CATALOG_FILE_URL_PATTERN =
  /^\/api\/catalog\/files\/([a-f0-9]{64})\.(ly|xml|mxl|musicxml)$/;
const PRECOMPILED_ARTIFACT_PATH_PATTERN =
  /^([a-z][a-z0-9]{0,7})\/([a-f0-9]{64})\.(?:(wide|compact|playback)\.(bin)|(wide|compact)\.(br))$/;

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
  const [, version, hash, binKind, binExt, brKind, brExt] = match;
  const kind = binKind || brKind;
  const ext = binExt || brExt;
  return {
    version,
    hash,
    kind,
    ext,
    key: `${PRECOMPILED_OBJECT_PREFIX}${version}/${hash}.${kind}.${ext}`,
    etag: ext === 'br'
      ? `"${version}-${hash}-${kind}-br"`
      : `"${version}-${hash}-${kind}"`,
  };
}

export function precompiledSheetKey(
  hash,
  kind,
  version = PRECOMPILED_SHEET_VERSION,
) {
  return `${PRECOMPILED_OBJECT_PREFIX}${version}/${hash}.${kind}.bin`;
}

export function precompiledXmlSheetKey(
  hash,
  kind,
  version = PRECOMPILED_XML_SHEET_VERSION,
) {
  return `${PRECOMPILED_OBJECT_PREFIX}${version}/${hash}.${kind}.br`;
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

export function precompiledXmlSheetUrl(
  hash,
  kind,
  version = PRECOMPILED_XML_SHEET_VERSION,
) {
  return `${PRECOMPILED_ROUTE_PREFIX}${version}/${hash}.${kind}.br`;
}

export function precompiledPlaybackUrl(
  hash,
  version = PRECOMPILED_PLAYBACK_VERSION,
) {
  return `${PRECOMPILED_ROUTE_PREFIX}${version}/${hash}.playback.bin`;
}
