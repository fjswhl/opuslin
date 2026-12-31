import { memo, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { analyzeHarmony, HarmonyEvent } from '../engine/harmony';
import { performanceOrder, type FollowScore } from '../engine/followScore';
import { pianoPlayer } from '../engine/instances';
import { scoreToPerformanceTime } from '../engine/performanceClock';
import { usePlaybackStore } from '../store/playbackStore';
import { useStudioStore } from '../store/useStudioStore';
import { t } from '../i18n';
import type { MessageKey } from '../i18n/catalog';
import type { Midi } from '@tonejs/midi';
import type { Recording } from './ScoreNoteSeek';

const kinds: Record<string, MessageKey> = {
  major: '大三和弦',
  minor: '小三和弦',
  dominant: '属七和弦',
  'major-seventh': '大七和弦',
  'minor-seventh': '小七和弦',
  diminished: '减三和弦',
  'half-diminished': '半减七和弦',
  'diminished-seventh': '减七和弦',
  augmented: '增三和弦',
  'suspended-fourth': '挂四和弦',
  'suspended-second': '挂二和弦',
};

export interface HarmonyTimeRange {
  start: number;
  end: number;
}

export interface HarmonyLiveStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => number;
}

export interface Harmony {
  midi: Midi | null;
  events: HarmonyEvent[];
  times: HarmonyTimeRange[];
  live: HarmonyLiveStore;
}

const EMPTY_LIVE_STORE: HarmonyLiveStore = {
  subscribe: () => () => {},
  getSnapshot: () => -1,
};

function findHarmonyIndex(times: HarmonyTimeRange[], now: number) {
  let lo = 0;
  let hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (times[mid].start <= now) lo = mid + 1;
    else hi = mid;
  }
  const current = lo > 0 && now < times[lo - 1].end ? lo - 1 : -1;
  return { current, lo };
}

interface HarmonyClockSource {
  getTime: () => number;
  isPlaying: () => boolean;
  subscribeClock: (listener: () => void) => () => void;
  subscribePlaying: (listener: () => void) => () => void;
}

function createHarmonyLiveStore(
  times: HarmonyTimeRange[],
  clock: HarmonyClockSource,
): HarmonyLiveStore {
  if (!times.length) return EMPTY_LIVE_STORE;

  const listeners = new Set<() => void>();
  let index = -1;
  let timer = 0;
  let listening = false;
  let unsubClock: (() => void) | null = null;
  let unsubPlaying: (() => void) | null = null;

  const clearScheduled = () => {
    if (timer) {
      window.clearTimeout(timer);
      timer = 0;
    }
  };

  const syncOnce = (notify: boolean) => {
    clearScheduled();
    if (!listening) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const now = clock.getTime();
    const { current, lo } = findHarmonyIndex(times, now);
    if (current !== index) {
      index = current;
      if (notify) {
        for (const listener of listeners) listener();
      }
    }
    if (!clock.isPlaying()) return;
    let nextBoundary = Infinity;
    if (current >= 0 && times[current].end > now)
      nextBoundary = Math.min(nextBoundary, times[current].end);
    if (lo < times.length && times[lo].start > now)
      nextBoundary = Math.min(nextBoundary, times[lo].start);
    const delayMs = Number.isFinite(nextBoundary)
      ? Math.max(25, Math.min(1000, Math.ceil((nextBoundary - now) * 1000) + 5))
      : 1000;
    timer = window.setTimeout(() => syncOnce(true), delayMs);
  };

  const onVisibility = () => {
    if (typeof document !== 'undefined' && !document.hidden) syncOnce(true);
    else clearScheduled();
  };

  const start = () => {
    if (listening) return;
    listening = true;
    syncOnce(false);
    unsubClock = clock.subscribeClock(() => syncOnce(true));
    unsubPlaying = clock.subscribePlaying(() => syncOnce(true));
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }
  };

  const stop = () => {
    if (!listening) return;
    listening = false;
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibility);
    }
    unsubClock?.();
    unsubClock = null;
    unsubPlaying?.();
    unsubPlaying = null;
    clearScheduled();
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (listeners.size === 1) start();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) stop();
      };
    },
    getSnapshot() {
      if (!listening) {
        return findHarmonyIndex(times, clock.getTime()).current;
      }
      return index;
    },
  };
}

const STUDIO_CLOCK_SOURCE: HarmonyClockSource = {
  getTime: () => pianoPlayer.getCurrentTime(),
  isPlaying: () => useStudioStore.getState().isPlaying,
  subscribeClock: (listener) => pianoPlayer.subscribeClock(listener),
  subscribePlaying: (listener) =>
    useStudioStore.subscribe((state, prev) => {
      if (state.isPlaying !== prev.isPlaying) listener();
    }),
};

