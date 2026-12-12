import { useEffect, useMemo, useRef, useState } from 'react';
import { Cable, Minus, Plus, Repeat2, Timer, TrendingUp, Unplug } from 'lucide-react';
import { pianoPlayer } from '../../engine/instances';
import { handsFor, pitchName, type Beat, type Hand, type MeasureTime } from '../../engine/practice';
import type { SimpleNote } from '../../engine/arpeggio';
import { t } from '../../i18n';
import { useStudioStore } from '../../store/useStudioStore';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Slider } from '../ui/slider';
import { Select, SelectOption } from '../ui/select';

export type Range = { first: number; last: number };
export function BarRange({
  range,
  count,
  change,
}: {
  range: Range;
  count: number;
  change: (r: Range) => void;
}) {
  const [draft, edit] = useState<{ key: 'first' | 'last'; text: string } | null>(null);
  const input = (key: 'first' | 'last') => (
    <Input
      type="number"
      min={1}
      max={count}
      inputMode="numeric"
      aria-label={key === 'first' ? t('起始小节') : t('结束小节')}
      value={draft?.key === key ? draft.text : range[key] + 1}
      onChange={(e) => edit({ key, text: e.currentTarget.value })}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') edit(null);
      }}
      onBlur={() => {
        if (draft?.key === key && draft.text) {
          const n = Math.min(count - 1, Math.max(0, Math.floor(Number(draft.text)) - 1));
          if (Number.isFinite(n))
            change(
              key === 'first'
                ? { first: n, last: Math.max(range.last, n) }
                : { first: Math.min(range.first, n), last: n },
            );
        }
        edit(null);
      }}
    />
  );
  return (
    <div className="bar-span">
      <span>{t('小节')}</span>
      {input('first')}
      <span>–</span>
      {input('last')}
      <Button variant="ghost" size="sm" onClick={() => change({ first: 0, last: count - 1 })}>
        {t('全曲')}
      </Button>
    </div>
  );
}

type Result = { hit: number; wrong: number; missed: number; last?: number; ms?: number };
function MidiFeedback({
  notes,
  round,
  rate,
  from,
  to,
}: {
  notes: SimpleNote[];
  round: number;
  rate: number;
  from: number;
  to: number;
}) {
  const [access, connect] = useState<MIDIAccess>();
  const [error, fail] = useState(false);
  const [pending, wait] = useState(false);
  const [ports, setPorts] = useState<MIDIInput[]>([]);
  const [portId, select] = useState('');
  const port = ports.find((p) => p.id === portId) ?? ports[0];
  const [result, report] = useState<Result>({ hit: 0, wrong: 0, missed: 0 });
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function enable() {
    if (access) {
      connect(undefined);
      setPorts([]);
      return;
    }
    wait(true);
    fail(false);
    try {
      const granted = await navigator.requestMIDIAccess({ sysex: false });
      if (mounted.current) connect(granted);
    } catch {
      if (mounted.current) fail(true);
    } finally {
      if (mounted.current) wait(false);
    }
  }
  useEffect(() => {
    if (!access) return;
    const refresh = () =>
      setPorts(Array.from(access.inputs.values()).filter((port) => port.state === 'connected'));
    refresh();
    access.addEventListener('statechange', refresh);
    return () => access.removeEventListener('statechange', refresh);
  }, [access]);
  useEffect(() => {
    if (!port) return;
    const events = notes.filter((n) => n.s >= from - 0.005 && n.s < to);
    const used = new Set<number>();
    let cursor = 0,
      previous = -1;
    const tolerance = 0.22 * rate;
    function scan() {
      const time = pianoPlayer.getCurrentTime();
      if (time < previous - 0.04) {
        used.clear();
        cursor = 0;
        previous = -1;
        report({ hit: 0, wrong: 0, missed: 0 });
      }
      if (previous < 0 || time - previous > 1)
        while (cursor < events.length && events[cursor].s < time - tolerance) cursor++;
      previous = time;
      let missed = 0;
      while (cursor < events.length && events[cursor].s < time - tolerance) {
        if (!used.has(cursor)) missed++;
        cursor++;
      }
      if (missed) report((r) => ({ ...r, missed: r.missed + missed }));
      return time;
    }
    report({ hit: 0, wrong: 0, missed: 0 });
    const timer = window.setInterval(() => {
      if (pianoPlayer.isPlaying) scan();
    }, 60);
    function midi(e: MIDIMessageEvent) {
      const [status, pitch, velocity] = e.data ?? [];
      if ((status & 240) !== 144 || !velocity) return;
      if (!pianoPlayer.isPlaying) {
        report((r) => ({ ...r, last: pitch, ms: undefined }));
        return;
      }
      const at = scan();
      let match = -1;
      for (let i = cursor; i < events.length && events[i].s <= at + tolerance; i++) {
        if (
          events[i].p === pitch &&
          !used.has(i) &&
          (match < 0 || Math.abs(events[i].s - at) < Math.abs(events[match].s - at))
        )
          match = i;
      }
      if (match !== -1) used.add(match);
      report((r) => ({
        ...r,
        hit: r.hit + Number(match >= 0),
        wrong: r.wrong + Number(match < 0),
        last: pitch,
        ms: match >= 0 ? Math.round((1000 * (at - events[match].s)) / rate) : NaN,
      }));
    }
    port.addEventListener('midimessage', midi);
    return () => {
      clearInterval(timer);
      port.removeEventListener('midimessage', midi);
    };
  }, [port, notes, round, rate, from, to]);
  return (
    <div className="midi-response">
      {'requestMIDIAccess' in navigator ? (
        <Button variant="outline" disabled={pending} onClick={enable}>
          {access ? <Unplug /> : <Cable />}
          {access ? t('断开键盘') : t('连接 MIDI 键盘')}
        </Button>
      ) : (
        <span>{t('此浏览器不支持 MIDI 键盘。')}</span>
      )}
      {error && <p role="alert">{t('无法连接键盘，请检查浏览器的 MIDI 权限。')}</p>}
      {access && !port && <span role="status">{t('等待连接 MIDI 键盘…')}</span>}
      {port && (
        <>
          <Select aria-label={t('MIDI 输入')} value={port.id} onValueChange={select}>
            {ports.map((p) => (
              <SelectOption key={p.id} value={p.id}>
                {p.name || p.id}
              </SelectOption>
            ))}
          </Select>
          <span className="midi-stats">
            {t('弹对 {0} · 弹错 {1} · 漏弹 {2}', result.hit, result.wrong, result.missed)}
          </span>
          <output>
            {result.last === undefined
              ? t('播放后跟着谱面弹奏')
              : pitchName(result.last) +
                ' · ' +
                (result.ms === undefined
                  ? t('已连接')
                  : Number.isNaN(result.ms)
                    ? t('未匹配')
                    : Math.abs(result.ms) <= 60
                      ? t('正好')
                      : result.ms < 0
                        ? t('提前 {0} ms', -result.ms)
                        : t('稍迟 {0} ms', result.ms))}
          </output>
        </>
      )}
    </div>
  );
}

