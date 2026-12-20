import type { ScoreMark } from './types';

// Fractions of a quarter note, never MIDI ticks or performance seconds.
export interface Direction {
  at: number;
  staff?: string;
  voice?: string;
  dynamic?: string;
  velocity?: number;
  wedge?: number;
  words?: string;
  entry?: number;
}
export interface MarkedAttack {
  at: number;
  staff: string;
  voice: string;
  mark: ScoreMark;
  velocity?: number;
  grace?: boolean | object;
  explicitVelocity?: number;
}
export interface WrittenRest {
  at: number;
  length: number;
  voice: number;
  fermata?: boolean;
}

// Same axes as the HAN + GRU checkpoint. A word without a metronome
// marking supplies a starting estimate, never overrides a written number.
const tempoTerms: Record<string, [number, number]> = {
  grave: [-0.9, 44],
  lento: [-0.9, 52],
  largo: [-0.7, 54],
  larghetto: [-0.6, 62],
  adagio: [-0.6, 66],
  adagietto: [-0.5, 72],
  andante: [-0.5, 80],
  andantino: [-0.4, 88],
  moderato: [0, 100],
  allegretto: [0.3, 112],
  allegro: [0.5, 132],
  vivace: [0.6, 152],
  vivacissimo: [0.8, 172],
  presto: [0.8, 180],
  prestissimo: [0.9, 200],
  maestoso: [-0.2, 88],
  lent: [-0.9, 52],
  vif: [0.6, 144],
  langsam: [-0.7, 60],
  schnell: [0.6, 144],
};
const dynamics: Record<string, [number, number]> = {
  pppp: [-1, 0.16],
  ppp: [-0.9, 0.22],
  pp: [-0.7, 0.32],
  p: [-0.4, 0.44],
  mp: [-0.2, 0.56],
  mf: [0.2, 0.68],
  f: [0.4, 0.8],
  ff: [0.7, 0.9],
  fff: [0.9, 0.98],
  ffff: [1, 1],
};
const emphasis: Record<string, number> = {
  sf: 0.5,
  sfz: 0.7,
  sffz: 0.9,
  fz: 0.6,
  rfz: 0.6,
  rf: 0.5,
  fp: 0.5,
  sfp: 0.5,
  sfpp: 0.5,
};

const danceTempoTerms: Record<string, [number, number]> = {
  valse: [0.55, 168],
  waltz: [0.55, 168],
};

function tempoTerm(words: string): [number, number] | undefined {
  const lower = words.toLowerCase();
  // Relative section modifiers ("più lento", "meno allegro", "più vivace")
  // adjust relative motion in readDirection rather than setting an absolute
  // movement tempo like "Lento = 52 BPM".
  const stripped = lower.replace(/\b(pi[uù]|meno)\s+[a-zé]+\b/g, ' ');
  const tokens = stripped.split(/[^a-zé]+/);
  const key = tokens.find((k) => Object.hasOwn(tempoTerms, k));
  if (key) {
    const [axis, bpm] = tempoTerms[key];
    const intense = /\b(molto|assai|con\s+fuoco)\b/.test(lower);
    if (intense) {
      if (key === 'vivace') return [0.78, 192];
      if (key === 'allegro') return [0.64, 152];
      if (key === 'presto') return [0.88, 196];
      if (key === 'adagio') return [-0.75, 58];
      if (key === 'lento') return [-0.95, 46];
    }
    return [axis, bpm];
  }
  const danceKey = tokens.find((k) => Object.hasOwn(danceTempoTerms, k));
  if (
    danceKey &&
    !/\b(lente|triste|sostenuto|melancol\w*|funebr\w*|da\s+capo|dal\s+segno|al\s+fine)\b/.test(lower)
  ) {
    return danceTempoTerms[danceKey];
  }
  return undefined;
}
export function wordTempo(words: string) {
  const term = tempoTerm(words);
  if (term) return term[1];
}

interface State {
  level?: { at: number; value: number; velocity: number };
  shape?: { at: number; value: number };
  accent?: { at: number; value: number };
  tempo?: { at: number; vector: number[]; estimate?: number };
  rubato?: number;
}

