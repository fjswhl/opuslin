import { useEffect, useRef } from 'react';
import { LoaderCircle, Pause, Play } from 'lucide-react';
import { t } from '../../i18n';
import { cachedAudio } from '../../engine/audioCache';
import { mountCachedAudio, setStandActive, usePlaybackStore } from '../../store/playbackStore';
import {
  isRecordBreathPausing,
  onRecordBreathCancel,
  recordAudio,
  seconds,
  setRecordBreathPausing,
  useRecords,
} from '../../store/recordPlayer';
import { PlayerBar, PlaybackModeButton, playbackModeMeta, returnToResults } from '../PlayerBar';
import { Button } from '../ui/button';

export { PlaybackModeButton, playbackModeMeta, returnToResults };

/** Persistent hidden `<audio>` element backing the pre-generated audio cache layer with A-B loop support. */
export function RecordAudio({ stand = false }: { stand?: boolean } = {}) {
  const id = useRecords((s) => s.index);
  const playing = usePlaybackStore((s) => s.playing && s.backend === 'cache');
  const loopRange = useRecords((s) => s.loopRange);
  const breathTimerRef = useRef<number | null>(null);
  const loopArmedRef = useRef(false);

  useEffect(() => {
    setStandActive(stand);
    return () => setStandActive(false);
  }, [stand]);

  const clearBreathTimer = () => {
    if (breathTimerRef.current !== null) {
      window.clearTimeout(breathTimerRef.current);
      breathTimerRef.current = null;
    }
    setRecordBreathPausing(false);
  };

  const wrapAudioLoop = (audio: HTMLAudioElement) => {
    const loop = useRecords.getState().loopRange;
    if (!loop?.enabled || isRecordBreathPausing()) return false;
    const startSec = Math.max(0, Math.min(seconds(useRecords.getState().index), loop.startTime));
    if (loop.breathPauseSec > 0) {
      setRecordBreathPausing(true);
      cachedAudio.pause({ silent: true });
      audio.currentTime = startSec;
      loopArmedRef.current = true;
      if (breathTimerRef.current !== null) window.clearTimeout(breathTimerRef.current);
      breathTimerRef.current = window.setTimeout(() => {
        breathTimerRef.current = null;
        setRecordBreathPausing(false);
        const pb = usePlaybackStore.getState();
        const st = useRecords.getState();
        const activeLoop = st.loopRange;
        if (!pb.playing || pb.backend !== 'cache' || !activeLoop?.enabled) return;
        const el = recordAudio();
        if (!el) return;
        el.currentTime = Math.max(0, Math.min(seconds(st.index), activeLoop.startTime));
        void el.play().catch(() => {});
      }, loop.breathPauseSec * 1000);
      return true;
    }
    audio.currentTime = startSec;
    loopArmedRef.current = true;
    if (audio.paused || audio.ended) {
      void audio.play().catch(() => {});
    }
    return true;
  };

  useEffect(() => {
    clearBreathTimer();
  }, [id]);
  useEffect(() => onRecordBreathCancel(clearBreathTimer), []);
  useEffect(() => () => clearBreathTimer(), []);
  useEffect(() => {
    if (!playing || !loopRange?.enabled) {
      loopArmedRef.current = false;
      return;
    }
    const audio = recordAudio();
    if (!audio) return;
    loopArmedRef.current = (audio.currentTime || 0) < loopRange.endTime - 0.01;
    const onSeeked = () => {
      const loop = useRecords.getState().loopRange;
      if (loop?.enabled) {
        loopArmedRef.current = (audio.currentTime || 0) < loop.endTime - 0.01;
      }
    };
    audio.addEventListener('seeked', onSeeked);
    const timer = window.setInterval(() => {
      const el = recordAudio();
      const pb = usePlaybackStore.getState();
      const loop = useRecords.getState().loopRange;
      if (!el || !pb.playing || pb.backend !== 'cache' || !loop?.enabled || isRecordBreathPausing() || el.paused) return;
      const cur = el.currentTime || 0;
      if (cur < loop.endTime - 0.05) {
        loopArmedRef.current = true;
        return;
      }
      if (loopArmedRef.current && cur >= loop.endTime - 0.025) {
        wrapAudioLoop(el);
      }
    }, 30);
    return () => {
      audio.removeEventListener('seeked', onSeeked);
      window.clearInterval(timer);
    };
  }, [playing, loopRange, id]);

  return <audio ref={mountCachedAudio} preload="none" aria-hidden="true" />;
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