export function Practice({
  range,
  bars,
  beats,
  notes,
  change,
}: {
  range: Range;
  bars: MeasureTime[];
  beats: Beat[];
  notes: SimpleNote[];
  change: (range: Range) => void;
}) {
  const midi = useStudioStore((s) => s.scoreMidi)!;
  const [side, hand] = useState<Hand>('both');
  const [rate, speed] = useState(80);
  const [loop, repeat] = useState(true);
  const [click, tick] = useState(false);
  const [step, increase] = useState(false);
  const [round, turn] = useState(1);
  const { hand: which, estimated } = useMemo(() => handsFor(midi, notes), [midi, notes]);
  const target = useMemo(
    () => notes.filter((n) => n.ch !== 9 && (side === 'both' || which.get(n) === side)),
    [notes, side, which],
  );
  const from = bars[range.first].start,
    to = bars[range.last].end;
  useEffect(() => {
    turn(1);
  }, [side, from, to]);
  useEffect(() => {
    if (to <= from) return;
    pianoPlayer.configureWindow({
      from,
      to,
      repeat: loop,
      step: step ? 0.05 : 0,
      rate: rate / 100,
      beats: click ? beats : [],
      include: (n) => side === 'both' || which.get(n) === side,
      onRepeat: (next) => {
        turn((r) => r + 1);
        speed(Math.round(next * 100));
      },
    });
  }, [from, to, side, loop, rate, step, click, beats, which]);
  useEffect(
    () => () => {
      const studio = useStudioStore.getState();
      if (studio.isPlaying && studio.scoreMidi === midi) studio.togglePlay();
      pianoPlayer.configureWindow(null);
    },
    [midi],
  );
  const changeSpeed = (value: number) => speed(Math.min(100, Math.max(30, value)));
  return (
    <section className="practice-tools" aria-label={t('练琴模式')}>
      <div className="practice-row">
        <div className="music-tabs" role="group" aria-label={t('分手练习')}>
          {(['both', 'left', 'right'] as const).map((key) => (
            <Button key={key} variant="ghost" aria-pressed={side === key} onClick={() => hand(key)}>
              {key === 'both' ? t('双手') : key === 'left' ? t('左手') : t('右手')}
            </Button>
          ))}
        </div>
        <BarRange range={range} count={bars.length} change={change} />
        <Button variant="outline" aria-pressed={loop} onClick={() => repeat((v) => !v)}>
          <Repeat2 />
          {t('循环')}
          {loop ? ' · ' + round : ''}
        </Button>
      </div>
      <div className="practice-row">
        <div className="tempo-control">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('减速')}
            disabled={rate <= 30}
            onClick={() => changeSpeed(rate - 5)}
          >
            <Minus />
          </Button>
          <Slider
            min={30}
            max={100}
            step={5}
            aria-label={t('练习速度')}
            value={rate}
            onChange={(e) => changeSpeed(e.currentTarget.valueAsNumber)}
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('加速')}
            disabled={rate >= 100}
            onClick={() => changeSpeed(rate + 5)}
          >
            <Plus />
          </Button>
          <b>{rate}%</b>
        </div>
        <Button variant="outline" aria-pressed={click} onClick={() => tick((v) => !v)}>
          <Timer />
          {t('节拍器')}
        </Button>
        <Button
          variant="outline"
          aria-pressed={step && loop}
          disabled={!loop}
          onClick={() => increase((v) => !v)}
        >
          <TrendingUp />
          {t('每轮提速 5%')}
        </Button>
      </div>
      {side !== 'both' && estimated && (
        <p className="muted">{t('缺少分手标记的音符按中央 C 估算左右手。')}</p>
      )}
      {!target.some((n) => n.s >= from - 0.005 && n.s < to) && (
        <p role="status">{t('这一段没有所选声部的音符。')}</p>
      )}
      <MidiFeedback notes={target} round={round} rate={rate / 100} from={from} to={to} />
    </section>
  );
}
