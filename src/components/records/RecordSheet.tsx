import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, Shrink } from 'lucide-react';
import { Midi } from '@tonejs/midi';
import digests from '../../assets/score-playback/index.json';
import { atTime } from '../../engine/followScore';
import { listeningEdition } from '../../engine/listeningEdition';
import { albums, recordAudio, seconds, useRecords } from '../../store/recordPlayer';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { FollowScorePanel } from '../FollowScorePanel';
import { useHarmony } from '../HarmonyAnalysis';
import type { Recording } from '../ScoreNoteSeek';
import { PlaybackKeyboard } from '../music/PlaybackKeyboard';
import { useReaderFullscreen } from '../music/useReaderFullscreen';

const assets = import.meta.glob<string>(['../../assets/records/full/*.sync.bin', '../../assets/score-playback/*.mid'], {
  eager: true, query: '?url&no-inline', import: 'default',
});

export async function loadRecording(id: number, signal: AbortSignal): Promise<Recording> {
  const score = albums[id].score;
  const [midi, sync] = await Promise.all([
    fetch(assets['../../assets/score-playback/' + score + '.mid'], { signal }),
    fetch(assets['../../assets/records/full/' + score + '.sync.bin'], { signal }),
  ]);
  if (!midi.ok || !sync.ok || !sync.body) throw Error('Missing score clock');
  const stream = sync.body.pipeThrough(new DecompressionStream('gzip'));
  const { digest, notes } = await new Response(stream).json();
  if (digest !== digests[score] || !notes?.length) throw Error('Mismatched recording');
  const { loadPages } = listeningEdition(score, digest, async () => { throw Error('Missing edition'); });
  // Smooth wall-clock anchor over HTMLAudioElement.currentTime so fast MP3
  // passages can glide on the Web Animations compositor without stepping.
  let anchorOriginMs: number | null = null;
  let lastRawTime = -1;
  let lastRawPerf = 0;
  function sampleAudio() {
    const audio = recordAudio();
    const state = useRecords.getState();
    if (!audio || audio.dataset.score !== score) {
      anchorOriginMs = null;
      lastRawTime = -1;
      return { now: 0, origin: null as number | null };
    }
    const raw = audio.currentTime || 0;
    const rate = audio.playbackRate || 1;
    const active = !audio.paused && !audio.ended && !state.waiting && audio.readyState >= 2 && rate === 1;
    if (!active) {
      anchorOriginMs = null;
      lastRawTime = raw;
      lastRawPerf = performance.now();
      return { now: raw, origin: null as number | null };
    }
    const perfNow = performance.now();
    if (lastRawTime < 0) {
      lastRawTime = raw;
      lastRawPerf = perfNow;
      return { now: raw, origin: null as number | null };
    }
    if (raw !== lastRawTime) {
      const est = perfNow - raw * 1000;
      // Keep the wall-clock anchor rock-steady across Safari's 20-40 ms HTMLAudioElement
      // stepping so the score cursor stays off the main thread on the GPU compositor.
      if (anchorOriginMs === null || Math.abs(est - anchorOriginMs) > 45) {
        anchorOriginMs = est;
      }
      lastRawTime = raw;
      lastRawPerf = perfNow;
    } else if (anchorOriginMs !== null && perfNow - lastRawPerf > 300) {
      anchorOriginMs = null;
    }
    if (anchorOriginMs !== null) {
      const smooth = Math.max(0, (perfNow - anchorOriginMs) / 1000);
      return { now: Math.max(raw - 0.08, Math.min(raw + 0.08, smooth)), origin: anchorOriginMs };
    }
    return { now: raw, origin: null as number | null };
  }
  return {
    midi: new Midi(await midi.arrayBuffer()), notes, loadPages, duration: seconds(id),
    time: () => sampleAudio().now,
    originMs: () => sampleAudio().origin,
    seek: useRecords.getState().seek,
  };
}