function useHarmonyAnalyzer(enabled: boolean) {
  const [analyzer, setAnalyzer] = useState<typeof analyzeHarmony | null>(null);
  useEffect(() => {
    if (!enabled || analyzer) return;
    let active = true;
    void import('../engine/harmony').then((mod) => {
      if (active) setAnalyzer(() => mod.analyzeHarmony);
    });
    return () => {
      active = false;
    };
  }, [enabled, analyzer]);
  return analyzer;
}

export function useHarmony(enabled: boolean): Harmony {
  const midi = useStudioStore((s) => s.scoreMidi);
  const written = useStudioStore((s) => s.writtenChords);
  const track = useStudioStore((s) => s.activeTrack);
  const take = useStudioStore((s) => s.takes.find((item) => item.id === s.activeTakeId));
  const analyzer = useHarmonyAnalyzer(enabled);
  const events = useMemo(
    () => (enabled && midi && analyzer ? analyzer(midi, written) : []),
    [enabled, midi, written, analyzer],
  );
  const times = useMemo(() => {
    if (!midi || !events.length) return [];
    const notes = track === 'score' || !take ? [] : (take.scoreClock ?? take.restoredNotes);
    const map = scoreToPerformanceTime(notes);
    let previous = 0;
    return events.map((event) => {
      const start = Math.max(previous, map(midi.header.ticksToSeconds(event.tick)));
      const end = Math.max(start, map(midi.header.ticksToSeconds(event.end)));
      previous = end;
      return { start, end };
    });
  }, [midi, events, track, take]);
  const live = useMemo(() => createHarmonyLiveStore(times, STUDIO_CLOCK_SOURCE), [times]);
  return useMemo(() => ({ midi, events, times, live }), [midi, events, times, live]);
}

export function useRecordingHarmony(enabled: boolean, recording?: Recording): Harmony {
  const midi = recording?.midi ?? null;
  const analyzer = useHarmonyAnalyzer(enabled);
  const events = useMemo(
    () => (enabled && midi && analyzer ? analyzer(midi, []) : []),
    [enabled, midi, analyzer],
  );
  const times = useMemo(() => {
    if (!midi || !events.length || !recording) return [];
    const map = scoreToPerformanceTime(recording.notes);
    let previous = 0;
    return events.map((event) => {
      const start = Math.max(previous, map(midi.header.ticksToSeconds(event.tick)));
      const end = Math.max(start, map(midi.header.ticksToSeconds(event.end)));
      previous = end;
      return { start, end };
    });
  }, [midi, events, recording]);
  const live = useMemo(() => {
    if (!recording || !times.length) return EMPTY_LIVE_STORE;
    return createHarmonyLiveStore(times, {
      getTime: () => recording.time(),
      isPlaying: () => usePlaybackStore.getState().playing,
      subscribeClock: (listener) => recording.subscribe?.(listener) ?? (() => {}),
      subscribePlaying: (listener) =>
        usePlaybackStore.subscribe((state, prev) => {
          if (state.playing !== prev.playing) listener();
        }),
    });
  }, [times, recording]);
  return useMemo(() => ({ midi, events, times, live }), [midi, events, times, live]);
}

export function useHarmonyIndex(harmony: Harmony | undefined): number {
  const live = harmony?.live ?? EMPTY_LIVE_STORE;
  return useSyncExternalStore(live.subscribe, live.getSnapshot, live.getSnapshot);
}

export const HarmonyReadout = memo(function HarmonyReadout({
  harmony,
  degrees,
}: {
  harmony: Harmony;
  degrees: boolean;
}) {
  const index = useHarmonyIndex(harmony);
  const current = index >= 0 ? harmony.events[index] : undefined;
  const next = index >= 0 ? harmony.events[index + 1] : undefined;
  if (!current)
    return (
      <p className="harmony-readout">
        {t('当前和弦')} <strong>—</strong>
      </p>
    );
  return (
    <p className="harmony-readout">
      <span>{t('当前和弦')}</span>
      <strong data-current-chord={current.chord.symbol}>{current.chord.symbol}</strong>
      {degrees && current.degree && <b>{current.degree}</b>}
      <span>{kinds[current.chord.kind] ? t(kinds[current.chord.kind]) : ''}</span>
      {next && (
        <span className="harmony-next">
          → {next.chord.symbol}
          {degrees && next.degree && ' · ' + next.degree}
        </span>
      )}
      <small>{current.written ? t('原谱标记') : t('自动分析')}</small>
    </p>
  );
});

type Bar = FollowScore['measures'][number];
function position(bar: Bar, moment: number) {
  let left = { moment: bar.moment, x: bar.left };
  let right = { moment: bar.end, x: bar.right };
  for (const point of bar.anchors ?? []) {
    if (point.moment <= moment) left = point;
    else {
      right = point;
      break;
    }
  }
  return left.x + ((moment - left.moment) / (right.moment - left.moment || 1)) * (right.x - left.x);
}

