import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Expand, Shrink } from 'lucide-react';
import { Midi } from '@tonejs/midi';
import digests from '../../assets/score-playback/index.json';
import { listeningEdition } from '../../engine/listeningEdition';
import { measureGrid } from '../../engine/scoreStructure';
import { compactScore } from '../../engine/sheetLayout';
import { albums, recordAudio, seconds, useRecords } from '../../store/recordPlayer';
import { useScoreStore } from '../../store/useScoreStore';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { FollowScorePanel } from '../FollowScorePanel';
import { useHarmony } from '../HarmonyAnalysis';
import type { Recording } from '../ScoreNoteSeek';
import { BarTurnControl } from '../music/BarTurnControl';
import { GrandPianoStage, PianoRoll } from '../../routes';
import { PlaybackKeyboard } from '../music/PlaybackKeyboard';
import { useReaderFullscreen } from '../music/useReaderFullscreen';

const assets = import.meta.glob<string>(['../../assets/records/full/*.sync.bin', '../../assets/score-playback/*.mid'], {
  eager: true, query: '?url&no-inline', import: 'default',
});

const recordingCache = new Map<number, Promise<Recording>>();

function fetchRecording(id: number, signal?: AbortSignal): Promise<Recording> {
  const existing = recordingCache.get(id);
  if (existing) return existing;
  const job = (async (): Promise<Recording> => {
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
    const subscribe = (listener: () => void) => {
      const audio = recordAudio();
      if (!audio) return () => {};
      const events = ['seeked', 'timeupdate', 'loadedmetadata', 'play', 'playing', 'pause'];
      for (const name of events) audio.addEventListener(name, listener);
      return () => {
        for (const name of events) audio.removeEventListener(name, listener);
      };
    };
    return {
      midi: new Midi(await midi.arrayBuffer()), notes, loadPages, duration: seconds(id),
      time: () => sampleAudio().now,
      originMs: () => sampleAudio().origin,
      seek: useRecords.getState().seek,
      subscribe,
    };
  })().catch((err) => {
    recordingCache.delete(id);
    throw err;
  });
  recordingCache.set(id, job);
  while (recordingCache.size > 6) {
    const oldest = recordingCache.keys().next().value;
    if (oldest === undefined || oldest === id) break;
    recordingCache.delete(oldest);
  }
  return job;
}

export async function loadRecording(id: number, signal: AbortSignal): Promise<Recording> {
  const data = await fetchRecording(id, signal);
  signal.throwIfAborted();
  return data;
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
  const playing = useRecords((s) => s.playing);
  const harmony = useHarmony(false);
  const { expanded, toggle, trigger } = useReaderFullscreen();
  const stageView = useScoreStore((s) => s.stageView);
  const setStageView = useScoreStore((s) => s.setStageView);
  const reader = useRef<HTMLDivElement>(null);
  const album = albums[id];
  const fallbackBars = useMemo(
    () => (recording ? measureGrid(recording.midi, recording.notes, recording.duration) : []),
    [recording],
  );
  const activeBars = bars.length ? bars : fallbackBars;

  useEffect(() => {
    const controller = new AbortController();
    fail(false);
    setRecording(undefined);
    setBars([]);
    onBars?.(0);
    loadRecording(id, controller.signal).then((data) => {
      if (!controller.signal.aborted) setRecording(data);
    }).catch(() => {
      if (!controller.signal.aborted) fail(true);
    });
    return () => controller.abort();
  }, [id, attempt, onBars]);

  // Silently prefetch the next featured recording's score & sync clock once playing stably.
  useEffect(() => {
    if (!recording || !playing || albums.length < 2) return;
    const nextId = (id + 1) % albums.length;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetchRecording(nextId, controller.signal)
        .then((nextRec) => {
          if (!controller.signal.aborted) void nextRec.loadPages(compactScore()).catch(() => {});
        })
        .catch(() => {});
    }, 2200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [id, recording, playing]);

  useEffect(() => {
    if (!bars.length && fallbackBars.length) onBars?.(fallbackBars.length);
  }, [bars.length, fallbackBars.length, onBars]);

  const receive = useCallback((timeline: { start: number; end: number }[]) => {
    setBars(timeline);
    onBars?.(timeline.length);
  }, [onBars]);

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

  const getRecordTime = useCallback(() => recording?.time() ?? 0, [recording]);
  const seekRecord = useCallback((time: number) => recording?.seek(time), [recording]);

  return (
    <div
      className="desk-reader"
      ref={reader}
      data-expanded={expanded}
      data-keys="true"
      data-playing={playing}
      data-view={stageView}
    >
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
        <BarTurnControl
          bars={activeBars}
          getTime={getRecordTime}
          onSeek={seekRecord}
          playing={playing}
          subscribe={recording?.subscribe}
        />
        <div className="desk-tools">
          <div className="seg seg-sm desk-view-switch" role="group" aria-label={t('视图切换')}>
            <button type="button" aria-pressed={stageView === 'score'} onClick={() => setStageView('score')}>
              {t('曲谱')}
            </button>
            <button
              type="button"
              aria-pressed={stageView === 'waterfall'}
              onPointerEnter={() => void PianoRoll.preload()}
              onClick={() => setStageView('waterfall')}
            >
              {t('瀑布')}
            </button>
            <button
              type="button"
              aria-pressed={stageView === 'grand'}
              onPointerEnter={() => void GrandPianoStage.preload()}
              onClick={() => setStageView('grand')}
            >
              {t('钢琴')}
            </button>
          </div>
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
        {stageView === 'waterfall' ? (
          recording ? (
            <Suspense fallback={<div className="desk-roll-wait" role="status">{t('正在准备钢琴瀑布…')}</div>}>
              <PianoRoll
                midi={recording.midi}
                notes={recording.notes}
                clock={recording.time}
                playing={playing}
                subscribe={recording.subscribe}
                showCues={false}
                className="desk-roll"
              />
            </Suspense>
          ) : failed ? (
            <div className="desk-roll-wait" role="alert">
              <span>{t('随奏谱加载失败。')}</span>
              <Button variant="outline" size="sm" onClick={() => retry((n) => n + 1)}>
                {t('重试')}
              </Button>
            </div>
          ) : (
            <div className="desk-roll-wait" role="status">{t('正在准备钢琴瀑布…')}</div>
          )
        ) : stageView === 'grand' ? (
          recording ? (
            <Suspense fallback={<div className="desk-roll-wait" role="status">{t('正在准备 3D 施坦威钢琴…')}</div>}>
              <GrandPianoStage
                midi={recording.midi}
                notes={recording.notes}
                clock={recording.time}
                playing={playing}
                subscribe={recording.subscribe}
                onFallbackView={() => setStageView('score')}
                className="desk-grand"
              />
            </Suspense>
          ) : failed ? (
            <div className="desk-roll-wait" role="alert">
              <span>{t('随奏谱加载失败。')}</span>
              <Button variant="outline" size="sm" onClick={() => retry((n) => n + 1)}>
                {t('重试')}
              </Button>
            </div>
          ) : (
            <div className="desk-roll-wait" role="status">{t('正在准备 3D 施坦威钢琴…')}</div>
          )
        ) : (
          <>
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
            {recording && (
              <PlaybackKeyboard
                midi={recording.midi}
                notes={recording.notes}
                clock={recording.time}
                playing={playing}
                subscribe={recording.subscribe}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