export default function RecordSheet({
  id,
  onSwitchStyle,
  onBars,
}: {
  id: number;
  onSwitchStyle: () => void;
  onBars?: (count: number) => void;
}) {
  const [recording, setRecording] = useState<Recording>();
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const [bars, setBars] = useState<{ start: number; end: number }[]>([]);
  const [position, setPosition] = useState(0);
  const playing = useRecords((s) => s.playing);
  const harmony = useHarmony(false);
  const { expanded, toggle, trigger } = useReaderFullscreen();
  const reader = useRef<HTMLDivElement>(null);
  const album = albums[id];

  useEffect(() => {
    const controller = new AbortController();
    fail(false);
    setRecording(undefined);
    setBars([]);
    setPosition(0);
    onBars?.(0);
    loadRecording(id, controller.signal).then((data) => {
      if (!controller.signal.aborted) setRecording(data);
    }).catch(() => {
      if (!controller.signal.aborted) fail(true);
    });
    return () => controller.abort();
  }, [id, attempt, onBars]);

  const receive = useCallback((timeline: { start: number; end: number }[]) => {
    setBars(timeline);
    onBars?.(timeline.length);
  }, [onBars]);

  useEffect(() => {
    if (!recording || !bars.length) return;
    const update = () => setPosition(Math.max(0, atTime(bars, recording.time())));
    update();
    const timer = window.setInterval(update, 130);
    return () => clearInterval(timer);
  }, [recording, bars]);

  useLayoutEffect(() => {
    const element = reader.current;
    const desk = element?.parentElement;
    if (!element || !desk || expanded) return;
    const measure = () => {
      if (!window.matchMedia('(min-width: 881px) and (min-height: 501px)').matches) {
        const top = element.getBoundingClientRect().top + window.scrollY;
        element.style.setProperty('--reader-top', Math.round(top) + 'px');
      }
    };
    const observer = new ResizeObserver(measure);
    if (desk.parentElement) observer.observe(desk.parentElement);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [expanded, bars.length]);

  const count = bars.length;
  const idx = count ? Math.min(count - 1, Math.max(0, position)) : 0;

  function navigate(by: number) {
    if (!recording || !count) return;
    const current = Math.max(0, atTime(bars, recording.time()));
    const bar = bars[current + by];
    if (!bar) return;
    recording.seek(bar.start);
    setPosition(current + by);
  }

  return (
    <div className="desk-reader" ref={reader} data-expanded={expanded} data-keys="true" data-playing={playing}>
      <div className="desk-header">
        <Button
          id="listeningVersion"
          size="sm"
          variant="ghost"
          className="listening-pick-btn"
          title={t('换风格')}
          onClick={onSwitchStyle}
        >
          <span>{t('精选演奏')}</span>
        </Button>
        <div className="page-turn">
          <Button
            size="icon"
            variant="ghost"
            disabled={!count || idx <= 0}
            aria-label={t('上一小节')}
            onClick={() => navigate(-1)}
          >
            <ChevronLeft />
          </Button>
          <span>
            <b>{count ? idx + 1 : '—'}</b> / {count || '—'}
          </span>
          <Button
            size="icon"
            variant="ghost"
            disabled={!count || idx >= count - 1}
            aria-label={t('下一小节')}
            onClick={() => navigate(1)}
          >
            <ChevronRight />
          </Button>
        </div>
        <div className="desk-tools">
          <Button
            className="desk-expand"
            ref={trigger}
            size="icon"
            variant="ghost"
            aria-label={expanded ? t('退出全屏') : t('全屏看谱')}
            title={expanded ? t('退出全屏') : t('全屏看谱')}
            onClick={toggle}
          >
            {expanded ? <Shrink /> : <Expand />}
          </Button>
        </div>
      </div>
      <div className="score-stage">
        <div className="score-book">
          <div className="score-binding" aria-hidden="true" />
          <div className="score-ribbon" aria-hidden="true" />
          <div className="score-book-heading" aria-hidden="true">
            <span className="score-book-caption">
              <span className="score-book-title">{t(album.title)}</span>
              <span className="score-book-key">{album.opus}</span>
            </span>
          </div>
          <div>
            {recording ? (
              <FollowScorePanel recording={recording} playing={playing} harmony={harmony} degrees={false} onTimeline={receive} />
            ) : failed ? (
              <p role="alert">{t('随奏谱加载失败。')} <Button variant="outline" size="sm" onClick={() => retry((n) => n + 1)}>{t('重试')}</Button></p>
            ) : (
              <p role="status">{t('正在准备随奏谱…')}</p>
            )}
          </div>
        </div>
        {recording && <PlaybackKeyboard midi={recording.midi} notes={recording.notes} clock={recording.time} />}
      </div>
    </div>
  );
}
