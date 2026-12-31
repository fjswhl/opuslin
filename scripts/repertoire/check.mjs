// Offline batch preflight. Import the product's TypeScript engine, including its
// LilyPond MIDI settings, without starting Vite, Chrome or an audio clock.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';
import { DOMParser } from 'linkedom';

const { values, positionals: files } = parseArgs({
  allowPositionals: true,
  options: {
    reference: { type: 'string' },
    'strict-ornaments': { type: 'boolean' },
    'strict-layout': { type: 'boolean' },
    'expect-ornaments': { type: 'string' },
    help: { type: 'boolean', short: 'h' },
  },
});
const expected = values['expect-ornaments'];
if (
  values.help ||
  !files.length ||
  (expected !== undefined && (files.length !== 1 || !/^\d+$/.test(expected))) ||
  (values.reference !== undefined && (files.length !== 1 || !/\.midi?$/i.test(values.reference)))
) {
  console.log(
    'npm run scores:check -- [--strict-ornaments] [--strict-layout] SCORE [SCORE ...]\nnpm run scores:check -- SCORE [--expect-ornaments N] [--reference EDITION.mid]',
  );
  process.exit(values.help ? 0 : 2);
}

globalThis.DOMParser = DOMParser;
const { outputFiles } = await build({
  stdin: {
    contents: `export { parseDirectScoreFile } from './scoreImport';
               export { isTrilledTurn, playOrnaments } from './ornaments';
               export { BrowserLilyPondEngine } from './lilypond';`,
    resolveDir: fileURLToPath(new URL('../../src/engine/', import.meta.url)),
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  target: 'node24',
  loader: { '.ily': 'text', '.woff2': 'dataurl' },
  // The compiler locates its WASM assets relative to its own module URL.
  plugins: [
    {
      name: 'local-lilypond',
      setup(b) {
        b.onResolve({ filter: /^@sightread\/lilypond-wasm$/ }, () => ({
          path: import.meta.resolve('@sightread/lilypond-wasm'),
          external: true,
        }));
        // Offline score checks do not render UI copy; stub Vite virtual locale modules.
        b.onResolve({ filter: /^virtual:i18n-locale\// }, (args) => ({
          path: args.path,
          namespace: 'i18n-stub',
        }));
        b.onLoad({ filter: /.*/, namespace: 'i18n-stub' }, () => ({
          contents: 'export default {};',
          loader: 'js',
        }));
      },
    },
  ],
  logOverride: { 'duplicate-object-key': 'silent' },
});
const engine = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
);
const lilypond = new engine.BrowserLilyPondEngine();
const sha = (data) => createHash('sha256').update(data).digest('hex');

// Compare the source's lower bound with the mapped plan, then realize each sign
// on the original score clock. Repeats may legitimately add more occurrences.
function auditOrnaments(score, midi) {
  const plan = score.ornaments ?? [];
  const issues = [];
  const printed = plan.filter((m) => m.printed).length;
  // The MIDI pass sees note-attached signs after expansion of variables,
  // repeats and tags. Raw source also contains definitions used only for layout.
  const linked = plan.reduce((count, mark) => count + 1 + (mark.continuations ?? 0), 0);
  if (score.ornamentEvents > linked) issues.push('Review unlinked LilyPond ornaments');
  if (score.musicXmlText) {
    const doc = new DOMParser().parseFromString(score.musicXmlText, 'application/xml');
    const ornaments = Array.from(doc.querySelectorAll('note > notations > ornaments'));
    // One head can carry two competing editorial readings. Repeats may
    // mask a dropped sign if we only compare totals with the playback plan.
    const supported = [
      'trill-mark',
      'inverted-mordent',
      'mordent',
      'turn',
      'inverted-turn',
      'tremolo',
    ];
    const marked = new Set();
    let stacked = 0;
    for (const group of ornaments) {
      const note = group.closest('note');
      if (engine.isTrilledTurn(group, score.composer)) {
        marked.add(note);
        continue;
      }
      for (const sign of group.children) {
        if (!supported.includes(sign.tagName)) continue;
        if (marked.has(note)) stacked++;
        marked.add(note);
      }
    }
    if (stacked) issues.push('Review stacked MusicXML ornaments: ' + stacked);
    // Count distinct written heads. Repeat passes must not hide an unmatched
    // tremolo, a competing sign or an unlinked sign on a tied continuation.
    if (marked.size > score.linkedOrnamentNotes || marked.size > linked)
      issues.push('Review unlinked MusicXML ornaments');
    const extra = new Set(
      ornaments
        .flatMap((o) => Array.from(o.children, (el) => el.tagName))
        .filter(
          (tag) => !supported.includes(tag) && !['wavy-line', 'accidental-mark'].includes(tag),
        ),
    );
    for (const tag of extra) issues.push('Review unsupported ornament ' + tag);
  }
  const notes = midi.tracks
    .flatMap((t) => t.notes)
    .sort((a, b) => a.ticks - b.ticks || a.midi - b.midi)
    .map((n) => ({ p: n.midi, s: n.time, d: n.duration, v: Math.round(n.velocity * 127) }));
  const rendered = engine.playOrnaments(notes, plan, 0, 0, (m, hits) => {
    if (
      hits.length < 2 ||
      hits.some((h, i) => !Number.isFinite(h.s) || (i && h.s <= hits[i - 1].s))
    )
      issues.push('Check ' + m.kind + ' at note index ' + m.index);
  });
  return { printed, extraAttacks: rendered.length - notes.length, issues };
}

