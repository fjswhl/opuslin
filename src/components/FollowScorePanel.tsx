import { Button } from './ui/button';
import { useScoreRangeSelection } from './scoreRangeSelection';
import { useScoreTimeline, ScoreNoteTargets, type Recording } from './ScoreNoteSeek';
import { HarmonyLabels, useHarmonyLayout, type Harmony } from './HarmonyAnalysis';
import { t } from '../i18n';
import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { compactScore, singleSystemScore, watchScoreHeight, watchScoreWidth } from '../engine/sheetLayout';
import { animateCursor, cursorPaths } from '../engine/scoreCursor';
import { atTime, followTimeline, readFollowScore, rowDrawings, type FollowScore } from '../engine/followScore';
import { pianoPlayer } from '../engine/instances';
import { useStudioStore } from '../store/useStudioStore';

type HarmonyProps = { harmony: Harmony; degrees: boolean;
  recording?: Recording;
  playing?: boolean;
  onTimeline?: (timeline:ReturnType<typeof followTimeline>)=>void;
};
type Bar = ReturnType<typeof followTimeline>[number]['bar'];
type RowImage = { original: string; highlighted: string; box: number[]; onError: () => void };

type SystemRow = FollowScore['rows'][number];
type Cue = ReturnType<typeof followTimeline>[number]['cues'][number];

