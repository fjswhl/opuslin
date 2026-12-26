// Lazy-loaded URL manifest for static album lookup shards so the 64-entry
// content-hashed path map stays out of the PWA core install bundle.
const shardUrlModules = import.meta.glob('../../../catalog/works/album-shards/*.json', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const shardUrls = new Map<string, string>();
for (const [path, url] of Object.entries(shardUrlModules)) {
  const name = path.slice(path.lastIndexOf('/') + 1);
  shardUrls.set(name, url);
}

export function getAlbumShardUrl(file: string): string | undefined {
  return shardUrls.get(file);
}
