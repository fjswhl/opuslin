import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowLeft, ArrowUp, ChevronLeft, ChevronRight, Headphones, Maximize, Minimize, X, ZoomIn, ZoomOut } from 'lucide-react';
import { compactScore, watchScoreWidth } from '../../engine/sheetLayout';
import { useStudioStore } from '../../store/useStudioStore';
import { t } from '../../i18n';
import { Button } from '../ui/button';
import { SystemImages } from '../FollowScorePanel';
import { fitBook, openBook, positionKey, type Book, type StandRequest } from './standBook';
import { useReaderFullscreen } from './useReaderFullscreen';
import './stand.css';

type Props = {
  request: StandRequest;
  direct: boolean;
  close: () => void;
  listenFrom: (id: string, time: number) => void;
};

function useWakeLock() {
  useEffect(() => {
    if (!navigator.wakeLock) return;
    let lock: WakeLockSentinel | undefined;
    let canceled = false;
    async function acquire() {
      if (document.hidden || (lock && !lock.released)) return;
      try {
        const acquired = await navigator.wakeLock.request('screen');
        if (canceled) void acquired.release();
        else lock = acquired;
      } catch { /* Battery, permissions and the platform can deny a screen lock. */ }
    }
    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      canceled = true;
      document.removeEventListener('visibilitychange', acquire);
      void lock?.release();
    };
  }, []);
}

export default function Stand(props: Props) {
  const { request, direct, close } = props;
  const root = useRef<HTMLDivElement>(null);
  const narrow = useSyncExternalStore(watchScoreWidth, compactScore);
  const [large, zoom] = useState(() => initialFlag('opuslin.stand.large', false));
  const compact = narrow || large;
  const [book, setBook] = useState<Book>();
  const [attempt, retry] = useState(0);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => setFailed(true), []);
  useWakeLock();
  useLayoutEffect(() => {
    root.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const {signal} = controller;
    setFailed(false);
    openBook(request, direct, compact, signal).then(result => {
      if (!signal.aborted) setBook(result);
    }).catch(() => { if (!signal.aborted) fail(); });
    return () => controller.abort();
  }, [request, direct, compact, attempt, fail]);
  return <div ref={root} className="stand" role="dialog" aria-modal="true" aria-label={t('谱架')} tabIndex={-1}
    onKeyDown={event => {
      if (event.key === 'Escape' && !event.defaultPrevented && !root.current?.querySelector('[data-quiet=true]')) close();
    }}>
    {book && !failed ? <Reader {...props} book={book} fail={fail} large={large} zoom={zoom}/> :
      <div className="stand-status">
        <p role={failed ? 'alert' : 'status'}>{!failed ? t('正在打开谱架…') :
          !request.id && direct ? t('请从原来的演奏重新打开谱架。') :
          navigator.onLine ? t('这份谱暂时无法打开。') : t('本机尚未缓存这份乐谱，请联网打开一次。')}</p>
        <Button variant="outline" onClick={close}><ArrowLeft aria-hidden/>{t('返回')}</Button>
        {failed && (request.id || !direct) && <Button onClick={() => retry(n => n + 1)}>{t('重试')}</Button>}
      </div>}
  </div>;
}

function initialFlag(key: string, defaultValue: boolean) {
  try { return (localStorage.getItem(key) ?? String(defaultValue)) === 'true'; }
  catch { return defaultValue; }
}

type Measure = Book['score']['measures'][number];

type ReaderProps = Props & {
  book: Book;
  fail: () => void;
  large: boolean;
  zoom: (large: boolean) => void;
};

