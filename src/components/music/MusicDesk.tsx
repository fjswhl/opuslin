import { useScoreArtwork } from '../repertoire/albumIndex';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Headphones,
  Pause,
  Play,
  Repeat2,
  RotateCcw,
  X,
} from 'lucide-react';
import { pianoPlayer } from '../../engine/instances';
import { gestures, phraseTake, type Gesture } from '../../engine/piece';
import { measureGrid, type MeasureTime } from '../../engine/practice';
import { display, t } from '../../i18n';
import { recordSheet, saveRecord } from '../../store/localRecords';
import { fmtTime, useStudioStore, type TakeRecord } from '../../store/useStudioStore';
import { Button } from '../ui/button';
import { Vinyl } from '../records/Artwork';
import { Select, SelectOption } from '../ui/select';
import { FollowScorePanel } from '../FollowScorePanel';
import { useHarmony } from '../HarmonyAnalysis';
import { atTime } from '../ScoreNoteSeek';
import { Practice, BarRange, type Range } from './Practice';

type Trial = {
  original: TakeRecord;
  alternate: TakeRecord;
  prior: number;
  start: number;
  end: number;
  altEnd: number;
  reverse: boolean;
  gesture: Gesture;
  heard: number;
  chosen: number;
};
function takeAt(trial: Trial, index: number) {
  return (index === 1) !== trial.reverse ? trial.alternate : trial.original;
}
function stop() {
  const st = useStudioStore.getState();
  if (st.isPlaying) st.togglePlay();
}

