export interface ReleasedAsset {
  key: string;
  path: string;
  revision: string;
  release: string;
}

export interface ProbeResult {
  fresh: boolean;
  status?: number;
  etag?: string | null;
  reason: string;
}

export interface SyncSummary {
  checked: number;
  skipped: number;
  downloaded: string[];
  uploaded: string[];
}

export interface SyncOptions {
  assets?: ReleasedAsset[];
  manifestPath?: string | URL;
  origin?: string;
  publish?: boolean;
  publicDir?: string;
  fetchImpl?: typeof fetch;
  runCmd?: (command: string, args: string[]) => Promise<void>;
  verifyMd5?: (filePath: string) => Promise<string>;
  logger?: Pick<Console, 'log' | 'warn' | 'error'>;
}

export const DEFAULT_MANIFEST_URL: URL;
export const R2_BUCKET: string;
export const R2_CONTENT_TYPE: string;

export function extractReleasedAssets(manifest: Record<string, unknown>): ReleasedAsset[];
export function loadReleasedAssets(manifestPath?: string | URL): Promise<ReleasedAsset[]>;
export function normalizeEtag(etag: string | null | undefined): string | null;
export function isMatchingEtag(
  etag: string | null | undefined,
  expectedRevision: string | null | undefined,
): boolean;
export function probeRemoteAsset(
  asset: Pick<ReleasedAsset, 'path' | 'revision'>,
  origin: string,
  fetchImpl?: typeof fetch,
): Promise<ProbeResult>;
export function computeFileMd5(filePath: string): Promise<string>;
export function runCommand(command: string, args: string[]): Promise<void>;
export function buildGhDownloadArgs(
  asset: Pick<ReleasedAsset, 'path' | 'release'>,
  dir: string,
): string[];
export function buildWranglerPutArgs(
  asset: Pick<ReleasedAsset, 'path'>,
  localPath: string,
): string[];
export function syncReleasedAssets(options?: SyncOptions): Promise<SyncSummary>;
export function parseCliArgs(argv: string[]): { publish: boolean };
