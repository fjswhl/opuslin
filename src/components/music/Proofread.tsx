import { Midi } from '@tonejs/midi';
import {
  ChevronLeft,
  ChevronRight,
  Headphones,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  Undo2,
} from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import { measureGrid, pitchName } from '../../engine/scoreStructure';
import { t, useLocale } from '../../i18n';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';
import { Input } from '../ui/input';

type Props = {
  bytes: Uint8Array<ArrayBuffer>;
  original: boolean;
  busy: boolean;
  undoHistory?: Uint8Array<ArrayBuffer>[];
  onUndoHistoryChange?: (next: Uint8Array<ArrayBuffer>[]) => void;
  audition: (start: number, end: number, source: 'synth' | 'original') => void;
  apply: (bytes: Uint8Array<ArrayBuffer>) => Promise<boolean>;
};
export const Proofread = memo(function Proofread({
  bytes,
  original,
  busy,
  undoHistory,
  onUndoHistoryChange,
  audition,
  apply,
}: Props) {
  useLocale();
  const [selectedBar, go] = useState(0);
  const [selectedNote, pick] = useState(0);
  const [localUndo, setLocalUndo] = useState<Uint8Array<ArrayBuffer>[]>([]);
  const undo = undoHistory ?? localUndo;
  const setUndo = (updater: (prev: Uint8Array<ArrayBuffer>[]) => Uint8Array<ArrayBuffer>[]) => {
    const next = updater(undo);
    if (onUndoHistoryChange) {
      onUndoHistoryChange(next);
    } else {
      setLocalUndo(next);
    }
  };
  const [adding, add] = useState(false);
  const [pitch, note] = useState('60');
  const [beat, place] = useState('1');
  const [editing, wait] = useState(false);
  const midi = useMemo(() => new Midi(bytes), [bytes]);
  const grid = useMemo(() => measureGrid(midi, [], midi.duration), [midi]);
  const index = Math.min(grid.length - 1, selectedBar);
  const bar = grid[index];
  const notes = useMemo(
    () =>
      midi.tracks
        .flatMap((track, i) =>
          track.channel === 9
            ? []
            : track.notes
                .map((n, j) => ({ n, i, j }))
                .filter(({ n }) => n.time >= bar.start - 0.001 && n.time < bar.scoreEnd - 0.001),
        )
        .sort((a, b) => a.n.time - b.n.time || a.n.midi - b.n.midi),
    [midi, bar],
  );
  const current = Math.min(notes.length - 1, selectedNote);
  const target = notes[current];
  const disabled = editing || busy;
  const startTicks = midi.header.secondsToTicks(bar.start);
  const endTicks = midi.header.secondsToTicks(bar.scoreEnd);
  const sig = midi.header.timeSignatures.filter((s) => s.ticks <= startTicks).at(-1);
  const unit = (4 * midi.header.ppq) / (sig?.timeSignature[1] || 4);
  const groups = useMemo(() => {
    const buckets = Array.from({ length: Math.ceil((endTicks - startTicks) / unit) }, (_, idx) => ({
      beat: idx + 1,
      indices: [] as number[],
    }));
    for (const [i, { n }] of notes.entries()) {
      buckets[Math.floor((n.ticks - startTicks) / unit)]?.indices.push(i);
    }
    return buckets;
  }, [notes, startTicks, endTicks, unit]);
  const at = Math.round(startTicks + (Number(beat) - 1) * unit);
  const canAdd =
    Number.isInteger(Number(pitch)) &&
    Number(pitch) >= 21 &&
    Number(pitch) <= 108 &&
    at >= startTicks &&
    at < endTicks;
  function move(next: number) {
    go(next);
    pick(0);
    add(false);
    place('1');
  }
  async function edit(change: number | 'remove' | 'undo' | 'reset' | 'add') {
    if (disabled) return;
    const updated = new Midi(bytes);
    let next: Uint8Array<ArrayBuffer>;
    let focus: { tick: number; pitch: number } | undefined;
    if (change === 'reset' || change === 'undo')
      next = change === 'reset' ? undo[0] : undo[undo.length - 1];
    else {
      if (change === 'add') {
        const track = updated.tracks.find((track) => track.channel !== 9);
        if (!canAdd || !track) return;
        focus = { tick: at, pitch: Number(pitch) };
        track.addNote({
          midi: Number(pitch),
          ticks: at,
          durationTicks: Math.min(unit / 2, endTicks - at),
          velocity: 0.62,
        });
      } else if (target) {
        const row = updated.tracks[target.i].notes;
        if (change === 'remove') row.splice(target.j, 1);
        else {
          row[target.j].midi += change;
          focus = { tick: row[target.j].ticks, pitch: row[target.j].midi };
        }
      } else return;
      next = new Uint8Array(updated.toArray());
    }
    wait(true);
    try {
      if (await apply(next)) {
        if (focus) {
          const edited = focus;
          const before = updated.tracks
            .flatMap((tr) => (tr.channel === 9 ? [] : tr.notes))
            .filter(
              (n) =>
                n.ticks >= startTicks &&
                (n.ticks < edited.tick || (n.ticks === edited.tick && n.midi < edited.pitch)),
            );
          pick(before.length);
        }
        setUndo((h) =>
          change === 'undo'
            ? h.slice(0, -1)
            : change === 'reset'
              ? []
              : h.length > 30
                ? [h[0], ...h.slice(-29), bytes]
                : [...h, bytes],
        );
        add(false);
      }
    } finally {
      wait(false);
    }
  }
  return (
    <details className="disclosure proofread">
      <summary>
        {t('逐小节校对')}
        {undo.length > 0 ? ` · ${t('已修改 {0} 处', undo.length)}` : ''}
      </summary>
      <div className="proof-toolbar">
        <div className="page-turn">
          <Button
            variant="ghost"
            size="icon"
            disabled={!index || disabled}
            aria-label={t('上一小节')}
            onClick={() => move(index - 1)}
          >
            <ChevronLeft />
          </Button>
          <span>{t('第 {0} 小节', index + 1)}</span>
          <Button
            variant="ghost"
            size="icon"
            disabled={index >= grid.length - 1 || disabled}
            aria-label={t('下一小节')}
            onClick={() => move(index + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
        <div className="proof-actions">
          <Button
            variant="outline"
            disabled={!original || disabled}
            onClick={() => audition(bar.start, bar.scoreEnd, 'original')}
          >
            <Headphones />
            {t('原声')}
          </Button>
          <Button
            variant="outline"
            disabled={disabled}
            onClick={() => audition(bar.start, bar.scoreEnd, 'synth')}
          >
            <Headphones />
            {t('识别版')}
          </Button>
        </div>
      </div>
      {notes.length > 0 && (
        <fieldset className="beat-strip" aria-label={t('按拍选音')}>
          {groups.map((group) => (
            <div className="beat-box" key={`beat-${group.beat}`}>
              <small>{t('第 {0} 拍', group.beat)}</small>
              <div>
                {group.indices.length === 0
                  ? '–'
                  : group.indices.map((k) => (
                      <Button
                        key={k}
                        variant="toggle"
                        size="sm"
                        aria-label={t(
                          '{0}，第 {1} 秒',
                          notes[k].n.name,
                          notes[k].n.time.toFixed(2),
                        )}
                        disabled={disabled}
                        aria-pressed={k === current}
                        onClick={() => {
                          pick(k);
                          add(false);
                        }}
                      >
                        {notes[k].n.name}
                      </Button>
                    ))}
              </div>
            </div>
          ))}
        </fieldset>
      )}
      <div className="proof-actions">
        {target ? (
          <>
            <Select
              disabled={disabled}
              aria-label={t('错音修正')}
              value={current}
              onValueChange={(value) => pick(Number(value))}
            >
              {notes.map(({ n, i: trackIdx, j: noteIdx }, idx) => (
                <SelectOption key={`${trackIdx}-${noteIdx}-${n.ticks}-${n.midi}`} value={idx}>
                  {n.time.toFixed(2)}s · {n.name}
                </SelectOption>
              ))}
            </Select>
            <Button
              variant="outline"
              size="icon"
              disabled={disabled || target.n.midi <= 0}
              aria-label={t('降半音')}
              onClick={() => void edit(-1)}
            >
              <Minus />
            </Button>
            <Button
              variant="outline"
              size="icon"
              disabled={disabled || target.n.midi >= 127}
              aria-label={t('升半音')}
              onClick={() => void edit(1)}
            >
              <Plus />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              disabled={
                disabled ||
                midi.tracks.reduce((n, tr) => n + (tr.channel === 9 ? 0 : tr.notes.length), 0) <= 1
              }
              aria-label={t('删去此音')}
              onClick={() => void edit('remove')}
            >
              <Trash2 />
            </Button>
          </>
        ) : (
          <span>{t('本小节没有音符')}</span>
        )}
        <Button
          variant="ghost"
          disabled={disabled}
          aria-expanded={adding}
          onClick={() => {
            if (!adding && target) {
              note(String(Math.max(21, Math.min(108, target.n.midi))));
              place(String(Math.floor((target.n.ticks - startTicks) / unit) + 1));
            }
            add(!adding);
          }}
        >
          {t('添加音符')}
        </Button>
      </div>
      {adding && (
        <div className="proof-actions">
          <Select aria-label={t('音高')} value={pitch} onValueChange={note}>
            {Array.from({ length: 88 }, (_, i) => 21 + i).map((midiPitch) => (
              <SelectOption key={midiPitch} value={midiPitch}>
                {pitchName(midiPitch)}
              </SelectOption>
            ))}
          </Select>
          <label htmlFor="proofread-beat">
            {t('第几拍')}
            <Input
              id="proofread-beat"
              type="number"
              min={1}
              step={0.25}
              value={beat}
              onChange={(e) => place(e.target.value)}
            />
          </label>
          <Button disabled={!canAdd || disabled} onClick={() => void edit('add')}>
            {t('加入乐谱')}
          </Button>
        </div>
      )}
      <div className="proof-actions">
        <span>{t('校对结果会同步到试听、谱面和导出。')}</span>
        {undo.length > 0 && (
          <>
            <Button variant="ghost" disabled={disabled} onClick={() => void edit('undo')}>
              <Undo2 />
              {t('撤销修改 ({0})', undo.length)}
            </Button>
            <Button variant="ghost" disabled={disabled} onClick={() => void edit('reset')}>
              <RotateCcw />
              {t('还原识别结果')}
            </Button>
          </>
        )}
      </div>
    </details>
  );
});
