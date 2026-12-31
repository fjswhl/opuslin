import { AlertCircle } from 'lucide-react';
import { t } from '../i18n';
import { usePlaybackStore } from '../store/playbackStore';
import { HandModeToggle } from './HandModeToggle';
import { Alert, AlertActions, AlertDescription } from './ui/alert';
import { Button } from './ui/button';

export function PlayerErrorAlert({ errorMsg }: { errorMsg: string }) {
  return (
    <Alert variant="destructive" className="sample-error">
      <AlertCircle aria-hidden />
      <AlertDescription>
        {errorMsg || t('播放中断，请检查网络。频繁切歌后可等一分钟重试。')}
      </AlertDescription>
      <AlertActions>
        <Button variant="outline" size="sm" onClick={() => usePlaybackStore.getState().retry()}>
          {t('重试')}
        </Button>
      </AlertActions>
    </Alert>
  );
}

export default function PlayerHandToggle({ disabled }: { disabled: boolean }) {
  const handPracticeMode = usePlaybackStore((s) => s.handPracticeMode);
  const setHandPracticeMode = usePlaybackStore((s) => s.setHandPracticeMode);
  const isMultiInstrument = usePlaybackStore((s) => s.isMultiInstrument);

  return (
    <HandModeToggle
      compact
      className="player-hand-toggle"
      value={handPracticeMode}
      onChange={setHandPracticeMode}
      disabled={disabled || isMultiInstrument}
      disabledReason={isMultiInstrument ? t('分手模式仅适用于钢琴独奏乐谱') : undefined}
    />
  );
}
