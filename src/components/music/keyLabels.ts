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
