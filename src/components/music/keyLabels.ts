import { interval, type Interval, type Transposition } from '../../engine/transpose';
import { targetInterval, type Arrangement, type Mode } from '../../engine/modes';
import { t } from '../../i18n';

export const offset = (n: number) => (n > 0 ? '+' + n : String(n).replace('-', '−'));
export const tonicName = (by: Interval) => by.tonic.replace('b', '♭').replace('#', '♯');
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
export const modeCharacter: Record<Mode, { mood: Parameters<typeof t>[0]; color?: string; pentatonic?: boolean }> = {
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
  if (!value.known) return value.semitones ? t('{0} 个半音', offset(value.semitones)) : t('原调');
  if (arrangement) return tonicName(value) + ' ' + t(modeNames[arrangement.mode]);
  return t(value.minor ? '{0} 小调' : '{0} 大调', tonicName(value));
}

export function keyLabel(state: Transposition) {
  const value = interval(state.original.piece.scoreMidi, state.semitones);
  return value ? describeKey(targetInterval(value, state.arrangement), state.arrangement) : offset(state.semitones);
}