function Reader({ request, book, direct, close, listenFrom, fail, large, zoom }: ReaderProps) {
  const { title, credit, rows, score, pausedBar } = book;
  const [half, split] = useState(() => initialFlag('opuslin.stand.half', true));
  const [picking, pick] = useState(false);
  const [marker, mark] = useState({ bar: book.anchor, preview: false });
  const { expanded, toggle, trigger } = useReaderFullscreen();
  const rack = useRef<HTMLDivElement>(null);
  const [size, resize] = useState({ width: 0, height: 0 });
  const ready = useStudioStore(s => request.mode !== 'track' || direct || s.pianoReady);
  const spread = !large && size.width > size.height * 1.42 && size.height >= 395;
  useLayoutEffect(() => {
    const el = rack.current!;
    const observer = new ResizeObserver(([entry]) => {
      const {width, height} = entry.contentRect;
      resize({ width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const { count, groups } = useMemo(
    () => fitBook(rows, size.width, size.height, spread, large),
    [rows, size, spread, large],
  );
  const row = score.measures.find(m => m.number === marker.bar)?.row ?? 0;
  const block = Math.floor(row / count);
  const base = block - block % 2;
  const preview = half && marker.preview && block % 2 === 1 && base + 2 < groups.length;
  const first = preview ? base + 2 : base;
  const second = base + 1;
  const page = base / 2 + 1;
  const total = Math.ceil(groups.length / 2);
  const atStart = !preview && base === 0;
  const atEnd = page === total;
  // Keep just the outgoing paper mounted. The new position takes effect
  // immediately, even when a pedal sends a second turn before the first lands.
  const [outgoing, leave] = useState<{
    first: number; second: number; preview: boolean; direction: number;
    groups: typeof groups; half: boolean; picking: boolean;
  }>();
  const flip = outgoing?.groups === groups && outgoing.half === half && outgoing.picking === picking ? outgoing : undefined;
  useLayoutEffect(() => {
    if (!outgoing) return;
    if (!flip) { leave(undefined); return; }
    const animations = rack.current!.getAnimations({subtree:true}).filter(a =>
      a instanceof CSSAnimation && a.animationName === 'stand-fold');
    let active = true;
    void Promise.allSettled(animations.map(a => a.finished)).then(() => {
      if (active) leave(undefined);
    });
    return () => { active = false; };
  }, [flip, outgoing]);

  useEffect(() => {
    try {
      localStorage.setItem('opuslin.stand.half', String(half));
      localStorage.setItem('opuslin.stand.large', String(large));
      if (request.id) localStorage.setItem(positionKey(request.id), String(marker.bar));
    } catch { /* Reading also works when storage is disabled. */ }
  }, [marker.bar, request.id, large, half]);

  function turn(direction: number) {
    const step = base + Number(preview) + direction * (half ? 1 : 2);
    if (step < 0 || step > (total - 1) * 2) return;
    const bar = groups[step]?.first;
    if (bar === undefined) return;
    leave(!flip && rack.current?.getAnimations && matchMedia('(prefers-reduced-motion: no-preference)').matches
      ? { first, second, preview, direction, groups, half, picking } : undefined);
    mark({ bar, preview: step % 2 === 1 });
  }
  function jump(last: boolean) {
    leave(undefined);
    const bar = groups[last ? (total - 1) * 2 : 0]?.first;
    if (bar !== undefined) mark({ bar, preview: false });
  }
  function play(measure: Measure) {
    const time = book.times.get(measure);
    if (!time) return;
    mark({ bar: measure.number, preview: false });
    if (!book.play) {
      listenFrom(request.id, time.scoreStart);
      return;
    }
    book.play(time.start);
    if (direct) location.replace('#listen');
    else close();
  }

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      if (e.key === 'Escape' && picking) {
        e.preventDefault();
        pick(false);
        return;
      }
      if (e.code === 'Space' && (e.target as Element)?.closest('button')) return;
      const next = ['PageDown', 'ArrowRight', 'ArrowDown', ' '].includes(e.key);
      const prev = ['PageUp', 'ArrowLeft', 'ArrowUp'].includes(e.key);
      if (!next && !prev && !['Home','End','f','F'].includes(e.key)) return;
      e.preventDefault();
      if (e.repeat) return;
      if (next || prev) turn(next ? 1 : -1);
      else if (e.key === 'Home' || e.key === 'End') jump(e.key === 'End');
      else if (!picking) toggle();
    }
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });
  const down = useRef<{x:number; y:number} | null>(null);
  const nextLabel = atEnd ? t('最后一页') : !half ? t('下一页') :
    spread ? preview ? t('再翻右页') : t('先翻左页') : preview ? t('再翻下半页') : t('先翻上半页');
  const hint = preview ? (spread ? t('右页弹完，接左页') : t('下半页弹完，接上半页')) : t('点两侧翻谱，点中间全屏');
  function panel(index: number, future: boolean) {
    const group = groups[index];
    if (!group) return <section key="end" className="stand-end">{t('曲终')}</section>;
    const { first: start, last, lines, lineWidth } = group;
    return <section key={index} className="stand-part" data-next={future} data-first={start}
      aria-label={t('第 {0}–{1} 小节', start, last)}>
      <div className="stand-index score-book-heading">{future && <strong>{t('下一段')}</strong>}<span className="score-book-title">{start}{last !== start && '–'+last}</span></div>
      <div className="stand-lines">
        {lines.map(line => {
          const { row, measures } = line;
          const width = row.right - row.left + 4;
          const height = row.bottom - row.top + 1.4;
          return <div className="stand-system" key={line.index} data-row={line.index}
            style={{ width: lineWidth, height: lineWidth * line.ratio }}>
            <svg viewBox={[row.left-3, row.top-.7, width, height].join(' ')}
              role="img" aria-label={t('第 {0} 行钢琴谱',line.index+1)}>
              <SystemImages row={row} page={book.pages[row.page]} pageBox={score.pages[row.page].box} book fail={fail}/>
            </svg>
            {!picking && pausedBar?.row === line.index && <span className="stand-cue" role="img"
              data-bar={pausedBar.number} aria-label={t('暂停在第 {0} 小节', pausedBar.number)}
              title={t('暂停在第 {0} 小节', pausedBar.number)}
              style={{left: (pausedBar.left - row.left + 3) / width * 100 + '%'}}/>}
            {picking && measures.map((measure,i) => <Button variant="ghost" className="stand-pick" key={i}
              style={{left: (measure.left-row.left+3)/width*100+'%', width:(measure.right-measure.left)/width*100+'%'}}
              aria-label={t('从第 {0} 小节试听', measure.number)}
              disabled={!book.times.has(measure)} onClick={() => play(measure)}>
              <span>{measure.number}</span>
            </Button>)}
          </div>;
        })}
      </div>
    </section>;
  }

  function leaf(index: number, side: 'left' | 'right' | 'top' | 'bottom' | 'whole', old = false) {
    const leading = side !== 'right' && side !== 'bottom';
    const changed = flip && (side === 'whole' || (leading ? flip.first !== first : flip.second !== second));
    if (old && !changed) return null;
    // A right-hand leaf lifts on advance and lands on rewind. On the other
    // side of the rings its reverse face follows the complementary path.
    const lifts = flip && (flip.direction > 0) !== (side === 'left');
    const phase = !changed ? undefined : lifts ? old ? 'lift' : 'reveal' : old ? 'cover' : 'land';
    return <div className="stand-leaf" key={index} data-side={side} data-phase={phase} inert={old}>
      {panel(index, leading && (old ? flip!.preview : preview))}
      {side === 'whole' && panel(index + 1, false)}
    </div>;
  }
  function leaves(position: {first:number; second:number}, old = false) {
    if (!spread && !half) return [leaf(position.first, 'whole', old)];
    return [leaf(position.first, spread ? 'left' : 'top', old), leaf(position.second, spread ? 'right' : 'bottom', old)];
  }

  return <div className="stand-page" data-quiet={expanded} data-picking={picking}>
    <header>
      <Button variant="ghost" size="icon" onClick={close} aria-label={t('退出谱架')} title={t('退出谱架')}>
        <ArrowLeft aria-hidden/>
      </Button>
      <img className="stand-signature" src="/icons/opuslin-signature.svg" alt="Opuslin"/>
      <div className="stand-title">
        <h1 title={title}>{title}</h1>
        <p title={credit}>{credit}</p>
      </div>
      <div className="stand-controls">
        <div role="group" className="stand-switch" aria-label={t('翻谱方式')}>
          <Button variant="toggle" aria-pressed={!half} onClick={() => {split(false); mark({bar:marker.bar, preview:false});}}>{t('整页')}</Button>
          <Button variant="toggle" aria-pressed={half} onClick={() => split(true)}>{t('半页')}</Button>
        </div>
        <Button size="icon" variant="ghost" aria-label={t('放大谱面')} aria-pressed={large}
          title={large ? t('恢复标准谱面') : t('放大谱面')} onClick={() => zoom(!large)}>
          {large ? <ZoomOut aria-hidden/> : <ZoomIn aria-hidden/>}
        </Button>
        <Button ref={trigger} size="icon" variant="ghost" className="stand-expand"
          aria-label={expanded ? t('退出全屏') : t('全屏看谱')} title={expanded ? t('退出全屏') : t('全屏看谱')}
          onClick={() => { pick(false); toggle(); }}>
          {expanded ? <Minimize aria-hidden/> : <Maximize aria-hidden/>}
        </Button>
      </div>
    </header>
    <div ref={rack} className="stand-rack score-book" data-spread={spread} data-paired={spread && !half}
      onPointerDown={e => { down.current = e.isPrimary && !picking ? {x:e.clientX,y:e.clientY} : null; }}
      onPointerCancel={() => {down.current = null;}}
      onPointerUp={e => {
        const p = down.current;
        down.current = null;
        if (!p || e.button !== 0 || Math.hypot(p.x-e.clientX,p.y-e.clientY)>14 ||
          (window.visualViewport?.scale ?? 1)>1.02) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = (p.x - rect.left) / rect.width;
        if (x < .29) turn(-1);
        else if (x > .71) turn(1);
        else toggle();
      }}>
      <div className="score-binding" aria-hidden="true" />
      <div className="score-ribbon" aria-hidden="true" />
      {size.width > 0 && [...leaves({first,second}), ...flip ? leaves(flip, true) : []]}
      {preview && !spread && <div className="stand-bridge" aria-hidden><ArrowUp/></div>}
    </div>
    <footer>
      <Button variant="ghost" className="stand-back" aria-label={t('往前翻')} disabled={atStart} onClick={() => turn(-1)}>
        <ChevronLeft aria-hidden/><span>{t('往前')}</span>
      </Button>
      <div className="stand-progress" role="status" aria-live="polite">
        <b>{page} / {total}</b>
        <span>{picking ? t('点选想听的小节') : hint}</span>
      </div>
      <Button variant="ghost" className="stand-listen" aria-pressed={picking}
        title={ready ? t('选小节试听') : t('准备音色…')} disabled={!ready || !book.times.size}
        aria-label={picking ? t('取消试听选择') : t('选小节试听')} onClick={() => pick(!picking)}>
        {picking ? <X aria-hidden/> : <Headphones aria-hidden/>}<span>{picking ? t('取消') : t('选小节试听')}</span>
      </Button>
      <Button variant="ghost" className="stand-next" aria-label={t('往后翻')} disabled={atEnd} onClick={() => turn(1)}>
        <span>{nextLabel}</span><ChevronRight aria-hidden/>
      </Button>
    </footer>
  </div>;
}