// A keyed system stays mounted when the preview becomes the current line.
// Keep both layers for that line only, even during rests between its notes,
// and drive the active highlight clip rect directly via DOM refs to avoid
// per-note React re-renders and image remounts on fast passages.
export const SystemImages = memo(function SystemImages({ row, page, pageBox, book, cue, active, highlightRectRef, highlightGroupRef, fail }: {
  row: SystemRow; page: string; pageBox: number[]; book: boolean; cue?: Cue; active?: boolean;
  highlightRectRef?: (el: SVGRectElement | null) => void;
  highlightGroupRef?: (el: SVGGElement | null) => void;
  fail: () => void;
}) {
  const clipId = useId();
  const [image, setImage] = useState<RowImage>();
  useLayoutEffect(() => {
    let mounted = true;
    const urls: string[] = [];
    const imageUrl = (parts: string[]) => {
      const url = URL.createObjectURL(new Blob(parts, { type: 'image/svg+xml' }));
      urls.push(url);
      return url;
    };
    // Isolate imported SVGs as images, repainting only the original noteheads.
    const treble = book ? '#bf4923' : '#874bb5';
    const bass = book ? '#a5681d' : '#176cc0';
    const ink = '<style>path,line,rect,text,polygon,polyline,ellipse,circle,use{visibility:hidden}' +
      `[data-onset] path,.vf-notehead,.vf-notehead path{visibility:visible;fill:${treble}!important;color:${treble}!important}` +
      `[data-onset][data-bass] path,[data-bass] .vf-notehead,[data-bass] .vf-notehead path{fill:${bass}!important;color:${bass}!important}</style>`;
    function show(source: string, box: number[], onError: () => void) {
      const end = source.lastIndexOf('</svg>');
      setImage({ box, onError, original: imageUrl([source]), highlighted: imageUrl([source.slice(0,end), ink, source.slice(end)]) });
    }
    // If decoding a fragment fails, clip the original page to the same viewport.
    let fallback = false;
    function fullPage() {
      if (!mounted || fallback) return;
      fallback = true;
      show(page.replace(/<\/svg>\s*$/,
        '<style>.osmd-title,.osmd-subtitle,.osmd-composer,.osmd-lyricist,.osmd-copyright{display:none}</style></svg>'),
        pageBox, () => { if (mounted) fail(); });
    }
    const drawing = rowDrawings.get(row);
    if (drawing) {
      const box = [row.left - 3, row.top - .7, row.right - row.left + 4, row.bottom - row.top + 1.4];
      show(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${box.join(' ')}"><style>tspan{white-space:pre}</style>${drawing}</svg>`, box, fullPage);
    } else fullPage();
    return () => {
      mounted = false;
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [row, page, pageBox, book, fail]);
  if (!image) return null;
  const width = row.right - row.left + 4, height = row.bottom - row.top;
  const [x, y, w, h] = image.box;
  const hasCue = Boolean(cue && cue.right > cue.left);
  return <>
    <svg x={row.left-3} y={row.top-0.7} width={width} height={height+1.4}
      viewBox={`${row.left-3} ${row.top-0.7} ${width} ${height+1.4}`} overflow="hidden">
      <image href={image.original} onError={image.onError} x={x} y={y} width={w} height={h} />
    </svg>
    {(active || hasCue) && (
      <g
        ref={active ? highlightGroupRef : undefined}
        className="follow-note"
        data-onset={hasCue ? cue!.moment : undefined}
        aria-hidden="true"
        pointerEvents="none"
      >
        <defs>
          <clipPath id={clipId}>
            <rect
              ref={active ? highlightRectRef : undefined}
              x={hasCue ? cue!.left : row.left}
              y={row.top}
              width={hasCue ? cue!.right - cue!.left : 0}
              height={height}
            />
          </clipPath>
        </defs>
        <image href={image.highlighted} onError={image.onError} x={x} y={y} width={w} height={h}
          clipPath={`url(#${clipId})`} />
      </g>
    )}
  </>;
});

function ScoreWindow({ score, sources, fail, harmony, degrees, onTimeline, recording, playing }: { score: FollowScore; sources: string[]; fail: () => void } & HarmonyProps) {
  const book = !!(recording || onTimeline);
  const labels = useHarmonyLayout(score, harmony);
  const isPlaying = useStudioStore(s => playing ?? s.isPlaying);
  const track = useStudioStore(s => recording ? 'final_restored' : s.activeTrack);
  const liveStatus = useStudioStore(s => !recording && s.liveActive ? s.liveStatus : null);
  const playback = useScoreTimeline(score, recording);
  const { timeline } = playback;
  useEffect(()=>{ if (timeline.length) onTimeline?.(timeline) },[timeline,onTimeline]);
  // Red pencil: bars where the AI pianist noticeably slows down or presses on against the score.
  const pencil = useMemo(() => {
    const marks = new Map<string, [Bar, string][]>();
    if (track === 'score' || liveStatus !== null || timeline.length < 2) return marks;
    // Compare complete downbeat intervals only. Neither the player's lead-in
    // nor the final decay is part of the tempo. Don't trim a written pickup rest.
    const opening = timeline[0], last = timeline[timeline.length - 1];
    const cue = opening.cues[0];
    const first = cue?.moment === opening.bar.moment && !opening.bar.anchors?.[0]?.rest ? 0 : 1;
    const start = first ? timeline[1].start : cue.start;
    if (last.start <= start) return marks;
    const pace = (last.scoreStart - timeline[first].scoreStart) / (last.start - start);
    for (let i = first; i < timeline.length - 1; i++) {
      const { bar, pass, scoreStart, scoreEnd, start: downbeat, end } = timeline[i];
      const duration = end - (i === first ? start : downbeat);
      if (duration <= 0 || scoreEnd <= scoreStart || !pace) continue;
      const ratio = (scoreEnd - scoreStart) / duration / pace;
      const change = Math.round((ratio - 1) * 100);
      if (Math.abs(change) < 15) continue;
      const key = `${bar.row}/${pass}`;
      if (!marks.has(key)) marks.set(key, []);
      marks.get(key)!.push([bar, change < 0 ? `rit. ${change}%` : `accel. +${change}%`]);
    }
    return marks;
  }, [timeline, track, liveStatus]);
  // Keep the keyboard still on page turns. Share this height between the two
  // systems in proportion to their drawings so both staves have the same scale.
  const slotHeight = useMemo(() => {
    if (!book) return;
    const ratio = score.rows.reduce((max, row) =>
      Math.max(max, (row.bottom - row.top + 1.4) / (row.right - row.left + 4)), 0);
    return `min(${ratio * 100}cqw, var(--row-limit))`;
  }, [score, book]);
  const [barPos, setBarPos] = useState(0);
  const shortLandscape = useSyncExternalStore(watchScoreHeight, singleSystemScore);
  const canRegenerate = useStudioStore(s => !recording && !s.liveActive && s.activeTrack !== 'score' &&
    !!s.takes.find(take => take.id === s.activeTakeId && take.model === 'pianoflow')?.perfState);
  const singleRow = book && !canRegenerate && shortLandscape;
  const busy = useStudioStore(s => s.busy);
  const index = timeline[barPos] ? barPos : 0;
  const selection = useScoreRangeSelection(canRegenerate && !busy, index);
  const system = useRef<SVGSVGElement>(null);
  const cursor = useRef<SVGSVGElement>(null);
  const highlightRect = useRef<SVGRectElement | null>(null);
  const highlightGroup = useRef<SVGGElement | null>(null);
  const activeCueRef = useRef<{ row: number; pass: number; cue?: Cue }>({ row: -1, pass: -1 });
  const mountedRowRef = useRef<{ row: number; pass: number }>({ row: -1, pass: -1 });
  const lastHighlightKey = useRef('');
  const paths = useMemo(() => cursorPaths(timeline), [timeline]);
  const path = paths[index];
  const mountedEntry = timeline[index];
  mountedRowRef.current = mountedEntry ? { row: mountedEntry.bar.row, pass: mountedEntry.pass } : { row: -1, pass: -1 };

  const paintHighlight = useCallback((force = false) => {
    const rect = highlightRect.current;
    const group = highlightGroup.current;
    if (!rect || !group) return;
    const target = activeCueRef.current;
    const mounted = mountedRowRef.current;
    const matchesRow = target.row === mounted.row && target.pass === mounted.pass;
    const cue = matchesRow ? target.cue : undefined;
    const has = Boolean(cue && cue.right > cue.left);
    const key = has ? `${cue!.moment}:${cue!.left}:${cue!.right}` : '';
    if (!force && key === lastHighlightKey.current) return;
    lastHighlightKey.current = key;
    if (has) {
      rect.setAttribute('x', String(cue!.left));
      rect.setAttribute('width', String(cue!.right - cue!.left));
      group.setAttribute('data-onset', String(cue!.moment));
    } else {
      rect.setAttribute('width', '0');
      group.removeAttribute('data-onset');
    }
  }, []);

  const bindHighlightRect = useCallback((el: SVGRectElement | null) => {
    highlightRect.current = el;
    if (el) paintHighlight(true);
  }, [paintHighlight]);

  const bindHighlightGroup = useCallback((el: SVGGElement | null) => {
    highlightGroup.current = el;
    if (el) paintHighlight(true);
  }, [paintHighlight]);

  useLayoutEffect(() => {
    const motion = system.current && cursor.current && path?.length
      ? animateCursor(system.current, cursor.current, path) : null;
    let frame = 0, lastTime = -1, lastBar = -1;
    function syncNow(frameTime?: number) {
      const now = recording?.time() ?? pianoPlayer.getCurrentTime();
      const origin = recording ? (recording.originMs?.() ?? null) : pianoPlayer.playbackOriginMs;
      // Follow the media clock through buffering, pauses and seeks.
      motion?.sync(now, origin, frameTime);
      if (now === lastTime) return;
      lastTime = now;
      const barIndex = Math.max(0, atTime(timeline, now));
      const barEntry = timeline[barIndex];
      const cues = barEntry?.cues ?? [];
      const candidate = atTime(cues, now);
      const cue = candidate >= 0 && now < cues[candidate].end ? cues[candidate] : undefined;
      activeCueRef.current = barEntry ? { row: barEntry.bar.row, pass: barEntry.pass, cue } : { row: -1, pass: -1 };
      paintHighlight();
      if (barIndex !== lastBar) {
        lastBar = barIndex;
        setBarPos(current => current === barIndex ? current : barIndex);
      }
    }
    function tick(frameTime: number) {
      syncNow(frameTime);
      frame = requestAnimationFrame(tick);
    }
    syncNow();
    const unsub = recording ? null : pianoPlayer.subscribeClock(() => syncNow());
    const shouldAnimate = isPlaying || liveStatus !== null || Boolean(recording);
    if (shouldAnimate) {
      frame = requestAnimationFrame(tick);
    }
    return () => {
      unsub?.();
      if (frame) cancelAnimationFrame(frame);
      motion?.dispose();
    };
  }, [timeline, path, selection.pinned, labels, degrees, recording, isPlaying, liveStatus, paintHighlight]);
  const panel = useRef<HTMLDivElement>(null);
  const selectButton = useRef<HTMLButtonElement>(null);
  function clearSelection() {
    selection.clear();
    requestAnimationFrame(() => selectButton.current?.focus({ preventScroll: true }));
  }
  useEffect(() => {
    if (selection.tapMode) panel.current?.querySelector<SVGElement>('[data-occurrence]')?.focus({ preventScroll: true });
  }, [selection.tapMode]);
  const viewIndex = selection.pinned ?? index;
  const view = timeline[viewIndex];
  const entry = timeline[index];
  // A repeated printed bar can name several different model spans.
  const rowOccurrences = useMemo(() => {
    const rows = new Map<string, number[]>();
    if (canRegenerate) timeline.forEach(({bar, pass}, offset) => {
      const key = `${bar.row}/${pass}`;
      if (!rows.has(key)) rows.set(key, []);
      rows.get(key)!.push(offset);
    });
    return rows;
  }, [canRegenerate, timeline]);
  if (!entry || !view) return <p>{t("这份乐谱没有可跟随的小节。")}</p>;
  const active = entry.bar;
  const visible = singleRow || view.nextRowIndex < 0 ? [viewIndex] : [viewIndex, view.nextRowIndex];
  const layouts = visible.map(barIndex => {
    const rowIndex = timeline[barIndex].bar.row;
    const row = score.rows[rowIndex];
    const height = row.bottom - row.top;
    const width = row.right - row.left + 4;
    const harmonyBand = labels[rowIndex]?.length ? (degrees ? 4.8 : 3) : 0;
    const rowMarks = pencil.get(`${rowIndex}/${timeline[barIndex].pass}`) ?? [];
    const band = harmonyBand + (rowMarks.length ? 2.8 : 0);
    return { barIndex, rowIndex, row, height, width, harmonyBand, rowMarks, band,
      ratio: (height + 1.4 + band) / width };
  });
  const averageRatio = layouts.reduce((sum, r) => sum + r.ratio, 0) / layouts.length;
  const range = selection.range;
  const first = range ? Math.min(range.anchor, range.end) : -1;
  const last = range ? Math.max(range.anchor, range.end) : -1;
  function regenerate() {
    if (!range || busy || !canRegenerate) return;
    const start = timeline[first], end = timeline[last];
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    void useStudioStore.getState().runMode3Inpainting(start.bar.number, end.bar.number, seed, {
      start: Number(start.scoreStart.toFixed(4)), end: Number(end.scoreEnd.toFixed(4)),
    });
  }
  return <div ref={panel} onKeyDown={event => {
    if (event.key === 'Escape' && selection.pinned !== null && !busy) {
      event.preventDefault();
      clearSelection();
    }
  }}>
    {(!book || canRegenerate) && <p className="follow-measure">{canRegenerate
      ? <small>{selection.tapMode ? t('点选起止小节，也可跨行拖选') : t('点击音符定位，拖选小节可重新生成')}</small>
      : playback.rows.has(active.row) && <small>{t('点击音符可定位播放')}</small>}{t("第 {0} 小节", active.number)}</p>}
    <div className="follow-systems" data-playing={isPlaying} data-editable={canRegenerate} data-picking={selection.tapMode}
      data-rows={singleRow ? 1 : 2}
      style={slotHeight ? { minHeight: singleRow ? slotHeight : `calc(2 * ${slotHeight} + var(--system-gap))` } : undefined}
      {...selection.handlers}>
      {layouts.map(({ barIndex, rowIndex, row, height, width, harmonyBand, rowMarks, band, ratio }) => {
        const pass = timeline[barIndex].pass;
        const here = active.row === rowIndex && entry.pass === pass;
        return <div key={`${rowIndex}/${pass}`} className={here ? 'follow-row follow-highlight' : 'follow-row'}
          data-bar={here ? active.number : undefined}>
          <svg ref={here ? system : undefined} className="follow-system" role="group"
            style={slotHeight ? { height: `calc(${slotHeight} * ${ratio / averageRatio})` } : undefined}
            aria-label={t("第 {0} 行钢琴谱", rowIndex + 1)} data-row={rowIndex + 1} data-current={here}
            viewBox={`${row.left - 3} ${row.top - 0.7 - band} ${width} ${height + 1.4 + band}`}>
            <SystemImages row={row} page={sources[row.page]} pageBox={score.pages[row.page].box}
              book={book} active={here}
              highlightRectRef={here ? bindHighlightRect : undefined}
              highlightGroupRef={here ? bindHighlightGroup : undefined}
              fail={fail} />
            {band > 0 && <rect x={row.left-3} y={row.top-band-0.7} width={width} height={band} fill="white" />}
            {harmonyBand > 0 && <HarmonyLabels labels={labels[rowIndex]} y={row.top-1.1} current={here ? harmony.current : undefined} degrees={degrees} />}
            {rowMarks.length > 0 && <g className="pencil" aria-hidden="true">
              {rowMarks.map(([bar, text]) => <g key={bar.left}>
                <rect x={bar.left + 0.3} y={row.top - harmonyBand - 0.9} width={Math.max(1, bar.right - bar.left - 0.6)} height=".16" fill="var(--red)" />
                <text x={bar.left + 0.4} y={row.top - harmonyBand - 1.4}>{text}</text>
              </g>)}
            </g>}
            {rowOccurrences.get(`${rowIndex}/${pass}`)?.map(n => {
              const bar = timeline[n].bar;
              return <rect key={n} className="score-range-hit" data-occurrence={n}
                data-selected={n >= first && n <= last} x={bar.left} y={row.top}
                width={bar.right - bar.left} height={height}
                role={selection.tapMode ? 'button' : undefined} tabIndex={selection.tapMode ? 0 : undefined}
                aria-pressed={selection.tapMode ? n >= first && n <= last : undefined}
                aria-label={selection.tapMode ? t('第 {0} 小节', bar.number) : undefined}
                onClick={selection.tapMode && !busy ? () => selection.pick(n) : undefined}
                onKeyDown={event => {
                  if (!selection.tapMode || busy || !['Enter', ' '].includes(event.key)) return;
                  event.preventDefault();
                  event.stopPropagation();
                  if (!event.repeat) selection.pick(n);
                }} />;
            })}
            {!selection.tapMode && <ScoreNoteTargets score={score} rowIndex={rowIndex} playback={playback} index={barIndex}/>}
          </svg>
          {here && <svg ref={cursor} className="follow-cue" aria-hidden="true" pointerEvents="none"
            viewBox={`-.6 ${row.top-.7} 1.2 ${height+1.4}`}>
            {book ? <>
              <rect x="-.095" y={row.top-.45} width=".19" height={height+.9} fill="var(--needle)" />
              <path transform={`translate(0 ${row.top-.6})`} d="M-.48 0H.48V.38L0 .89L-.48 .38Z" fill="var(--needle)" />
            </> : <>
              <rect x="-.52" y={row.top-.45} width="1.04" height={height+.9} fill="#f2b345" fillOpacity=".25" />
              <rect x="-.085" y={row.top-.45} width=".17" height={height+.9} fill="#ce8c20" />
            </>}
          </svg>}
        </div>;
      })}
    </div>
    {canRegenerate && <div className="range-tools">
      {range && <span className="range-summary" role="status">{t('已选第 {0}–{1} 小节（共 {2} 小节）',
        timeline[first].bar.number, timeline[last].bar.number, last-first+1)}</span>}
      {!range && !selection.tapMode && <Button ref={selectButton} size="sm" variant="secondary" disabled={busy}
        onClick={selection.begin}>{t('选择小节')}</Button>}
      {range && <Button size="sm" disabled={busy} onClick={regenerate}>{t('重新生成选区')}</Button>}
      {(range || selection.tapMode) && <Button size="sm" variant="ghost" disabled={busy}
        onClick={clearSelection}>{t('取消选择')}</Button>}
    </div>}
  </div>;
}

export function FollowScorePanel(props: HarmonyProps) {
  const takeId = useStudioStore(s => s.activeTakeId);
  const track = useStudioStore(s => s.activeTrack);
  const live = useStudioStore(s => s.liveActive);
  const load = useStudioStore(s => props.recording?.loadPages ?? s.loadSheetPages);
  const narrow = useSyncExternalStore(watchScoreWidth, compactScore);
  const book = !!(props.recording || props.onTimeline);
  const compact = book && narrow;
  const [loaded, setLoaded] = useState<{ score: FollowScore; sources: string[]; load: typeof load; compact: boolean }>();
  const [attempt, retry] = useState(0);
  const [failed, setFailed] = useState(false);
  const fail = useCallback(() => {
    setLoaded(undefined);
    setFailed(true);
  }, []);
  // Keep the previous layout usable during rotation until the next one is ready.
  useEffect(() => {
    if (!load) return;
    let mounted = true;
    setFailed(false);
    load(compact).then(sources => {
      if (mounted) setLoaded({ sources, score: readFollowScore(sources), load, compact });
    }).catch(() => { if (mounted) fail(); });
    return () => { mounted = false; };
  }, [load, attempt, compact, fail]);
  if (!load) return null;
  return <div className="follow-score" role="group" data-compact={loaded?.compact} aria-label={t("随奏谱")}>
    {loaded?.load === load ? <ScoreWindow key={`${takeId}/${track}/${live}`} fail={fail} {...loaded} {...props} /> : failed
      ? <p role="alert">{t("随奏谱加载失败。")} <Button variant="outline" size="sm" onClick={() => retry(n => n + 1)}>{t("重试")}</Button></p>
      : <p role="status">{t("正在准备随奏谱…")}</p>}
  </div>;
}
