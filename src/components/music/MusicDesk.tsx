import { TransposeTools, type KeyProps, type Panel } from './TransposeTools';
import { keyLabel } from './keyLabels';
import { KeyName } from './KeySignature';
import { StandLink } from './StandLink';
import { useScoreArtwork } from '../repertoire/albumIndex';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Download, Expand, LoaderCircle, Music2, Pause, Piano, Play, Shrink } from 'lucide-react';
import { pianoPlayer } from '../../engine/instances';
import { measureGrid, type MeasureTime } from '../../engine/scoreStructure';
import { display, t } from '../../i18n';
import { fmtTime, useStudioStore } from '../../store/useStudioStore';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';
import { Slider } from '../ui/slider';
import { Vinyl } from '../records/Artwork';
import { PlaybackModeButton } from '../records/Listening';
import { FollowScorePanel } from '../FollowScorePanel';
import { HarmonyReadout, useHarmony } from '../HarmonyAnalysis';
import { atTime } from '../../engine/followScore';
import { formatTakeModelLabel, getRubatoStyle } from '../../engine/performance/rubatoStyles';
import { PlaybackKeyboard } from './PlaybackKeyboard';
import { useReaderFullscreen } from './useReaderFullscreen';
import type { useAlbumTracks } from './useAlbumTracks';

function InlineScoreTimeline() {
  const hasScore = useStudioStore((s) => Boolean(s.scoreMidi));
  const liveActive = useStudioStore((s) => s.liveActive);
  const seekTo = useStudioStore((s) => s.seekTo);
  const seekRef = useRef<HTMLInputElement>(null);
  const nowRef = useRef<HTMLSpanElement>(null);
  const endRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      const state = useStudioStore.getState();
      const cur = pianoPlayer.getCurrentTime();
      const dur = state.liveActive ? 0 : state.getActiveTrackData().duration;
      if (seekRef.current && !state.liveActive) {
        seekRef.current.max = String(dur || 100);
        seekRef.current.value = String(Math.min(cur, dur));
        seekRef.current.style.setProperty('--played', dur ? `${Math.min(100, (cur / dur) * 100)}%` : '0%');
      }
      if (nowRef.current) {
        const curText = fmtTime(cur);
        if (nowRef.current.textContent !== curText) nowRef.current.textContent = curText;
      }
      if (endRef.current) {
        const endText = state.liveActive ? '—' : fmtTime(dur);
        if (endRef.current.textContent !== endText) endRef.current.textContent = endText;
      }
      raf = requestAnimationFrame(sync);
    };
    raf = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="inline-timeline">
      <Slider
        ref={seekRef}
        aria-label={t('播放位置')}
        id="seekSlider"
        min={0}
        max={100}
        step={0.1}
        defaultValue={0}
        disabled={!hasScore || liveActive}
        onChange={(e) => seekTo(Number(e.target.value))}
      />
      <div className="inline-time-row">
        <span ref={nowRef} id="timeTxt">00:00</span>
        <span ref={endRef}>00:00</span>
      </div>
    </div>
  );
}

export function PieceHeading({ artwork, cover, artist, title, children }: {
  artwork: ReturnType<typeof useScoreArtwork>;
  cover: number;
  artist: ReactNode;
  title: string;
  children?: ReactNode;
}) {
  const parts = title.split(' · ').map((s) => s.trim()).filter(Boolean);
  const mainTitle = parts[0] ?? title;
  const subTitle = parts.slice(1).join(' · ');
  return <>
    <div className="piece-art">
      <Vinyl {...(artwork ?? { id: cover, subtitle: cover === 4 ? 'Piano music' : undefined })} />
    </div>
    <div className="piece-name">
      <p className="piece-byline">{artist}</p>
      <div className="piece-title-stack" title={title}>
        <h1>{mainTitle}</h1>
        {subTitle && <p className="piece-subtitle">{subTitle}</p>}
      </div>
      {children}
    </div>
  </>;
}

