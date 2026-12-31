import { useEffect } from 'react';
import { LoaderCircle, Pause, Play } from 'lucide-react';
import { t } from '../../i18n';
import { mountCachedAudio, setStandActive, usePlaybackStore } from '../../store/playbackStore';
import { PlayerBar, PlaybackModeButton, playbackModeMeta, returnToResults } from '../PlayerBar';
import { Button } from '../ui/button';

export { PlaybackModeButton, playbackModeMeta, returnToResults };

/** Persistent hidden `<audio>` element backing the pre-generated audio cache layer. */
export function RecordAudio({ stand = false }: { stand?: boolean }) {
  useEffect(() => {
    setStandActive(stand);
    return () => setStandActive(false);
  }, [stand]);
  return (
    <audio ref={mountCachedAudio} preload="none">
      <track kind="captions" />
    </audio>
  );
}

export function RecordButton({ className }: { className?: string }) {
  const playing = usePlaybackStore((s) => s.playing);
  const waiting = usePlaybackStore((s) => s.waiting && s.playing);
  return (
    <Button
      className={className ? `sample-play ${className}` : 'sample-play'}
      size="icon"
      aria-label={waiting ? t('取消加载') : playing ? t('暂停') : t('播放')}
      onClick={() => usePlaybackStore.getState().togglePlay()}
    >
      {waiting ? (
        <LoaderCircle className="spin" />
      ) : playing ? (
        <Pause fill="currentColor" />
      ) : (
        <Play fill="currentColor" />
      )}
    </Button>
  );
}

/** Backwards-compatible alias over the unified persistent PlayerBar. */
export function RecordBar({ expanded, returnHref }: { expanded: boolean; returnHref: string }) {
  return (
    <PlayerBar
      activeView={expanded}
      returnHref={returnHref}
      onReturn={expanded ? returnToResults : undefined}
    />
  );
}
