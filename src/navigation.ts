import { catalogComposer, publicComposer } from '../catalog/composers';
import { isPlayer } from './store/listeningHistory';
import type { Locale } from './i18n';

export const helpPath = (language: Locale) => language === 'en' ? '/help/en/' : '/help/';

export const pageTitles = {
  library: '发现',
  browse: '曲库',
  picks: '精选演奏',
  works: '作品目录',
  composers: '作曲家',
  albums: '作品集',
  records: '我的音乐',
  listen: '唱片播放器',
  profile: '个人中心',
  about: '关于谱林',
  transcribe: '听音扒谱',
  identify: '听音识曲',
  editor: '作品',
  studio: '演奏室',
  stand: '谱架',
} as const;
export type Page = keyof typeof pageTitles;
export type ReturnPage = 'browse' | 'picks' | 'records' | 'library' | 'editor' | 'works' | 'albums' | 'composers' | 'about';

export function composerHref(name: string) {
  return '#composers/' + encodeURIComponent(publicComposer(name));
}

export function composerPageId() {
  if (!location.hash.startsWith('#composers/')) return '';
  try {
    return catalogComposer(decodeURIComponent(location.hash.slice('#composers/'.length)));
  } catch { return ''; }
}

export function albumPageId() {
  return location.hash.startsWith('#albums/') ? location.hash.slice('#albums/'.length).split('?')[0] : '';
}

const workRoute = /^#works\/(\d{1,10})(?:\?part=([1-9]\d{0,3}))?$/;

export function workPageId() {
  return Number(workRoute.exec(location.hash)?.[1] ?? 0);
}

export function workPart() {
  return Number(workRoute.exec(location.hash)?.[2] ?? 0);
}

export function sharedTake() {
  return /^#studio\/([0-9a-f]{32})$/.exec(location.hash)?.[1] ?? null;
}
export type StandMode = 'score' | 'track' | 'record';

export function standHref(id: string, mode: StandMode = 'score') {
  return '#stand/' + mode + '/' + encodeURIComponent(id);
}

export function standRoute() {
  if (location.hash === '#stand') return { mode: 'score' as const, id: '' };
  const match = /^#stand\/(score|track|record)\/([^/]*)$/.exec(location.hash);
  if (!match) return null;
  try {
    const id = decodeURIComponent(match[2]);
    if (id === '.' || id === '..' || /[/?#]/.test(id)) return null;
    return { mode: match[1] as StandMode, id };
  } catch { return null; }
}

export function currentPage(): Page {
  if (isPlayer(location.hash)) return 'listen';
  if (standRoute()) return 'stand';
  if (sharedTake()) return 'studio';
  if (location.hash.startsWith('#browse/')) return 'browse';
  if (workPageId()) return 'works';
  if (location.hash.startsWith('#albums/')) return 'albums';
  if (location.hash.startsWith('#composers/')) return 'composers';
  const hash = location.hash.slice(1);
  const params = new URLSearchParams(location.search);
  const loginPage = (params.get('opuslin-login') ?? params.get('pianora-login'))?.split('/')[0];
  if (Object.hasOwn(pageTitles, hash)) return hash as Page;
  return loginPage && Object.hasOwn(pageTitles, loginPage) ? (loginPage as Page) : 'library';
}