export function MusicDesk({
  title,
  scoreTitle,
  artist,
  album,
  queue,
  tracks,
  cover,
  actions,
  transpose,
  footer,
  studio = false,
}: {
  title: string;
  scoreTitle?: string;
  artist: ReactNode;
  album?: ReactNode;
  queue?: ReactNode;
  tracks?: ReturnType<typeof useAlbumTracks>;
  cover: number;
  transpose?: KeyProps;
  actions?: ReactNode;
  footer?: ReactNode;
  studio?: boolean;
}) {
  const [panel, showPanel] = useState<Panel>(transpose?.startOpen ? 'key' : null);
  const shift = transpose?.state.semitones ?? 0;
  const name = transpose && (shift || transpose.state.arrangement) ? keyLabel(transpose.state) : '';
  const midi = useStudioStore((s) => s.scoreMidi)!;
  const takes = useStudioStore((s) => s.takes);
  const active = useStudioStore((s) => s.activeTakeId);
  const take = takes.find((item) => item.id === active) ?? takes[0];
  const track = useStudioStore((s) => s.activeTrack);
  const pieceId = useStudioStore((s) => s.pieceId);
  const artwork = useScoreArtwork(pieceId);
  const playing = useStudioStore((s) => s.isPlaying);
  const busy = useStudioStore((s) => s.busy);
  const ready = useStudioStore((s) => s.pianoReady);
  const loading = useStudioStore((s) => s.pianoLoading);
  const status = useStudioStore((s) => s.pianoStatus);
  const data = useStudioStore.getState().getActiveTrackData();
  const { notes, duration } = data;
  // Archived takes also retain the original key releases in their MIDI events.
  const strikes = track === 'score' || !take?.midi
    ? notes
    : track === 'pianoflow_raw' ? take.midi.raw : take.midi.restored;
  const clock = track === 'final_restored' && take.scoreClock ? take.scoreClock : notes;
  const [showHarmony, setShowHarmony] = useState(false);
  const harmony = useHarmony(showHarmony);
  const [layout, printed] = useState<{ clock: typeof clock; bars: MeasureTime[] }>();
  const receive = useMemo(() => (bars: MeasureTime[]) => printed({ clock, bars }), [clock]);
  const bars = useMemo(
    () => measureGrid(midi, clock, duration, layout?.clock === clock ? layout.bars : undefined),
    [midi, clock, duration, layout],
  );
  const [position, move] = useState(0);
  const [isStart, atStart] = useState(true);
  const [showKeys, setShowKeys] = useState(true);
  const { expanded, toggle, trigger } = useReaderFullscreen();
  const reader = useRef<HTMLDivElement>(null);
  const disabled = busy || !ready;
  const playLabel = !ready ? t('准备音色…') : playing ? t('暂停') : isStart ? t('播放全曲') : t('继续听');
  const count = bars.length;
  const idx = Math.min(count - 1, Math.max(0, position));
  // Measure score reader offset on narrow viewports so the score fits cleanly.
  useLayoutEffect(() => {
    const element = reader.current;
    const desk = element?.parentElement;
    if (!element || !desk || studio || expanded) return;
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
  }, [studio, expanded, !!count, !!queue, ready]);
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
  function navigate(by: number) {
    // Another tap or a note seek can precede the next display refresh.
    const current = Math.max(0, atTime(bars, pianoPlayer.getCurrentTime()));
    const bar = bars[current + by];
    if (!bar) return;
    useStudioStore.getState().seekTo(bar.start);
    move(current + by);
    atStart(bar.start < 0.08);
  }
  if (!count) return <p role="alert">{t('这份乐谱没有可跟随的小节。')}</p>;
  return (
    <section className={'music-desk' + (transpose ? ' has-key-tools' : '') + (studio ? ' desk-studio' : '')}>
      {!studio && (
        <div className="piece-identity">
          <PieceHeading artwork={artwork} cover={cover} artist={<>{artist}{queue}</>} title={title}>
            <div className="piece-meta">
              <span>{fmtTime(duration)} · {t('{0} 小节', count)}</span>
              {transpose && (
                <Button variant="ghost" disabled={busy} className="key-badge" data-active={!!name}
                  onClick={() => showPanel('key')} aria-expanded={panel === 'key'} aria-haspopup="dialog"
                  aria-label={name ? t('移调，当前为 {0}', name) : t('移调')}>
                  <span className="key-badge-pill">
                    {name ? <KeyName text={name} /> : t('移调')}
                    <ChevronDown aria-hidden />
                  </span>
                </Button>
              )}
            </div>
          </PieceHeading>
          {(tracks?.playlistLink || album || tracks?.picker) && (
            <div className="piece-album">{tracks?.playlistLink ?? album}{tracks?.picker}</div>
          )}
          <InlineScoreTimeline />
          <div className="piece-play" data-album={!!tracks} role="group" aria-label={t('播放控制')}>
            <PlaybackModeButton />
            {tracks?.previous}
            <Button
              id="playBtn"
              className="piece-toggle"
              size="icon"
              disabled={disabled}
              aria-label={playLabel}
              aria-keyshortcuts="Space"
              title={`${playLabel} (Space)`}
              onClick={() => useStudioStore.getState().togglePlay()}
            >
              {!ready ? <LoaderCircle aria-hidden className="spin" /> :
                playing ? <Pause aria-hidden fill="currentColor" /> : <Play aria-hidden fill="currentColor" />}
            </Button>
            {tracks?.next}
            {actions}
          </div>
          {!ready && (
            <div className="desk-status muted" role="status">
              <span>{display(status)}</span>
              {!loading && (
                <Button
                  size="sm"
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
          <div className="piece-options" role="group" aria-label={t('演奏工具')}>
            <StandLink id={pieceId} mode="track" />
            {transpose ? <TransposeTools {...transpose} panel={panel} show={showPanel} disabled={busy} title={title} /> :
            <Button variant="ghost" onClick={() => useStudioStore.getState().downloadMidi()}>
              <Download aria-hidden />
              <span>{t('下载 MIDI')}</span>
            </Button>}
            {footer}
          </div>
        </div>
      )}
      <div className="desk-reader" ref={reader} data-expanded={expanded} data-keys={showKeys} data-playing={playing}>
        <div className="desk-header">
          {!studio && take.scoreBytes ? (
            <Select
              id="listeningVersion"
              aria-label={t('演奏版本')}
              size="sm"
              disabled={busy}
              wrapperClassName="max-w-full"
              value={track === 'score' ? 'score' : take.model}
              onValueChange={value => useStudioStore.getState().selectTrack(
                value === 'score' ? 'score' : 'final_restored',
              )}
            >
              <SelectOption value={take.model}>
                {take.model === 'rubato'
                  ? t(getRubatoStyle(take.rubatoStyleId).shortKey)
                  : formatTakeModelLabel(take.model, take.rubatoStyleId, t)}
              </SelectOption>
              <SelectOption value="score">{t('原谱演奏')}</SelectOption>
            </Select>
          ) : <h2>{t('跟着谱子听')}</h2>}
          <div className="page-turn">
            <Button
              size="icon"
              variant="ghost"
              disabled={idx <= 0}
              aria-label={t('上一小节')}
              onClick={() => navigate(-1)}
            >
              <ChevronLeft />
            </Button>
            <span>
              <b>{idx + 1}</b> / {count}
            </span>
            <Button
              size="icon"
              variant="ghost"
              disabled={idx >= count - 1}
              aria-label={t('下一小节')}
              onClick={() => navigate(1)}
            >
              <ChevronRight />
            </Button>
          </div>
          <div className="desk-tools">
            <Button
              className="desk-harmony"
              size="sm"
              variant="ghost"
              aria-label={t('和声')}
              aria-pressed={showHarmony}
              title={showHarmony ? t('隐藏和声') : t('显示和声')}
              onClick={() => setShowHarmony(!showHarmony)}
            >
              <Music2 /><span>{t('和声')}</span>
            </Button>
            <Button className="desk-keys" size="sm" variant="ghost" aria-label={t('琴键')}
              aria-pressed={showKeys} title={showKeys ? t('隐藏琴键') : t('显示琴键')}
              onClick={() => setShowKeys(!showKeys)}>
              <Piano /><span>{t('琴键')}</span>
            </Button>
            <Button className="desk-expand" ref={trigger} size="icon" variant="ghost"
              aria-label={expanded ? t('退出全屏') : t('全屏看谱')}
              title={expanded ? t('退出全屏') : t('全屏看谱')} onClick={toggle}>
              {expanded ? <Shrink /> : <Expand />}
            </Button>
          </div>
        </div>
        {showHarmony && (
          <div className="desk-harmony-bar">
            <HarmonyReadout harmony={harmony} degrees={false} />
          </div>
        )}
        <div className="score-stage">
          <div className="score-book">
            <div className="score-binding" aria-hidden="true" />
            <div className="score-ribbon" aria-hidden="true" />
            <div className="score-book-heading" aria-hidden="true">
              <span className="score-book-caption">
                <span className="score-book-title">{scoreTitle || title}</span>
                {name && (
                  <span className="score-book-key">
                    <KeyName text={name} />
                  </span>
                )}
              </span>
            </div>
            <div>
              <FollowScorePanel harmony={harmony} degrees={false} onTimeline={receive} />
            </div>
          </div>
          {showKeys && <PlaybackKeyboard midi={midi} notes={strikes} />}
        </div>
      </div>
    </section>
  );
}
