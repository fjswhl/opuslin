import type { SimpleNote } from './arpeggio';
import type { PerfState } from './pianoflow';

/** Reconstruct dry & sustain SimpleNote arrays from PerfState */
export function decodePerfState(perfState: PerfState): {
  perfDryNotes: SimpleNote[];
  perfSustainNotes: SimpleNote[];
  perfDuration: number;
} {
  const { allValues, scoreData } = perfState;
  const N = scoreData.noteCount;
  const perfDryNotes: SimpleNote[] = [];
  const perfSustainNotes: SimpleNote[] = [];
  let curSec = 0;
  for (let i = 0; i < N; i++) {
    const rOff = (i + 1) * 8;
    const vel = Math.max(12, Math.min(122, Math.round(allValues[rOff + 4] * 127)));
    const dt = i === 0 ? Math.max(0, allValues[rOff + 5]) : allValues[rOff + 5];
    curSec = Math.max(0, curSec + dt);
    const dryDur = Math.max(0.04, allValues[rOff + 6]);
    const susDur = Math.max(dryDur, allValues[rOff + 7]);

    const pitch = scoreData.pitches[i];
    perfDryNotes.push({ p: pitch, s: Number(curSec.toFixed(4)), d: Number(dryDur.toFixed(4)), v: vel });
    perfSustainNotes.push({ scoreTime: scoreData.scoreSimpleNotes[i].s, p: pitch, s: Number(curSec.toFixed(4)),
      keyDuration: Number(dryDur.toFixed(4)), d: Number(susDur.toFixed(4)), v: vel });
  }
  const perfDuration = perfSustainNotes.reduce((mx, n) => Math.max(mx, n.s + n.d), 0);
  return { perfDryNotes, perfSustainNotes, perfDuration: Number(perfDuration.toFixed(2)) };
}

export function clonePerfState(st: PerfState): PerfState {
  return {
    allTokens: new Int32Array(st.allTokens),
    allValues: new Float32Array(st.allValues),
    scoreData: st.scoreData,
  };
}
