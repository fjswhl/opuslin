export interface PackAssetEntry {
  key?: string;
  path: string;
  revision?: string;
  release?: string;
}

export const RUNTIME_WASM_PATH: string;
export function buildPackAssets(manifest: Record<string, unknown>): PackAssetEntry[];
export function prepareAssetPacks(): Promise<void>;