// Tempo text applies to the ensemble. Text dynamics stay with their
// written staff or voice, including directions combining the two.
export function addWords(events: Direction[], at: number, words: string, staff?: string, voice?: string) {
  const text = words.toLowerCase().trim().replaceAll('.', '');
  const dynamic = text.match(/^(?:p{1,4}|f{1,4}|m[pf]|sfz?|sffz|sfp{1,2}|fp|rfz?|fz)\b/)?.[0];
  const wedge = /\b(cresc|crescendo)\b/.test(text)
    ? 1
    : /\b(dim|dimin|diminuendo|decresc|decrescendo|morendo)\b/.test(text)
      ? -1
      : undefined;
  if (dynamic || wedge) events.push({ at, staff, voice, dynamic, wedge });
  events.push({ at, words: text });
}

function readDirection(s: State, d: Direction) {
  const { at } = d;
  const words = d.words?.trim().toLowerCase().replaceAll('.', '') ?? '';
  const label = d.dynamic?.toLowerCase() ?? '';
  const attack = Object.hasOwn(emphasis, label) ? emphasis[label] : 0;
  if (attack) s.accent = { at, value: attack };
  const level = /^(sf|f)p$/.test(label) ? 'p' : label === 'sfpp' ? 'pp' : label;
  const pair = Object.hasOwn(dynamics, level) ? dynamics[level] : undefined;
  if (pair || (d.velocity != null && !attack)) {
    // Prefer the calibrated printed-dynamic curve when a standard dynamic mark
    // is present; MusicXML converters often emit overly quiet <sound dynamics>
    // percentages (e.g. p=44 -> vel 40, pp=31 -> vel 28).
    const velocity = pair?.[1] ?? d.velocity!;
    s.level = { at, velocity, value: pair?.[0] ?? velocityFeature(velocity) };
    s.shape = { at, value: 0 };
  }
  const wedge = d.wedge;
  if (wedge != null) s.shape = { at, value: wedge * 0.7 };
  if (!words) return;
  const term = tempoTerm(words);
  const absolute = term ? term[0] : (s.tempo?.vector[0] ?? 0);
  const relative = /pi[uù]\s+(mosso|vivo|vivace|allegro|presto|animato|agitato)|un poco mosso/.test(words)
    ? 0.6
    : /meno\s+(mosso|vivo|vivace|allegro|presto|animato)|calmato|pi[uù]\s+(lento|adagio|andante|calmo|tranquillo)/.test(words)
      ? -0.6
      : /agitato/.test(words)
        ? 0.4
        : /\banimato\b/.test(words)
          ? 0.35
          : 0;
  const ramp = /\b(rit|ritard\w*|rall\w*|allarg\w*|slarg\w*)\b/.test(words)
    ? -0.5
    : /\b(acc|accel\w*|stringendo|animant)\b|animé/.test(words)
      ? 0.5
      : 0;
  const hold = /\briten\w*/.test(words) ? -0.5 : 0;
  if (/\b(rubato|espress\w*|espr|cantabile|dolce|con\s+espressione|parlando|a\s+piacere|ad\s+lib\w*|liberamente|appassionato|affettuoso)\b/.test(words)) {
    s.rubato = 1;
  }
  if (/\b(a\s+tempo|tempo\s+(primo|i)|senza\s+rubato|rigoroso|strict|in\s+tempo)\b/.test(words)) {
    s.rubato = 0;
  }
  if (term || relative || ramp || hold || /\ba tempo\b|tempo (primo|i)\b/.test(words)) {
    s.tempo = { at, estimate: term ? term[1] : s.tempo?.estimate, vector: [absolute, relative, ramp, hold, 0] };
  }
}

export function velocityFeature(velocity: number) {
  return Math.max(-1, Math.min(1, (velocity - 0.62) * 2.15));
}

