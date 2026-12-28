import type { Midi } from '@tonejs/midi';
import type { SimpleNote } from '../engine/arpeggio';
import type { SheetLoader } from '../engine/sheetLayout';
import { memo, useId, useMemo, type KeyboardEvent } from 'react';
import { atTime, barOccurrence, followTimeline, type FollowScore } from '../engine/followScore';
import { pianoPlayer } from '../engine/instances';
import { useStudioStore } from '../store/useStudioStore';
import { t, useLocale } from '../i18n';

// A mastered recording supplies the same score clock as the editor, but
// playback and seeking belong to its HTML audio element.
export interface Recording {
  midi: Midi;
  notes: SimpleNote[];
  duration: number;
  loadPages: SheetLoader;
  time: () => number;
  originMs?: () => number | null;
  playbackRate?: () => number;
  seek: (time: number) => void;
  subscribe?: (listener: () => void) => () => void;
}

export function useScoreTimeline(score: FollowScore | undefined, recording?: Recording) {
  const midi = useStudioStore((s) => s.scoreMidi);
  const track = useStudioStore((s) => s.activeTrack);
  const take = useStudioStore((s) => s.takes.find((item) => item.id === s.activeTakeId));
  const duration = useStudioStore((s) => s.scoreDuration);
  const timeline = useMemo(() => {
    if (!score) return [];
    if (recording) return followTimeline(score, recording.midi, recording.notes, recording.duration);
    if (!midi) return [];
    if (!take || track === 'score') return followTimeline(score, midi, [], duration);
    return followTimeline(score, midi, take.scoreClock ?? take.restoredNotes, take.restoredDuration);
  }, [score, midi, take, track, duration, recording]);
  return useMemo(() => {
    // Each printed bar has one set of hit areas, but can have several performed occurrences.
    const rows = new Map<number, Map<FollowScore['measures'][number], number[]>>();
    timeline.forEach(({ bar, cues }, index) => {
      if (!cues.some((cue, i) => cue.right > cue.left && !bar.anchors?.[i]?.rest)) return;
      let row = rows.get(bar.row);
      if (!row) {
        row = new Map();
        rows.set(bar.row, row);
      }
      const occurrences = row.get(bar);
      if (occurrences) occurrences.push(index);
      else row.set(bar, [index]);
    });
    return { timeline, rows, recording };
  }, [timeline, recording]);
}

function noteKey(
  event: KeyboardEvent<SVGRectElement>,
  seek: () => void,
  onKeyLoop?: (delta: -1 | 0 | 1) => void,
) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) seek();
    return;
  }
  if ((event.key === 'l' || event.key === 'L') && onKeyLoop) {
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) onKeyLoop(0);
    return;
  }
  const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
  if (!step) return;
  event.preventDefault();
  if (event.shiftKey && onKeyLoop) {
    event.stopPropagation();
    if (!event.repeat) onKeyLoop(step);
    return;
  }
  const node =
    step > 0 ? event.currentTarget.nextElementSibling : event.currentTarget.previousElementSibling;
  if (node instanceof SVGElement) node.focus();
}

export const ScoreNoteTargets = memo(function ScoreNoteTargets({
  score,
  rowIndex,
  playback,
  index,
  onKeyLoop,
}: {
  score: FollowScore;
  rowIndex: number;
  playback: ReturnType<typeof useScoreTimeline>;
  index?: number;
  onKeyLoop?: (barNumber: number, pass: number, delta: -1 | 0 | 1) => void;
}) {
  useLocale();
  const keyboardMark = useId();
  const bars = playback.rows.get(rowIndex);
  if (!bars) return null;
  const { top, bottom } = score.rows[rowIndex];
  const { timeline } = playback;
  let first = true;
  return (
    <g role="group" aria-label={t('第 {0} 行钢琴谱', rowIndex + 1)}>
      <defs>
        <linearGradient id={keyboardMark} x2="0%" y2="100%">
          <stop offset="98%" stopOpacity="0" />
          <stop offset="98%" className="score-keyboard-ink" />
        </linearGradient>
      </defs>
      {Array.from(bars, ([bar, occurrences]) => {
        const { cues } = timeline[occurrences[0]];
        let noteNumber = 0;
        return cues.map((cue, i) => {
          if (bar.anchors?.[i]?.rest || cue.right <= cue.left) return null;
          const left = Math.max(bar.left, cue.x - 3, i ? (cues[i - 1].x + cue.x) / 2 : bar.left);
          const right = Math.min(
            bar.right,
            cue.x + 4,
            i + 1 < cues.length ? (cue.x + cues[i + 1].x) / 2 : bar.right,
          );
          if (right <= left) return null;
          noteNumber++;
          const tabIndex = first ? 0 : -1;
          first = false;
          function seek() {
            const pivot = index ?? Math.max(0, atTime(timeline, playback.recording?.time() ?? pianoPlayer.getCurrentTime()));
            const target = barOccurrence(timeline, occurrences, pivot);
            const time = timeline[target].cues[i].start;
            if (playback.recording) playback.recording.seek(time);
            else useStudioStore.getState().seekTo(time);
          }
          return (
            <rect
              key={cue.moment}
              className="score-note-hit"
              fill={`url(#${keyboardMark})`}
              data-seek-bar={bar.number}
              x={left}
              y={top}
              width={right - left}
              height={bottom - top}
              role="button"
              tabIndex={tabIndex}
              aria-label={t('跳到第 {0} 小节的第 {1} 个音符', bar.number, noteNumber)}
              onClick={seek}
              onKeyDown={(event) =>
                noteKey(
                  event,
                  seek,
                  onKeyLoop
                    ? (delta) => {
                        const pivot = index ?? Math.max(0, atTime(timeline, playback.recording?.time() ?? pianoPlayer.getCurrentTime()));
                        const target = barOccurrence(timeline, occurrences, pivot);
                        onKeyLoop(bar.number, timeline[target]?.pass ?? 0, delta);
                      }
                    : undefined,
                )
              }
            />
          );
        });
      })}
    </g>
  );
});
