import { interval, type Interval } from '../../engine/keyInterval';
import type { Transposition } from '../../engine/transpose';
import { targetInterval, type Arrangement, type Mode } from '../../engine/modes';
import { getLocale, t, type Locale } from '../../i18n';

const GERMAN_MAJOR_TONIC: Record<string, string> = {
  C: 'C',
  'C#': 'Cis',
  Db: 'Des',
  D: 'D',
  'D#': 'Dis',
  Eb: 'Es',
  E: 'E',
  Fb: 'Fes',
  'E#': 'Eis',
  F: 'F',
  'F#': 'Fis',
  Gb: 'Ges',
  G: 'G',
  'G#': 'Gis',
  Ab: 'As',
  A: 'A',
  'A#': 'Ais',
  Bb: 'B',
  B: 'H',
  Cb: 'Ces',
  'B#': 'His',
};

const FRENCH_TONIC: Record<string, string> = {
  C: 'Do',
  'C#': 'Do♯',
  Db: 'Ré♭',
  D: 'Ré',
  'D#': 'Ré♯',
  Eb: 'Mi♭',
  E: 'Mi',
  Fb: 'Fa♭',
  'E#': 'Mi♯',
  F: 'Fa',
  'F#': 'Fa♯',
  Gb: 'Sol♭',
  G: 'Sol',
  'G#': 'Sol♯',
  Ab: 'La♭',
  A: 'La',
  'A#': 'La♯',
  Bb: 'Si♭',
  B: 'Si',
  Cb: 'Do♭',
  'B#': 'Si♯',
};

const JAPANESE_KEY_TONIC: Record<string, string> = {
  C: 'ハ',
  'C#': '嬰ハ',
  Db: '変ニ',
  D: 'ニ',
  'D#': '嬰ニ',
  Eb: '変ホ',
  E: 'ホ',
  Fb: '変ヘ',
  'E#': '嬰ホ',
  F: 'ヘ',
  'F#': '嬰ヘ',
  Gb: '変ト',
  G: 'ト',
  'G#': '嬰ト',
  Ab: '変イ',
  A: 'イ',
  'A#': '嬰イ',
  Bb: '変ロ',
  B: 'ロ',
  Cb: '変ハ',
  'B#': '嬰ロ',
};

export const offset = (n: number) => (n > 0 ? '+' + n : String(n).replace('-', '−'));

export function formatTonic(raw: string, locale: Locale = getLocale()): string {
  if (locale === 'de') return GERMAN_MAJOR_TONIC[raw] ?? raw.replace('b', '♭').replace('#', '♯');
  if (locale === 'fr') return FRENCH_TONIC[raw] ?? raw.replace('b', '♭').replace('#', '♯');
  return raw.replace('b', '♭').replace('#', '♯');
}

export const tonicName = (by: Interval) => formatTonic(by.tonic);

export const modeNames: Record<Mode, Parameters<typeof t>[0]> = {
  major: '大调',
  minor: '自然小调',
  harmonic: '和声小调',
  melodic: '旋律小调',
  dorian: '多利亚',
  lydian: '利底亚',
  mixolydian: '混合利底亚',
  phrygian: '弗里几亚',
  pentatonic: '大调五声',
  minorPentatonic: '小调五声',
};
export const modeOrder: Mode[] = [
  'major',
  'minor',
  'lydian',
  'dorian',
  'harmonic',
  'melodic',
  'mixolydian',
  'phrygian',
  'pentatonic',
  'minorPentatonic',
];
export const modeCharacter: Record<
  Mode,
  { mood: Parameters<typeof t>[0]; color?: string; pentatonic?: boolean }
> = {
  major: { mood: '明亮' },
  minor: { mood: '忧郁', color: '♭3 ♭6 ♭7' },
  lydian: { mood: '梦幻', color: '♯4' },
  dorian: { mood: '爵士', color: '♭3 ♮6' },
  harmonic: { mood: '古典', color: '♭3 ♮7' },
  melodic: { mood: '流动', color: '♮6 ♮7' },
  mixolydian: { mood: '松弛', color: '♭7' },
  phrygian: { mood: '神秘', color: '♭2' },
  pentatonic: { mood: '开阔', pentatonic: true },
  minorPentatonic: { mood: '古朴', pentatonic: true },
};
export function modeSummary(mode: Mode, native?: Mode) {
  const { mood, color, pentatonic } = modeCharacter[mode];
  const parts = [t(mood)];
  if (mode === native) parts.push(t('原调式'));
  else if (pentatonic) parts.push(t('五声'));
  else if (color) parts.push(color);
  return parts.join(' · ');
}
export function modeScaleTag(mode: Mode, native?: Mode) {
  const { color, pentatonic } = modeCharacter[mode];
  if (mode === native) return t('原调式');
  if (pentatonic) return t('五声');
  return color ?? '';
}
export const methodName = (a: Arrangement) => t(a.smart ? '智能改编' : '标准转换');
export function describeKey(value: Interval, arrangement?: Arrangement) {
  const locale = getLocale();
  if (!value.known) return value.semitones ? t('{0} 个半音', offset(value.semitones)) : t('原调');
  if (arrangement) return formatTonic(value.tonic, locale) + ' ' + t(modeNames[arrangement.mode]);
  if (locale === 'de') {
    const german = GERMAN_MAJOR_TONIC[value.tonic] ?? formatTonic(value.tonic, 'de');
    return value.minor ? `${german.toLowerCase()}-Moll` : `${german}-Dur`;
  }
  if (locale === 'ja') {
    const jp = JAPANESE_KEY_TONIC[value.tonic];
    if (jp) return jp + (value.minor ? '短調' : '長調');
  }
  return t(value.minor ? '{0} 小调' : '{0} 大调', formatTonic(value.tonic, locale));
}

export function keyLabel(state: Transposition) {
  const value = interval(state.original.piece.scoreMidi, state.semitones);
  return value
    ? describeKey(targetInterval(value, state.arrangement), state.arrangement)
    : offset(state.semitones);
}
