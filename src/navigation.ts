export const pageTitles = {
  library: '曲谱馆',
  works: '作品目录',
  composers: '作曲家',
  albums: '作品集',
  records: '我的音乐',
  listen: '唱片播放器',
  profile: '个人中心',
  transcribe: '听音扒谱',
  editor: '作品',
  studio: '演奏室',
} as const;
export type Page = keyof typeof pageTitles;
export type ReturnPage = 'records' | 'library' | 'editor' | 'works' | 'albums' | 'composers';

export function composerHref(name: string) {
  return '#composers/' + encodeURIComponent(name);
}

export function composerPageId() {
  if (!location.hash.startsWith('#composers/')) return '';
  try { return decodeURIComponent(location.hash.slice('#composers/'.length)); }
  catch { return ''; }
}

export function albumPageId() {
  return location.hash.startsWith('#albums/') ? location.hash.slice('#albums/'.length) : '';
}

export function workPageId() {
  return Number(/^#works\/(\d{1,10})$/.exec(location.hash)?.[1] ?? 0);
}

export function sharedTake() {
  return /^#studio\/([0-9a-f]{32})$/.exec(location.hash)?.[1] ?? null;
}
export function currentPage(): Page {
  if (sharedTake()) return 'studio';
  if (workPageId()) return 'works';
  if (location.hash.startsWith('#albums/')) return 'albums';
  if (location.hash.startsWith('#composers/')) return 'composers';
  const hash = location.hash.slice(1);
  const loginPage = new URLSearchParams(location.search).get('pianora-login')?.split('/')[0];
  if (Object.hasOwn(pageTitles, hash)) return hash as Page;
  return loginPage && Object.hasOwn(pageTitles, loginPage) ? (loginPage as Page) : 'library';
}