export function MusicDesk({
  title,
  artist,
  album,
  cover,
  actions,
  footer,
  practice = false,
  onMode,
  studio = false,
}: {
  title: string;
  artist: string;
  album?: ReactNode;
  cover: number;
  actions?: ReactNode;
  footer?: ReactNode;
  practice?: boolean;
  onMode?: (practice: boolean) => void;
  studio?: boolean;
}) {
  const midi = useStudioStore((s) => s.scoreMidi)!;
  const takes = useStudioStore((s) => s.takes);
  const active = useStudioStore((s) => s.activeTakeId);
  const take = takes.find((item) => item.id === active) ?? takes[0];
  const track = useStudioStore((s) => s.activeTrack);
  const pieceId = useStudioStore((s) => s.pieceId);
  const artwork = useScoreArtwork(pieceId);
  const isMulti = useStudioStore((s) => s.isMultiInstrument);
  const playing = useStudioStore((s) => s.isPlaying);
  const busy = useStudioStore((s) => s.busy);
  const ready = useStudioStore((s) => s.pianoReady);
  const loading = useStudioStore((s) => s.pianoLoading);
  const status = useStudioStore((s) => s.pianoStatus);
  const data = useStudioStore.getState().getActiveTrackData();
  const { notes, duration } = data;
  const clock = track === 'final_restored' && take.scoreClock ? take.scoreClock : notes;
  const harmony = useHarmony(false);
  const [layout, printed] = useState<{ clock: typeof clock; bars: MeasureTime[] }>();
  const receive = useMemo(() => (bars: MeasureTime[]) => printed({ clock, bars }), [clock]);
  const { bars, beats } = useMemo(
    () => measureGrid(midi, clock, duration, layout?.clock === clock ? layout.bars : undefined),
    [midi, clock, duration, layout],
  );
  const [picked, selectRange] = useState<Range>();
  const [mode, setMode] = useState(false);
  const studying = onMode ? practice : mode;
  const [loop, repeat] = useState(false);
  const [gesture, setGesture] = useState<Gesture>('渐慢');
  const [trial, show] = useState<Trial>();
  const [saved, report] = useState('');
  const [saving, savingNow] = useState(false);
  const [position, move] = useState(0);
  const [isStart, atStart] = useState(true);
  const compareRef = useRef<HTMLButtonElement>(null);
  const latest = useRef<Trial | undefined>(undefined);
  latest.current = trial;
  const disabled = busy || !ready || saving;
  const count = bars.length;
  const last = Math.min(count - 1, picked?.last ?? count - 1);
  const first = Math.min(last, picked?.first ?? (studying ? 0 : Math.max(0, count - 3)));
  const from = bars[first]?.start ?? 0;
  const to = bars[last]?.end ?? duration;
  const idx = Math.min(count - 1, Math.max(0, position));
  const loopFrom = picked ? from : bars[idx]?.start;
  const loopTo = picked ? to : bars[idx]?.end;

  useEffect(() => {
    function update() {
      const now = pianoPlayer.getCurrentTime();
      move(Math.max(0, atTime(bars, now)));
      atStart(now < 0.08);
    }
    update();
    const timer = window.setInterval(update, 130);
    return () => clearInterval(timer);
  }, [bars]);
  useEffect(() => {
    if (!loop || studying || trial || loopTo <= loopFrom) return;
    pianoPlayer.configureWindow({ from: loopFrom, to: loopTo, repeat: true, rate: 1, step: 0, beats: [] });
    return () => pianoPlayer.configureWindow(null);
  }, [loop, studying, trial, loopFrom, loopTo, notes]);
  useEffect(
    () => () => {
      const previous = latest.current;
      if (previous && useStudioStore.getState().takes.includes(previous.original)) restore(previous, false);
    },
    [midi],
  );
  function chooseRange(first: number, last: number) {
    selectRange({ first, last });
    report('');
    if (!studying && !loop) useStudioStore.getState().seekTo(bars[first].start);
  }
  function restore(test: Trial, keep: boolean) {
    const state = useStudioStore.getState();
    stop();
    pianoPlayer.configureWindow(null);
    useStudioStore.setState({ comparing: false });
    const retained = keep ? takeAt(test, test.chosen) : test.original;
    if (retained !== test.alternate)
      useStudioStore.setState({ takes: state.takes.filter((take) => take.id !== test.alternate.id) });
    useStudioStore.getState().selectTake(retained.id, test.prior);
    latest.current = undefined;
  }
  function listen(test: Trial, chosen: number) {
    const candidate = takeAt(test, chosen);
    stop();
    useStudioStore.getState().selectTake(candidate.id, test.start);
    pianoPlayer.configureWindow({
      from: test.start,
      to: candidate === test.original ? test.end : test.altEnd,
      repeat: false,
      rate: 1,
      step: 0,
      beats: [],
    });
    useStudioStore.getState().playFrom(test.start);
    show({ ...test, heard: test.heard | (1 << chosen), chosen });
  }
  function begin() {
    if (disabled || to <= from) return;
    if (!notes.some((n) => n.s >= from - 0.005 && n.s < to)) {
      report(t('这一段没有音符，请重新选择。'));
      return;
    }
    const result = phraseTake(midi, notes, from, to, gesture);
    const test: Trial = {
      original: take,
      alternate: result.take,
      prior: pianoPlayer.getCurrentTime(),
      start: from,
      end: to,
      altEnd: result.end,
      reverse: Math.random() > 0.5,
      gesture,
      heard: 0,
      chosen: 0,
    };
    report('');
    repeat(false);
    useStudioStore.setState({ comparing: true, takes: [...takes, result.take] });
    listen(test, 0);
    requestAnimationFrame(() => document.getElementById('hear-a')?.focus({ preventScroll: true }));
  }
  async function finish(keep: boolean) {
    if (!trial || saving) return;
    const variant = takeAt(trial, trial.chosen);
    restore(trial, keep);
    show(undefined);
    requestAnimationFrame(() => compareRef.current?.focus({ preventScroll: true }));
    if (!keep) return;
    savingNow(true);
    const label = variant === trial.alternate ? t(trial.gesture) : t('保留原版');
    try {
      const studio = useStudioStore.getState();
      const bytes = studio.activeMidi();
      const sheet = await recordSheet(studio).catch(() => undefined);
      await saveRecord(title + ' · ' + label, bytes, title, pieceId, sheet);
      report(t('已存入我的音乐 · {0}', label));
    } catch {
      report(t('已应用到本次演奏，但本机保存失败。'));
    } finally {
      savingNow(false);
    }
  }
  function switchMode(next: boolean) {
    if (trial) {
      restore(trial, false);
      show(undefined);
    }
    repeat(false);
    (onMode ?? setMode)(next);
  }
  function navigate(by: number) {
    const bar = bars[Math.min(count - 1, Math.max(0, idx + by))];
    if (!bar) return;
    if (studying && (idx + by < first || idx + by > last)) return;
    if (loop) {
      pianoPlayer.configureWindow(null);
      repeat(false);
    }
    useStudioStore.getState().seekTo(bar.start);
  }
  if (!count) return <p role="alert">{t('这份乐谱没有可跟随的小节。')}</p>;
  return (
    <section
      className={'music-desk' + (studio ? ' desk-studio' : '') + (studying ? ' is-practicing' : '')}
      onKeyDown={(e) => {
        if (trial && e.key === 'Escape') {
          e.preventDefault();
          void finish(false);
        }
      }}
    >
      {!studio && (
        <div className="piece-identity">
          <div className="piece-art">
            <Vinyl {...(artwork ?? { id: cover, subtitle: cover === 4 ? 'Piano music' : undefined })} />
          </div>
          <div className="piece-name">
            <p>{artist}</p>
            <h1>{title.split(' · ').map((part,i) =>
              <span className="title-part" key={i}>{i > 0 ? ' · ' : ''}{part}</span>)}</h1>
            <span>
              {trial ? t('盲听对比') : fmtTime(duration)} · {t('{0} 小节', count)}
            </span>
          </div>
          {album && <div className="piece-album">{album}</div>}
          <div className="piece-play">
            <Button size="lg" disabled={disabled} onClick={() => useStudioStore.getState().togglePlay()}>
              {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
              {playing
                ? t('暂停')
                : !ready
                  ? t('准备音色…')
                  : studying
                    ? t('开始练习')
                    : trial
                      ? t('试听')
                      : isStart
                        ? t('播放全曲')
                        : t('继续听')}
            </Button>
            {!trial && !isStart && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('从头听')}
                onClick={() => useStudioStore.getState().playFrom(studying ? from : 0)}
              >
                <RotateCcw />
              </Button>
            )}
            {actions}
          </div>
          {!ready && (
            <div className="muted" role="status">
              {display(status)}
              {!loading && (
                <Button
                  variant="outline"
                  onClick={() => {
                    const st = useStudioStore.getState();
                    void st.switchTimbre(st.activeTimbreId);
                  }}
                >
                  {t('重试')}
                </Button>
              )}
            </div>
          )}
          {!trial && (
            <div className="piece-options">
              <Button variant="outline" onClick={() => useStudioStore.getState().downloadMidi()}>
                <Download />
                {t('下载 MIDI')}
              </Button>
              {footer}
            </div>
          )}
        </div>
      )}
      <div className="desk-reader">
        <div className="desk-header">
          {!studio ? (
            <div className="music-tabs" role="group" aria-label={t('播放模式')}>
              <Button variant="ghost" aria-pressed={!studying} onClick={() => switchMode(false)}>
                {t('跟谱听')}
              </Button>
              <Button variant="ghost" aria-pressed={studying} onClick={() => switchMode(true)}>
                {t('练琴')}
              </Button>
            </div>
          ) : (
            <h2>{studying ? t('练琴模式') : t('跟着谱子听')}</h2>
          )}
          <div className="page-turn">
            {!studying && !trial && (
              <Button
                size="icon"
                variant="ghost"
                aria-label={t('循环选段')}
                aria-pressed={loop}
                onClick={() => repeat(!loop)}
              >
                <Repeat2 />
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              disabled={!!trial || idx <= (studying ? first : 0)}
              aria-label={t('上一小节')}
              onClick={() => navigate(-1)}
            >
              <ChevronLeft />
            </Button>
            <span>
              {idx + 1} / {count}
            </span>
            <Button
              size="icon"
              variant="ghost"
              disabled={!!trial || idx >= (studying ? last : count - 1)}
              aria-label={t('下一小节')}
              onClick={() => navigate(1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
        <FollowScorePanel
          harmony={harmony}
          degrees={false}
          onTimeline={receive}
          onRange={trial ? undefined : chooseRange}
        />
        {studying ? (
          <Practice
            range={{ first, last }}
            bars={bars}
            beats={beats}
            notes={notes}
            change={(r) => chooseRange(r.first, r.last)}
          />
        ) : (
          !isMulti &&
          track === 'final_restored' && (
            <div className="compare-sheet">
              {trial ? (
                <>
                  <div className="compare-top">
                    <h3>{t('你更喜欢哪一种弹法？')}</h3>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t('退出对比')}
                      onClick={() => void finish(false)}
                    >
                      <X />
                    </Button>
                  </div>
                  <div className="ab-choices">
                    {[0, 1].map((i) => (
                      <Button
                        id={i ? 'hear-b' : 'hear-a'}
                        variant="outline"
                        key={i}
                        disabled={disabled}
                        aria-pressed={trial.chosen === i}
                        onClick={() => listen(trial, i)}
                      >
                        <Play fill="currentColor" />
                        {i ? 'B' : 'A'} · {trial.heard & (1 << i) ? t('重听') : t('试听')}
                      </Button>
                    ))}
                    <Button disabled={trial.heard !== 3 || saving} onClick={() => void finish(true)}>
                      <Check />
                      {t('保留 {0}', trial.chosen ? 'B' : 'A')}
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="compare-top">
                    <div>
                      <p>
                        <Headphones />
                        {t('第 {0}–{1} 小节', first + 1, last + 1)}
                      </p>
                      <h3>{!picked && gesture === '渐慢' ? t('同一句，听听两种收尾') : t('换一种弹法')}</h3>
                    </div>
                    <Button ref={compareRef} variant="outline" disabled={disabled} onClick={begin}>
                      {t('盲听对比')}
                      <ArrowRight />
                    </Button>
                  </div>
                  <div className="phrase-options">
                    <Select
                      aria-label={t('演奏处理')}
                      value={gesture}
                      onValueChange={(value) => {
                        setGesture(value as Gesture);
                        report('');
                      }}
                    >
                      {gestures.map((key) => (
                        <SelectOption key={key} value={key}>
                          {t(key)}
                        </SelectOption>
                      ))}
                    </Select>
                    <BarRange
                      range={{ first, last }}
                      count={count}
                      change={(r) => chooseRange(r.first, r.last)}
                    />
                  </div>
                  {saved && (
                    <p className="kept-version" role="status">
                      {saved}
                    </p>
                  )}
                </>
              )}
            </div>
          )
        )}
      </div>
    </section>
  );
}
