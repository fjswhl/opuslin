export const pageTitles = {
  library: '曲谱馆',
  records: '我的音乐',
  listen: '唱片试听',
  profile: '个人中心',
  transcribe: '听音扒谱',
  editor: '作品',
  studio: '演奏室',
} as const;
export type Page = keyof typeof pageTitles;
export type ReturnPage = 'records' | 'library' | 'editor';

export function sharedTake() {
  return /^#studio\/([0-9a-f]{32})$/.exec(location.hash)?.[1] ?? null;
}
export function currentPage(): Page {
  if (sharedTake()) return 'studio';
  const hash = location.hash.slice(1);
  const loginPage = new URLSearchParams(location.search).get('pianora-login')?.split('/')[0];
  if (Object.hasOwn(pageTitles, hash)) return hash as Page;
  return loginPage && Object.hasOwn(pageTitles, loginPage) ? (loginPage as Page) : 'library';
}
