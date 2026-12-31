import { keyNames, modalKeys } from './harmony';
import { convertMidiToMusicXml } from './midiToMusicXml';
import { mod, modes, xmlMode, type Arrangement } from './modes';
import { planMode, type ModePlan } from './modePlan';
import { arrangeXml } from './modeXml';
import { indexHolds } from './performance/holds';
import type { PerformanceMarks } from './performance/types';
import { preparePiece } from './piece';
import { parseMusicXmlFile, summarizeMidi, type ImportedScoreData } from './scoreImport';
import { scoreMidiBytes } from './takeMidi';
import type { Edition } from './transpose';

function signatures(plan: ModePlan) {
  return plan.keys.map(({ ticks, target }) => ({
    ticks,
    key: keyNames[7 + target.key],
    scale: target.minor ? 'minor' : 'major',
  }));
}

function reEngrave(
  original: Edition,
  plan: ModePlan,
  fileName: string,
  indices: number[],
): ImportedScoreData {
  const { piece, importedScore, lyCode } = original;
  const midi = piece.scoreMidi.clone();
  const performanceMarks: PerformanceMarks = new Map();
  midi.tracks.forEach((track, i) => {
    track.notes.forEach((note, j) => {
      const n = piece.scoreMidi.tracks[i].notes[j];
      note.midi = plan.pitches.get(n)!;
      const mark = piece.performanceMarks?.get(n);
      if (mark) performanceMarks.set(note, mark);
    });
  });
  midi.header.keySignatures = signatures(plan);
  indexHolds(midi, performanceMarks);
  const composer = importedScore?.composer ?? lyCode.match(/\bcomposer\s*=\s*"([^"]+)"/)?.[1] ?? '';
  const title =
    importedScore?.title ??
    lyCode.match(/\btitle\s*=\s*"([^"]+)"/)?.[1] ??
    original.source.name.replace(/\.[^.]+$/, '');
  const xml = convertMidiToMusicXml(scoreMidiBytes(midi), {
    title,
    creator: composer,
    divisions: 12,
  }).replace(/<mode>(major|minor)<\/mode>/g, '<mode>' + xmlMode(plan.mode) + '</mode>');
  const ornaments = piece.ornaments.map((mark) => {
    const note = plan.notes[mark.index];
    const pitch = plan.pitches.get(note)!;
    const map = (p: number) => {
      let to = plan.map(p, note.ticks);
      if (to === pitch && p !== note.midi) {
        // A trill or turn must keep moving, even when its chromatic
        // neighbour would otherwise map to the main note itself.
        const tonic = plan.at(note.ticks).tonic + plan.semitones;
        do {
          to += Math.sign(p - note.midi);
        } while (
          modes[plan.mode].scale.length === 5 &&
          !modes[plan.mode].scale.includes(mod(to - tonic))
        );
      }
      return Math.max(21, Math.min(108, to));
    };
    const index = (i?: number) => (i === undefined ? undefined : indices[i]);
    return {
      ...mark,
      pitch,
      index: indices[mark.index],
      previous: index(mark.previous),
      next: index(mark.next),
      upper: map(mark.upper),
      lower: map(mark.lower),
      approach: mark.approach === undefined ? undefined : map(mark.approach),
      departure: mark.departure === undefined ? undefined : map(mark.departure),
      tailTurn: mark.tailTurn && {
        ...mark.tailTurn,
        upper: map(mark.tailTurn.upper),
        lower: map(mark.tailTurn.lower),
      },
    };
  });
  return {
    kind: 'musicxml',
    fileName,
    title,
    composer,
    midi,
    rawAnnotations: piece.rawAnnotations,
    musicXmlText: xml,
    performanceMarks,
    ornaments,
    ...summarizeMidi(midi),
  };
}

export async function arrangeEdition(
  original: Edition,
  semitones: number,
  arrangement: Arrangement,
  signal: AbortSignal,
): Promise<Edition> {
  const plan = planMode(original, semitones, arrangement);
  const { importedScore: input } = original;
  const name =
    original.source.name.replace(/\.[^.]+$/, '') + '-' + semitones + '-' + plan.mode + '.musicxml';
  // Preserve the model's original rhythm and touch even when two voices
  // exchange pitch order or a pentatonic reduction produces a unison.
  const order = plan.notes
    .map((n, i) => ({ i, p: plan.pitches.get(n)!, ticks: n.ticks, duration: n.durationTicks }))
    .sort((a, b) => a.ticks - b.ticks || a.p - b.p);
  const indices: number[] = [];
  order.forEach(({ i }, j) => {
    indices[i] = j;
  });
  let importedScore: ImportedScoreData;
  let source: File;
  if (input?.musicXmlText && input.xmlPositions) {
    const xml = arrangeXml(input.musicXmlText, plan, input.xmlPositions.harmonyTicks);
    source = new File([xml], name);
    importedScore = await parseMusicXmlFile(source);
    signal.throwIfAborted();
    importedScore = { ...importedScore, title: input.title, composer: input.composer };
    const attacks = importedScore.midi.tracks
      .flatMap((track) => track.notes)
      .sort((a, b) => a.ticks - b.ticks || a.midi - b.midi);
    if (
      attacks.length !== order.length ||
      attacks.some(
        (n, i) =>
          n.ticks !== order[i].ticks ||
          n.midi !== order[i].p ||
          n.durationTicks !== order[i].duration,
      )
    )
      throw Error('Written attacks diverged from performance');
    // MusicXML has modal names. Standard MIDI needs the relative key.
    importedScore.midi.header.keySignatures = signatures(plan);
  } else {
    importedScore = reEngrave(original, plan, name, indices);
    source = new File([importedScore.musicXmlText!], name);
  }
  const scale = modes[plan.mode].scale;
  modalKeys.set(
    importedScore.midi,
    new Map(
      plan.keys.map(({ ticks, tonic, target }) => [
        ticks,
        {
          tonic: mod(tonic + semitones),
          minor: scale.includes(3),
          scale: scale.length === 7 ? scale : [],
          sharp: target.key > 0,
        },
      ]),
    ),
  );
  const piece = await preparePiece('custom', '', importedScore);
  const performance = original.performance;
  if (
    performance &&
    (performance.notes.length !== order.length ||
      performance.notes.some((n, i) => n.p !== plan.notes[i].midi))
  )
    throw Error('Unmatched interpretation');
  return {
    piece,
    source,
    importedScore,
    lyCode: '',
    rubatoStyleId: original.rubatoStyleId,
    performance: performance && {
      ...performance,
      notes: order.map(({ i, p }) => ({ ...performance.notes[i], p })),
    },
  };
}
