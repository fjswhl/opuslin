import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Hand, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { Select, SelectOption } from '../ui/select';
import { Keyboard, keyboardLayout, type KeyboardLayout } from '../music/PlaybackKeyboard';
import { loadScoreClock } from '../records/RecordSheet';
import { useHarmony } from '../HarmonyAnalysis';
import { FollowScorePanel } from '../FollowScorePanel';
import type { Recording } from '../ScoreNoteSeek';
import { getLocale, t } from '../../i18n';
import { fmtTime } from '../../store/useStudioStore';
import durations from '../../assets/records/full/durations.json';
import elise from '../../assets/hands/durations.json';
import eliseSync from '../../assets/hands/beethoven_fur_elise.sync.bin?url';
import bachAudio from '../../assets/records/full/bach_wtc1_prelude1.mp3?url&no-inline';
import chopinAudio from '../../assets/records/full/chopin_op9_2.mp3?url&no-inline';
import eliseAudio from '../../assets/hands/beethoven_fur_elise.mp3?url&no-inline';
import { keyDepth, keyWidth, plan, type Part } from './fingering';
import { createStage, loadHand } from './rig';
import './hands.css';

const pieces = [
  { id: 'bach', title: 'C 大调前奏曲', by: 'J. S. Bach · BWV 846',
    score: 'bach_wtc1_prelude1', duration: durations.bach_wtc1_prelude1, audio: bachAudio },
  { id: 'elise', title: '致爱丽丝', by: 'L. van Beethoven · WoO 59',
    score: 'beethoven_fur_elise', duration: elise.beethoven_fur_elise, audio: eliseAudio },
  { id: 'chopin', title: '降 E 大调夜曲', by: 'F. Chopin · Op. 9 No. 2',
    score: 'chopin_op9_2', duration: durations.chopin_op9_2, audio: chopinAudio },
] as const;

type Piece = (typeof pieces)[number];
type Performance = {
  recording: Recording;
  layout: KeyboardLayout;
  parts: Part[];
};

function Instrument({ performance, zoom, opacity }: { performance: Performance; zoom: boolean; opacity: number }) {
  const { recording, layout, parts } = performance;
  const canvas = useRef<HTMLCanvasElement>(null);
  const plane = useRef<HTMLDivElement>(null);
  const [failure, setFailure] = useState(false);
  const whites = 100 / layout.width;

  useEffect(() => {
    const surface = canvas.current!, bed = plane.current!;
    const controller = new AbortController();
    const { signal } = controller;
    let stage: ReturnType<typeof createStage> | undefined;
    let frame = 0, last = -1;
    const viewport = bed.parentElement!;
    let width = 0, available = 0;
    function measure() {
      width = bed.clientWidth;
      available = viewport.clientWidth - 2 * bed.offsetLeft;
      stage?.resize();
      last = -1;
    }
    const resize = new ResizeObserver(measure);
    function tick() {
      const now = recording.time();
      if (stage && width > 0 && last !== now) {
        const { center, span } = stage.draw(now);
        const visible = Math.min(width, available / span);
        const offset = Math.min(Math.max(0, visible * center - available / 2), Math.max(0, visible - available));
        bed.style.transform = width <= available ? '' : 'translateX(' + (-offset) + 'px) scale(' + visible / width + ')';
        last = now;
      }
      frame = requestAnimationFrame(tick);
    }
    loadHand(signal).then(template => {
      if (signal.aborted) return;
      stage = createStage(surface, template, parts, whites);
      measure();
      resize.observe(surface);
      resize.observe(viewport);
      surface.addEventListener('webglcontextrestored', () => { last = -1; }, { signal });
      tick();
    }).catch(() => { if (!signal.aborted) setFailure(true); });
    return () => {
      controller.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
      stage?.dispose();
    };
  }, [parts, recording, whites]);

  return <>
    <div className="hands-window" data-zoom={zoom && !failure} style={{
      '--keys': whites, '--depth': keyDepth / keyWidth, '--opacity': opacity / 100,
    } as CSSProperties}>
      <div className="hands-plane" ref={plane}>
        <Keyboard layout={layout} clock={recording.time} />
        <canvas ref={canvas} aria-hidden="true" />
      </div>
    </div>
    {failure && <p role="alert">{t('无法显示 3D 双手，仍可播放和查看琴键。')}</p>}
  </>;
}

