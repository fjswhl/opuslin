export type CatalogScoreExtension = 'ly' | 'xml' | 'mxl' | 'musicxml';
export type CatalogScoreFormat = 'ly' | 'xml';
export type PrecompiledSheetKind = 'wide' | 'compact';
export type PrecompiledArtifactKind = PrecompiledSheetKind | 'playback';
export type PrecompiledArtifactExtension = 'bin' | 'br';

export interface ParsedCatalogFileUrl {
  hash: string;
  ext: CatalogScoreExtension;
  file: string;
  format: CatalogScoreFormat;
}

export interface ParsedPrecompiledArtifactPath {
  version: string;
  hash: string;
  kind: PrecompiledArtifactKind;
  ext: PrecompiledArtifactExtension;
  key: string;
  etag: string;
}

export const PRECOMPILED_SHEET_VERSION: 's1';
export const PRECOMPILED_XML_SHEET_VERSION: 's2';
export const PRECOMPILED_PLAYBACK_VERSION: 'p1';
export const PRECOMPILED_ROUTE_PREFIX: '/api/catalog/precompiled/';
export const PRECOMPILED_OBJECT_PREFIX: 'catalog/precompiled/';

export function parseCatalogFileUrl(
  url: string | null | undefined,
): ParsedCatalogFileUrl | null;

export function parsePrecompiledArtifactPath(
  suffix: string | null | undefined,
): ParsedPrecompiledArtifactPath | null;

export function precompiledSheetKey(
  hash: string,
  kind: PrecompiledSheetKind,
  version?: string,
): string;

export function precompiledXmlSheetKey(
  hash: string,
  kind: PrecompiledSheetKind,
  version?: string,
): string;

export function precompiledPlaybackKey(
  hash: string,
  version?: string,
): string;

export function precompiledSheetUrl(
  hash: string,
  kind: PrecompiledSheetKind,
  version?: string,
): string;

export function precompiledXmlSheetUrl(
  hash: string,
  kind: PrecompiledSheetKind,
  version?: string,
): string;

export function precompiledPlaybackUrl(
  hash: string,
  version?: string,
): string;
