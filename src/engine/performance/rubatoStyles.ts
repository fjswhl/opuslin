import type { MessageKey } from '../../i18n';
import { takeModelNames } from './types';

export interface RubatoStyleProfile {
  readonly id: number;
  readonly key: string;
  readonly featured: boolean;
  readonly group: 'featured' | 'romantic' | 'classical' | 'impressionist';
  readonly labelKey: MessageKey;
  readonly shortKey: MessageKey;
  readonly hintKey: MessageKey;
}

export const OPUSLIN_RUBATO_STYLES = [
  {
    id: 0,
    key: 'balanced',
    featured: true,
    group: 'featured',
    labelKey: '均衡大师（默认）',
    shortKey: '均衡大师',
    hintKey: '全曲目通用，平衡乐句呼吸、声部层次与音乐厅踏板。',
  },
  {
    id: 1,
    key: 'lang_lang',
    featured: true,
    group: 'romantic',
    labelKey: '戏剧浪漫 · 郎朗风',
    shortKey: '郎朗风',
    hintKey: '大起伏强弱对比与热烈弹性速度，适合浪漫派与炫技名曲。',
  },
  {
    id: 2,
    key: 'horowitz',
    featured: false,
    group: 'romantic',
    labelKey: '雷霆炫技 · 霍洛维茨风',
    shortKey: '霍洛维茨风',
    hintKey: '雷霆低音与凌厉高音颗粒感，充满戏剧张力。',
  },
  {
    id: 3,
    key: 'gould',
    featured: true,
    group: 'classical',
    labelKey: '明晰复调 · 古尔德风',
    shortKey: '古尔德风',
    hintKey: '干脆清晰、极少踏板、突出复调线条，巴赫作品绝配。',
  },
  {
    id: 4,
    key: 'argerich',
    featured: false,
    group: 'romantic',
    labelKey: '炽烈奔放 · 阿格里奇风',
    shortKey: '阿格里奇风',
    hintKey: '疾风骤雨般的推进力与饱满激情，适合快板与练习曲。',
  },
  {
    id: 5,
    key: 'richter',
    featured: false,
    group: 'romantic',
    labelKey: '宏大深沉 · 里赫特风',
    shortKey: '里赫特风',
    hintKey: '深沉宏阔的建筑结构感，强弱跨度极具史诗气魄。',
  },
  {
    id: 6,
    key: 'rubinstein',
    featured: true,
    group: 'romantic',
    labelKey: '典雅歌唱 · 鲁宾斯坦风',
    shortKey: '鲁宾斯坦风',
    hintKey: '贵族般的歌唱性旋律与自然呼吸，肖邦夜曲与华尔兹首选。',
  },
  {
    id: 7,
    key: 'pollini',
    featured: false,
    group: 'classical',
    labelKey: '理性精准 · 波利尼风',
    shortKey: '波利尼风',
    hintKey: '冷静精确的节奏控制与晶莹触键，逻辑严密不拖泥带水。',
  },
  {
    id: 8,
    key: 'ashkenazy',
    featured: false,
    group: 'romantic',
    labelKey: '温润叙事 · 阿什肯纳齐风',
    shortKey: '阿什肯纳齐风',
    hintKey: '温暖饱满的中声部线条与流畅叙事，浪漫派抒情佳选。',
  },
  {
    id: 9,
    key: 'arrau',
    featured: false,
    group: 'romantic',
    labelKey: '厚重诗意 · 阿劳风',
    shortKey: '阿劳风',
    hintKey: '沉稳深厚的触键重量与诗意停顿，富有哲思深度。',
  },
  {
    id: 10,
    key: 'barenboim',
    featured: false,
    group: 'classical',
    labelKey: '交响张力 · 巴伦博伊姆风',
    shortKey: '巴伦博伊姆风',
    hintKey: '管弦乐般的厚实音响与饱满张力，适合贝多芬奏鸣曲。',
  },
  {
    id: 11,
    key: 'brendel',
    featured: false,
    group: 'classical',
    labelKey: '知性典雅 · 布伦德尔风',
    shortKey: '布伦德尔风',
    hintKey: '典雅克制的古典比例与细腻句法，莫扎特与舒伯特尤佳。',
  },
  {
    id: 12,
    key: 'schiff',
    featured: false,
    group: 'classical',
    labelKey: '灵动线条 · 席夫风',
    shortKey: '席夫风',
    hintKey: '轻盈灵动的声部对话与透明踏板，凸显古典与巴洛克织体。',
  },
  {
    id: 13,
    key: 'gieseking',
    featured: false,
    group: 'impressionist',
    labelKey: '朦胧光影 · 吉泽金风',
    shortKey: '吉泽金风',
    hintKey: '如雾如画的半踏板音色与细腻触键，德彪西与拉威尔首选。',
  },
  {
    id: 14,
    key: 'uchida',
    featured: false,
    group: 'impressionist',
    labelKey: '清澈细腻 · 内田光子风',
    shortKey: '内田光子风',
    hintKey: '澄澈通透的强弱过渡与精致细节，莫扎特与抒情小品佳选。',
  },
  {
    id: 15,
    key: 'pop_lyrical',
    featured: true,
    group: 'featured',
    labelKey: '流行抒情',
    shortKey: '流行抒情',
    hintKey: '突出主旋律歌唱感与稳定律动，专为流行、影视与动漫曲目调优。',
  },
] as const satisfies readonly RubatoStyleProfile[];

