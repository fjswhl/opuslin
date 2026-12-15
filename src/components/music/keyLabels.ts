import { interval, type Interval, type Transposition } from '../../engine/transpose';
import { t } from '../../i18n';

export const offset = (n: number) => (n > 0 ? '+' + n : String(n).replace('-', '−'));
export function describeKey(value: Interval) {
  if (!value.known) return value.semitones ? t('{0} 个半音', offset(value.semitones)) : t('原调');
  return t(value.minor ? '{0} 小调' : '{0} 大调', value.tonic.replace('b', '♭').replace('#', '♯'));
}

export function keyLabel(state: Transposition) {
  const value = interval(state.original.piece.scoreMidi, state.semitones);
  return value ? describeKey(value) : offset(state.semitones);
}