interface Label {
  x: number;
  line?: number;
  event: HarmonyEvent;
  occurrences: HarmonyEvent[];
}
// Widths in staff spaces of the 600 1.85px label font, measured in Chrome.
// textLength pins every glyph to this advance so layout and rendering agree.
const glyphWidth: Record<string, number> = {
  A: 1.34,
  B: 1.23,
  C: 1.32,
  D: 1.33,
  E: 1.11,
  F: 1.06,
  G: 1.34,
  i: 0.5,
  m: 1.66,
  s: 0.99,
  u: 1.12,
  d: 1.13,
  '2': 1.09,
  '7': 1.02,
  '/': 0.86,
  '+': 1.17,
  '♭': 0.92,
  '♯': 1.03,
  ø: 1.12,
};
function labelWidth(symbol: string) {
  let width = 0;
  for (const ch of symbol) {
    if (ch in glyphWidth) width += glyphWidth[ch];
    else width += 0.62;
  }
  return width + 0.4;
}
// Project unfolded playback ticks onto printed bars (including alternate endings).
function layout(score: FollowScore, midi: Midi, events: HarmonyEvent[]) {
  const rows: Label[][] = score.rows.map(() => []);
  const seen = new Map<string, Label>();
  let tick = 0,
    i = 0,
    previousRow = -1;
  const whole = midi.header.ppq * 4;
  for (const bar of performanceOrder(score, midi)) {
    const end = tick + Math.round((bar.end - bar.moment) * whole);
    while (i < events.length && events[i].end <= tick) i++;
    for (let j = i; j < events.length && events[j].tick < end; j++) {
      const event = events[j];
      if (event.tick < tick && bar.row === previousRow) continue;
      const moment = bar.moment + Math.max(0, event.tick - tick) / whole;
      const key = bar.row + ':' + moment.toFixed(6);
      const prior = seen.get(key);
      if (prior) prior.occurrences.push(event);
      else {
        const label = { x: position(bar, moment), event, occurrences: [event] };
        seen.set(key, label);
        rows[bar.row].push(label);
      }
    }
    previousRow = bar.row;
    tick = end;
  }
  return rows.map((row) => {
    row.sort((a, b) => a.x - b.x);
    // Dense beats cannot hold every symbol side by side on a narrow system.
    // Place each label on the first line, counting upward from the staves,
    // where the previous symbol has already ended.
    const lineEnds: number[] = [];
    for (const label of row) {
      const width = labelWidth(label.event.chord.symbol);
      let line = lineEnds.findIndex((end) => label.x >= end);
      if (line < 0) {
        line = lineEnds.length;
        lineEnds.push(label.x + width);
      } else lineEnds[line] = label.x + width;
      label.line = line;
    }
    return row;
  });
}

export function useHarmonyLayout(score: FollowScore | undefined, harmony?: Harmony) {
  const midi = harmony?.midi;
  const events = harmony?.events;
  return useMemo(
    () => (score && midi && events?.length ? layout(score, midi, events) : []),
    [score, midi, events],
  );
}

export const HarmonyLabels = memo(function HarmonyLabels({
  labels,
  y,
  harmony,
  active = true,
  degrees,
}: {
  labels?: Label[];
  y: number;
  harmony?: Harmony;
  active?: boolean;
  degrees: boolean;
}) {
  const rowEvents = useMemo(() => {
    const set = new Set<HarmonyEvent>();
    if (labels) {
      for (const label of labels) {
        for (const occurrence of label.occurrences) set.add(occurrence);
      }
    }
    return set;
  }, [labels]);
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!active || !harmony || !rowEvents.size) return () => {};
      return harmony.live.subscribe(listener);
    },
    [active, harmony, rowEvents],
  );
  const getRowCurrent = useCallback((): HarmonyEvent | undefined => {
    if (!active || !harmony || !rowEvents.size) return undefined;
    const index = harmony.live.getSnapshot();
    if (index < 0) return undefined;
    const event = harmony.events[index];
    return event && rowEvents.has(event) ? event : undefined;
  }, [active, harmony, rowEvents]);
  const current = useSyncExternalStore(subscribe, getRowCurrent, getRowCurrent);

  return (
    <g className="harmony-labels">
      {labels?.map(({ x, line = 0, event, occurrences }) => {
        const isCurrent = !!current && occurrences.includes(current);
        const value = isCurrent ? current : event;
        const symbol = value.chord.symbol;
        const degree = degrees && value.degree;
        return (
          <g
            key={`${x}-${line}-${event.chord.symbol}`}
            className={isCurrent ? 'current' : undefined}
            data-symbol={symbol}
            data-line={line || undefined}
            transform={line ? `translate(0 ${-2.2 * line})` : undefined}
          >
            <text x={x} y={y} textLength={labelWidth(symbol)} lengthAdjust="spacingAndGlyphs">
              {symbol}
            </text>
            {degree && (
              <text className="harmony-degree" x={x} y={y + 1.65}>
                {degree}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
});