export type RubatoStyleId = (typeof OPUSLIN_RUBATO_STYLES)[number]['id'];

export const DEFAULT_RUBATO_STYLE_ID: RubatoStyleId = 0;
export const DEFAULT_RUBATO_CFG = 1.35;

// Curated 1-click order: Balanced -> Lang Lang -> Rubinstein -> Gould -> Pop Lyrical
const FEATURED_ORDER: readonly RubatoStyleId[] = [0, 1, 6, 3, 15];
export const FEATURED_RUBATO_STYLES = FEATURED_ORDER.map((id) => OPUSLIN_RUBATO_STYLES[id]);
export const MORE_RUBATO_STYLES = OPUSLIN_RUBATO_STYLES.filter((s) => !s.featured);

export function isRubatoStyleId(value: number): value is RubatoStyleId {
  return Number.isInteger(value) && value >= 0 && value < OPUSLIN_RUBATO_STYLES.length;
}

export function getRubatoStyle(id?: number): (typeof OPUSLIN_RUBATO_STYLES)[number] {
  return id !== undefined && isRubatoStyleId(id) ? OPUSLIN_RUBATO_STYLES[id] : OPUSLIN_RUBATO_STYLES[0];
}

export function formatTakeModelLabel(
  model: keyof typeof takeModelNames,
  rubatoStyleId: RubatoStyleId | undefined,
  translate: (key: MessageKey) => string,
): string {
  const base = takeModelNames[model];
  if (model === 'rubato' && rubatoStyleId) {
    return `${base} · ${translate(getRubatoStyle(rubatoStyleId).shortKey)}`;
  }
  return base;
}

const POP_ARTIST_HINTS = [
  '周杰伦', 'jay chou', '林俊杰', 'jj lin', '陈奕迅', '王菲', '邓紫棋', '薛之谦', '毛不易', '李荣浩',
  '久石让', 'hisaishi', '坂本龙一', 'sakamoto', 'yiruma', 'ludovico einaudi', 'einaudi',
  'richard clayderman', 'clayderman', 'bandari', 'radwimps', 'yoasobi', 'kenshi yonezu',
  '米津玄师', 'taylor swift', 'adele', 'coldplay', 'ed sheeran', 'billie eilish', 'hans zimmer',
  '电影', '插曲', '主题曲', '影视', '动漫', 'ost', 'pop', 'ballad', 'anime', 'soundtrack', '红尘客栈',
];

export function suggestPopRubatoStyle(title?: string, composer?: string): boolean {
  const hay = `${title ?? ''} ${composer ?? ''}`.toLowerCase();
  if (!hay.trim()) return false;
  return POP_ARTIST_HINTS.some((kw) => hay.includes(kw));
}