// Resolve by musical time after backup/forward, not by document order.
// Traverse each distinct scope once so a staff-specific piano cannot leak
// into another stave. Save a snapshot immediately before each repeat entry.
export function applyDirections(attacks: MarkedAttack[], events: Direction[], opening?: string, estimateTempo = false) {
  const initial: State = {};
  if (opening) readDirection(initial, { at: 0, words: opening });
  const order = (a: Direction, b: Direction) => a.at - b.at || Number(b.entry != null) - Number(a.entry != null);
  events.sort(order);
  const scopes = new Map<string, { state: State; next: number; entries: Map<number, State>; events: Direction[] }>();
  for (const n of attacks) {
    const id = n.staff + '/' + n.voice;
    let scope = scopes.get(id);
    if (!scope) {
      const relevant = events.filter((e) => (!e.staff || e.staff === n.staff) && (!e.voice || e.voice === n.voice));
      scope = { state: { ...initial }, next: 0, entries: new Map(), events: relevant };
      scopes.set(id, scope);
    }
    while (scope.next < scope.events.length && scope.events[scope.next].at <= n.at + 1e-7) {
      const event = scope.events[scope.next++];
      if (event.entry == null) readDirection(scope.state, event);
      else {
        const saved = scope.entries.get(event.entry);
        if (!saved) scope.entries.set(event.entry, { ...scope.state });
        else {
          const { level, shape, tempo, rubato } = saved;
          const at = event.at;
          scope.state = {
            level: level && { ...level, at },
            shape: shape && { ...shape, at },
            tempo: tempo && { ...tempo, at },
            rubato,
          };
        }
      }
    }
    const { level, shape, tempo, accent, rubato } = scope.state;
    const { mark, at } = n;
    if (level) {
      mark.dynamic = level.value;
      mark.dynamicStart = Math.min(at, level.at);
      if (n.velocity != null) n.velocity = level.velocity;
    }
    if (n.explicitVelocity != null) {
      mark.dynamic = velocityFeature(n.explicitVelocity);
      mark.dynamicStart = at;
      n.velocity = n.explicitVelocity;
    }
    const transient = accent && Math.abs(accent.at - at) < 1e-6 ? accent.value : 0;
    if (shape?.value || transient) mark.dynamicShape = [shape?.value ?? 0, transient, 0];
    if (tempo) {
      if (estimateTempo) mark.tempoHint = tempo.estimate;
      mark.tempoWords = tempo.vector;
      mark.directionStart = tempo.at;
    }
    if (rubato) mark.rubatoExpr = rubato;
  }
}

// Mark interior notes even when the score encodes only the two ends.
// Group simultaneous chord tones before advancing any per-voice state.
export function completePhrases(attacks: MarkedAttack[], rests: WrittenRest[]) {
  const voices = new Map<number, MarkedAttack[][]>();
  for (const n of attacks) {
    const id = n.mark.voice;
    if (!voices.has(id)) voices.set(id, []);
    const groups = voices.get(id)!;
    if (groups.at(-1)?.[0].at !== n.at) groups.push([]);
    groups.at(-1)!.push(n);
  }
  for (const groups of voices.values()) {
    let slurs = 0,
      beams = 0,
      grace = 0;
    for (const group of groups) {
      const any = (index: number) => group.some((n) => n.mark.slurBeam[index]);
      const start = any(0),
        end = any(2),
        begin = any(3),
        stop = any(5);
      for (const { mark } of group) {
        if (slurs && !start && !end) mark.slurBeam[1] = 1;
        if (beams && !begin && !stop) mark.slurBeam[4] = 1;
      }
      slurs = Math.max(0, slurs - Number(end)) + Number(start);
      beams = Math.max(0, beams - Number(stop)) + Number(begin);
    }
    for (let i = groups.length - 1; i >= 0; --i) {
      const group = groups[i];
      if (!group[0].grace) {
        grace = 0;
        continue;
      }
      if (!grace) for (const n of groups[i + 1] ?? []) n.mark.afterGrace = true;
      grace--;
      for (const n of group) n.mark.graceOrder = grace;
    }
  }
  for (const r of rests) {
    const groups = voices.get(r.voice);
    if (!groups) continue;
    let lo = 0,
      hi = groups.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (groups[mid][0].at < r.at) lo = mid + 1;
      else hi = mid;
    }
    for (const { mark } of groups[lo - 1] ?? []) {
      mark.followingRest = (mark.followingRest ?? 0) + r.length;
      if (r.fermata) mark.fermataRest = true;
    }
  }
}