function directChild(el, tag) {
  for (const child of Array.from(el.children ?? [])) {
    if (child.tagName === tag) return child;
  }
  return null;
}

// Catch MusicXML engraving/MuseScore export defects that explode OSMD vertical layout,
// leave cross-voice hairpins or 8va brackets unclosed, or clutter systems with machine playback marks.
function auditLayout(score) {
  const issues = [];
  if (!score.musicXmlText) return { issues };
  const doc = new DOMParser().parseFromString(score.musicXmlText, 'application/xml');
  let badHiddenRests = 0,
    badVisibleRests = 0,
    crossVoiceWedges = 0,
    unclosedWedges = 0;
  let offpageTempos = 0,
    extremeMetronomes = 0,
    crowdedMetronomeBars = 0;
  let stackedOctaveShifts = 0,
    unclosedOctaveShifts = 0,
    offpageOctaveShifts = 0;
  let strayWords = 0,
    extremeDistances = 0;

  for (const part of Array.from(doc.querySelectorAll('part'))) {
    const openWedges = new Set();
    const activeOctaveShifts = new Map(); // staff -> Map<num, type>
    for (const measure of Array.from(part.querySelectorAll('measure'))) {
      let tick = 0;
      const strayStops = [];
      let barMetronomes = 0;
      for (const child of Array.from(measure.children ?? [])) {
        const tag = child.tagName;
        if (tag === 'print') {
          for (const sd of Array.from(child.querySelectorAll('staff-distance'))) {
            if (parseFloat(sd.textContent || '0') > 200) extremeDistances++;
          }
          for (const td of Array.from(child.querySelectorAll('top-system-distance'))) {
            if (parseFloat(td.textContent || '0') > 300) extremeDistances++;
          }
          for (const sy of Array.from(child.querySelectorAll('system-distance'))) {
            if (parseFloat(sy.textContent || '0') > 400) extremeDistances++;
          }
        } else if (tag === 'note') {
          const rest = directChild(child, 'rest');
          if (rest) {
            const octEl = directChild(rest, 'display-octave');
            if (octEl) {
              const oct = Number.parseInt(octEl.textContent?.trim() ?? '', 10);
              const hidden = child.getAttribute('print-object') === 'no';
              if (Number.isFinite(oct) && (oct < 1 || oct > 7)) {
                if (hidden) badHiddenRests++;
                else badVisibleRests++;
              }
            }
          }
          if (!directChild(child, 'chord') && !directChild(child, 'grace')) {
            tick +=
              Number.parseInt(directChild(child, 'duration')?.textContent?.trim() ?? '0', 10) || 0;
          }
        } else if (tag === 'forward') {
          tick +=
            Number.parseInt(directChild(child, 'duration')?.textContent?.trim() ?? '0', 10) || 0;
        } else if (tag === 'backup') {
          tick = Math.max(
            0,
            tick -
              (Number.parseInt(directChild(child, 'duration')?.textContent?.trim() ?? '0', 10) ||
                0),
          );
        } else if (tag === 'direction') {
          const staff = directChild(child, 'staff')?.textContent?.trim() || '1';
          const dirChildren = Array.from(child.children ?? []);
          const dirTypes = dirChildren.filter((el) => el.tagName === 'direction-type');
          const hasSoundTempo = dirChildren.some(
            (el) => el.tagName === 'sound' && el.hasAttribute('tempo'),
          );
          for (const dt of dirTypes) {
            const items = Array.from(dt.children ?? []);
            if (items.length && items.every((el) => el.tagName === 'words')) {
              const combined = items
                .map((el) => el.textContent ?? '')
                .join('')
                .trim();
              if (combined === '.' || /[@#]{3,}/.test(combined)) strayWords++;
            }
            for (const el of items) {
              if (el.tagName === 'words' || el.tagName === 'metronome') {
                const ry = Math.abs(parseFloat(el.getAttribute('relative-y') ?? '0'));
                const dy = Math.abs(parseFloat(el.getAttribute('default-y') ?? '0'));
                const rx = Math.abs(parseFloat(el.getAttribute('relative-x') ?? '0'));
                if (
                  hasSoundTempo &&
                  dirTypes.length === 1 &&
                  items.length === 1 &&
                  (ry >= 260 || dy >= 300 || (rx >= 400 && ry >= 100))
                ) {
                  offpageTempos++;
                } else if (el.tagName === 'words' && dy >= 300) {
                  extremeDistances++;
                }
                if (el.tagName === 'metronome') {
                  barMetronomes++;
                  const bpm = parseFloat(directChild(el, 'per-minute')?.textContent ?? '');
                  if (Number.isFinite(bpm) && (bpm < 15 || bpm > 320)) extremeMetronomes++;
                }
              } else if (el.tagName === 'pedal') {
                if (Math.abs(parseFloat(el.getAttribute('default-y') ?? '0')) >= 300)
                  extremeDistances++;
              } else if (el.tagName === 'wedge') {
                const type = el.getAttribute('type')?.trim().toLowerCase();
                const num = el.getAttribute('number')?.trim() || '1';
                const key = `${staff}:${num}`;
                if (type === 'crescendo' || type === 'diminuendo') {
                  openWedges.add(key);
                  const idx = strayStops.findIndex((s) => s.key === key && s.tick > tick);
                  if (idx >= 0) {
                    crossVoiceWedges++;
                    strayStops.splice(idx, 1);
                    openWedges.delete(key);
                  }
                } else if (type === 'stop') {
                  if (openWedges.has(key)) openWedges.delete(key);
                  else strayStops.push({ key, tick });
                }
              } else if (el.tagName === 'octave-shift') {
                const type = el.getAttribute('type')?.trim().toLowerCase();
                const num = el.getAttribute('number')?.trim() || '1';
                if (!activeOctaveShifts.has(staff)) activeOctaveShifts.set(staff, new Map());
                const staffMap = activeOctaveShifts.get(staff);
                if (type === 'up' || type === 'down') {
                  if (Math.abs(parseFloat(el.getAttribute('default-y') ?? '0')) >= 300)
                    offpageOctaveShifts++;
                  if ([...staffMap.values()].includes(type)) stackedOctaveShifts++;
                  staffMap.set(num, type);
                } else if (type === 'stop') {
                  staffMap.delete(num);
                }
              }
            }
          }
        }
      }
      if (barMetronomes >= 3) crowdedMetronomeBars++;
    }
    unclosedWedges += openWedges.size;
    for (const staffMap of activeOctaveShifts.values()) unclosedOctaveShifts += staffMap.size;
  }

  if (badHiddenRests)
    issues.push(`Hidden rests with out-of-range display-octave: ${badHiddenRests}`);
  if (badVisibleRests)
    issues.push(`Visible rests with out-of-range display-octave: ${badVisibleRests}`);
  if (crossVoiceWedges) issues.push(`Cross-voice wedge stop before start: ${crossVoiceWedges}`);
  if (unclosedWedges) issues.push(`Unclosed wedges at end of part: ${unclosedWedges}`);
  if (offpageTempos) issues.push(`Off-page dragged tempo directions: ${offpageTempos}`);
  if (extremeMetronomes)
    issues.push(`Extreme machine metronome BPM (<15 or >320): ${extremeMetronomes}`);
  if (crowdedMetronomeBars)
    issues.push(`Measures with >=3 metronome marks: ${crowdedMetronomeBars}`);
  if (stackedOctaveShifts)
    issues.push(`Stacked duplicate octave-shift spanners: ${stackedOctaveShifts}`);
  if (unclosedOctaveShifts) issues.push(`Unclosed octave-shift spanners: ${unclosedOctaveShifts}`);
  if (offpageOctaveShifts)
    issues.push(`Off-page octave-shift default-y (>=300): ${offpageOctaveShifts}`);
  if (strayWords) issues.push(`Stray placeholder or debug words: ${strayWords}`);
  if (extremeDistances)
    issues.push(`Extreme staff/system/mark layout distances: ${extremeDistances}`);
  return { issues };
}

async function load(path) {
  const bytes = await readFile(path);
  const score =
    extname(path).toLowerCase() === '.ly'
      ? await lilypond.compile(bytes.toString('utf8'))
      : await engine.parseDirectScoreFile(new File([bytes], basename(path)));
  const midi = score.scoreMidi ?? score.midi;
  const notes = midi.tracks
    .flatMap((track) => track.notes)
    .sort((a, b) => a.ticks - b.ticks || a.midi - b.midi || a.durationTicks - b.durationTicks);
  if (!notes.length || !(midi.duration > 0)) throw new Error('No playable notes');
  const events = notes.map((n) => [
    n.midi,
    n.ticks / midi.header.ppq,
    n.durationTicks / midi.header.ppq,
  ]);
  return {
    events,
    summary: {
      file: basename(path),
      sha256: sha(bytes),
      notes: events.length,
      seconds: Number(midi.duration.toFixed(2)),
      ornaments: score.ornaments?.length ?? 0,
      ornamentCheck: auditOrnaments(score, midi),
      layoutCheck: auditLayout(score),
      pitchHash: sha(Uint8Array.from(events, (row) => row[0])),
      eventHash: sha(JSON.stringify(events)),
    },
  };
}

// Compare simultaneous notes as multisets, without a tolerance or alignment shift.
// Exact fractions with the same musical value normalize to the same JS number.
function difference(expected, actual, fields) {
  const remaining = new Map();
  const key = (row) => row.slice(0, fields).join('/');
  for (const row of actual) remaining.set(key(row), (remaining.get(key(row)) ?? 0) + 1);
  const missing = [];
  let matched = 0;
  for (const row of expected) {
    const k = key(row);
    if (remaining.get(k)) {
      remaining.set(k, remaining.get(k) - 1);
      matched++;
    } else if (missing.length < 10) missing.push(row.slice(0, fields));
  }
  return {
    matched,
    missing: expected.length - matched,
    extra: actual.length - matched,
    firstMissing: missing,
  };
}

async function check() {
  const reference = values.reference ? await load(values.reference) : null;
  if (reference) console.log(JSON.stringify({ reference: reference.summary }));
  for (const file of files) {
    try {
      if (!/\.(ly|mxl|musicxml|xml)$/i.test(file))
        throw new Error('Expected MusicXML, MXL or LilyPond');
      const { summary, events } = await load(file);
      if (reference) {
        summary.pitchOnset = difference(reference.events, events, 2);
        summary.pitchOnsetDuration = difference(reference.events, events, 3);
        summary.firstExtra = difference(events, reference.events, 3).firstMissing;
      }
      if (expected !== undefined && summary.ornaments !== Number(expected))
        summary.ornamentCheck.issues.push(
          'Expected ' + expected + ' ornaments, found ' + summary.ornaments,
        );
      if (
        (values['strict-ornaments'] || expected !== undefined) &&
        summary.ornamentCheck.issues.length
      )
        process.exitCode = 1;
      if (values['strict-layout'] && summary.layoutCheck.issues.length) process.exitCode = 1;
      console.log(JSON.stringify(summary));
    } catch (error) {
      process.exitCode = 1;
      console.log(
        JSON.stringify({
          file: basename(file),
          error: String(error.message ?? error).slice(0, 400),
        }),
      );
    }
  }
}
check().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
