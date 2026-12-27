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
    labelKey: '均衡音乐厅',
    shortKey: '均衡音乐厅',
    hintKey: '全曲目通用，平衡乐句呼吸、声部层次与音乐厅踏板。',
  },
  {
    id: 1,
    key: 'dramatic_romantic',
    featured: true,
    group: 'romantic',
    labelKey: '戏剧浪漫',
    shortKey: '戏剧浪漫',
    hintKey: '大起伏强弱对比与热烈弹性速度，适合浪漫派与炫技名曲。',
  },
  {
    id: 2,
    key: 'thunderous_virtuoso',
    featured: false,
    group: 'romantic',
    labelKey: '雷霆炫技',
    shortKey: '雷霆炫技',
    hintKey: '雷霆低音与凌厉高音颗粒感，充满戏剧张力。',
  },
  {
    id: 3,
    key: 'crisp_polyphonic',
    featured: true,
    group: 'classical',
    labelKey: '明晰复调',
    shortKey: '明晰复调',
    hintKey: '干脆清晰、极少踏板、突出复调线条，巴赫作品绝配。',
  },
  {
    id: 4,
    key: 'fiery_passionate',
    featured: false,
    group: 'romantic',
    labelKey: '炽烈奔放',
    shortKey: '炽烈奔放',
    hintKey: '疾风骤雨般的推进力与饱满激情，适合快板与练习曲。',
  },
  {
    id: 5,
    key: 'monumental_epic',
    featured: false,
    group: 'romantic',
    labelKey: '宏大史诗',
    shortKey: '宏大史诗',
    hintKey: '深沉宏阔的建筑结构感，强弱跨度极具史诗气魄。',
  },
  {
    id: 6,
    key: 'lyrical_singing',
    featured: true,
    group: 'romantic',
    labelKey: '典雅歌唱',
    shortKey: '典雅歌唱',
    hintKey: '贵族般的歌唱性旋律与自然呼吸，肖邦夜曲与华尔兹首选。',
  },
  {
    id: 7,
    key: 'architectural_precision',
    featured: false,
    group: 'classical',
    labelKey: '理性精准',
    shortKey: '理性精准',
    hintKey: '冷静精确的节奏控制与晶莹触键，逻辑严密不拖泥带水。',
  },
  {
    id: 8,
    key: 'warm_narrative',
    featured: false,
    group: 'romantic',
    labelKey: '温润叙事',
    shortKey: '温润叙事',
    hintKey: '温暖饱满的中声部线条与流畅叙事，浪漫派抒情佳选。',
  },
  {
    id: 9,
    key: 'rich_poetic',
    featured: false,
    group: 'romantic',
    labelKey: '厚重诗意',
    shortKey: '厚重诗意',
    hintKey: '沉稳深厚的触键重量与诗意停顿，富有哲思深度。',
  },
  {
    id: 10,
    key: 'symphonic_tension',
    featured: false,
    group: 'classical',
    labelKey: '交响张力',
    shortKey: '交响张力',
    hintKey: '管弦乐般的厚实音响与饱满张力，适合贝多芬奏鸣曲。',
  },
  {
    id: 11,
    key: 'classical_poise',
    featured: false,
    group: 'classical',
    labelKey: '知性古典',
    shortKey: '知性古典',
    hintKey: '典雅克制的古典比例与细腻句法，莫扎特与舒伯特尤佳。',
  },
  {
    id: 12,
    key: 'agile_contrapuntal',
    featured: false,
    group: 'classical',
    labelKey: '灵动线条',
    shortKey: '灵动线条',
    hintKey: '轻盈灵动的声部对话与透明踏板，凸显古典与巴洛克织体。',
  },
  {
    id: 13,
    key: 'impressionist_mist',
    featured: false,
    group: 'impressionist',
    labelKey: '印象光影',
    shortKey: '印象光影',
    hintKey: '如雾如画的半踏板音色与细腻触键，德彪西与拉威尔首选。',
  },
  {
    id: 14,
    key: 'luminous_delicate',
    featured: false,
    group: 'impressionist',
    labelKey: '澄澈细腻',
    shortKey: '澄澈细腻',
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

// Curated 1-click order: Balanced -> Dramatic Romantic -> Lyrical Singing -> Crisp Polyphonic -> Pop Lyrical
const FEATURED_ORDER: readonly RubatoStyleId[] = [0, 1, 6, 3, 15];
export const FEATURED_RUBATO_STYLES = FEATURED_ORDER.map((id) => OPUSLIN_RUBATO_STYLES[id]);
export const MORE_RUBATO_STYLES = OPUSLIN_RUBATO_STYLES.filter((s) => !s.featured);

export function isRubatoStyleId(value: number): value is RubatoStyleId {
  return Number.isInteger(value) && value >= 0 && value < OPUSLIN_RUBATO_STYLES.length;
}

export function getRubatoStyle(id?: number): (typeof OPUSLIN_RUBATO_STYLES)[number] {
  return id !== undefined && isRubatoStyleId(id)
    ? OPUSLIN_RUBATO_STYLES[id]
    : OPUSLIN_RUBATO_STYLES[0];
}

export function formatTakeModelLabel(
  model: keyof typeof takeModelNames,
  rubatoStyleId: RubatoStyleId | undefined,
  translate: (key: MessageKey) => string,
): string {
  const base = model in takeModelNames ? takeModelNames[model] : takeModelNames.rubato;
  if (model === 'rubato' && rubatoStyleId) {
    return `${base} · ${translate(getRubatoStyle(rubatoStyleId).shortKey)}`;
  }
  return base;
}

const POP_ARTIST_HINTS = [
  '周杰伦',
  'jay chou',
  '林俊杰',
  'jj lin',
  '陈奕迅',
  '王菲',
  '邓紫棋',
  '薛之谦',
  '毛不易',
  '李荣浩',
  '久石让',
  'hisaishi',
  '坂本龙一',
  'sakamoto',
  'yiruma',
  'ludovico einaudi',
  'einaudi',
  'richard clayderman',
  'clayderman',
  'bandari',
  'radwimps',
  'yoasobi',
  'kenshi yonezu',
  '米津玄师',
  'taylor swift',
  'adele',
  'coldplay',
  'ed sheeran',
  'billie eilish',
  'hans zimmer',
  '电影',
  '插曲',
  '主题曲',
  '影视',
  '动漫',
  'ost',
  'pop',
  'ballad',
  'anime',
  'soundtrack',
  '红尘客栈',
];

export function suggestPopRubatoStyle(title?: string, composer?: string): boolean {
  const hay = `${title ?? ''} ${composer ?? ''}`.toLowerCase();
  if (!hay.trim()) return false;
  return POP_ARTIST_HINTS.some((kw) => hay.includes(kw));
}