export default function Hands() {
  const [piece, select] = useState<Piece>(() =>
    pieces.find(p => p.id === new URLSearchParams(location.search).get('hands')) ?? pieces[0]);
  const [zoom, setZoom] = useState(() => matchMedia('(max-width: 620px)').matches);
  const [opacity, setOpacity] = useState(100);
  const [speed, setSpeed] = useState(1);
  const [attempt, retry] = useState(0);
  const [performance, ready] = useState<Performance>();
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  const [position, setPosition] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const harmony = useHarmony(false);

  useEffect(() => {
    document.documentElement.lang = getLocale();
    document.title = t('双手演奏') + ' · Opuslin';
    const player = audio.current!;
    const controller = new AbortController();
    const { signal } = controller;
    player.src = piece.audio;
    setPlaying(false);
    setError(false);
    setPosition(0);
    ready(undefined);
    loadScoreClock(piece.score, signal, piece.id === 'elise' ? eliseSync : undefined).then(score => {
      if (signal.aborted) return;
      const layout = keyboardLayout(score.midi, score.notes);
      const recording = { ...score, duration: piece.duration, time: () => player.currentTime,
        seek: (time: number) => { player.currentTime = time; setPosition(time); } };
      ready({ recording, layout, parts: [plan(layout, 'left'), plan(layout, 'right')] });
    }).catch(() => { if (!signal.aborted) setError(true); });
    return () => {
      controller.abort();
      player.pause();
      player.removeAttribute('src');
      player.load();
    };
  }, [piece, attempt]);

  useEffect(() => {
    audio.current!.defaultPlaybackRate = speed;
    audio.current!.playbackRate = speed;
  }, [speed, piece, attempt]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setPosition(audio.current!.currentTime), 80);
    return () => clearInterval(timer);
  }, [playing]);
  function toggle() {
    const player = audio.current!;
    if (!player.paused) player.pause();
    else void player.play().catch(e => { if (e.name !== 'AbortError') setError(true); });
  }

  const elapsed = Math.min(piece.duration, position);
  const label = zoom ? t('完整键盘') : t('放大手位');
  const active = !!performance && !error;
  return <main className="hands-study">
    <audio ref={audio} preload="auto" onPlay={() => setPlaying(true)}
      onPause={e => { setPlaying(false); setPosition(e.currentTarget.currentTime); }}
      onSeeked={e => setPosition(e.currentTarget.currentTime)} onError={() => setError(true)} />
    <header className="hands-header">
      <div><a href="/"><img src="/icons/opuslin-signature.svg" alt="Opuslin" /></a><h1>{t('双手演奏')}</h1></div>
      <Select value={piece.id} aria-label={t('选择曲目')} onValueChange={id => {
        if (piece.id === id) return;
        history.replaceState(null, '', '?hands=' + id);
        ready(undefined);
        select(pieces.find(p => p.id === id)!);
      }}>
        {pieces.map(p => <SelectOption value={p.id} key={p.id}>{t(p.title)}</SelectOption>)}
      </Select>
      <Button variant="ghost" onClick={() => setZoom(!zoom)} aria-pressed={zoom} aria-label={label}>
        {zoom ? <ZoomOut /> : <ZoomIn />}<span>{label}</span>
      </Button>
    </header>
    <div className="desk-reader" data-playing={playing} data-close={zoom}
      onFocusCapture={e => { if (e.target.matches('[data-pitch]')) setZoom(false); }}>
      <div className="score-book">
        <div className="score-binding" aria-hidden="true" />
        <div className="score-ribbon" aria-hidden="true" />
        <div className="score-book-heading">{piece.by}</div>
        {error ? <div className="hands-message" role="alert">
          {t('此页面暂时无法打开。')}
          <Button variant="outline" onClick={() => retry(n => n + 1)}>{t('重试')}</Button>
        </div> : performance ? <FollowScorePanel oneSystem recording={performance.recording}
          playing={playing} harmony={harmony} degrees={false} />
          : <div className="hands-message" role="status">{t('正在准备随奏谱…')}</div>}
      </div>
      {performance && <Instrument performance={performance} zoom={zoom} opacity={opacity} />}
    </div>
    <div className="hands-controls">
      <Button variant="ghost" size="icon" aria-label={t('从头听')} disabled={!active}
        onClick={() => performance?.recording.seek(0)}><RotateCcw /></Button>
      <Button className="hands-play" aria-label={playing ? t('暂停') : t('播放')} disabled={!active}
        onClick={toggle}>{playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</Button>
      <div className="hands-progress">
        <span>{fmtTime(elapsed)}</span>
        <Slider min={0} max={piece.duration} step=".01" value={elapsed} disabled={!active}
          aria-label={t('播放进度')} aria-valuetext={fmtTime(elapsed)}
          style={{ '--value': elapsed / piece.duration * 100 + '%' } as CSSProperties}
          onChange={e => performance?.recording.seek(e.target.valueAsNumber)} />
        <span>{fmtTime(piece.duration)}</span>
      </div>
      <Select aria-label={t('播放速度')} value={speed} onValueChange={v => setSpeed(Number(v))}>
        {[.5, .75, 1, 1.25].map(s => <SelectOption key={s} value={s}>{s}×</SelectOption>)}
      </Select>
      <label className="hands-opacity">
        <Hand aria-hidden="true" />
        <Slider aria-label={t('双手不透明度')} min={0} max={100} step={5} value={opacity}
          aria-valuetext={opacity + '%'} onChange={e => setOpacity(e.target.valueAsNumber)}
          style={{ '--value': opacity + '%' } as CSSProperties}/>
        <span>{opacity}%</span>
      </label>
    </div>
    <footer><span>{t('左手')}</span><span>{t('右手')}</span>{t('指法由程序模拟，仅供参考。')}
      <a href="/licenses/" target="_blank" rel="noreferrer">{t('来源与许可')}</a>
    </footer>
  </main>;
}
