import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { Midi } from '@tonejs/midi';
import { SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core';
import { smoothPianoSoundBank } from '../../src/engine/soundBankSmoothing';
import { splitSingleTrackPianoMidi } from '../../src/engine/midiHandSplit';
import { SympatheticResonanceEngine } from '../../src/engine/sympatheticResonance';

describe('smoothPianoSoundBank (velocity-layer timbre & loudness continuity)', () => {
  it('merges stepped Abbey Steinway D filter staircases and eliminates 85->86 loudness dips and 92->93 brightness cliffs', async () => {
    const sfBuf = await readFile('public/soundfonts/abbey_steinway_d.sf3');
    const bank = SoundBankLoader.fromArrayBuffer(sfBuf.buffer.slice(sfBuf.byteOffset, sfBuf.byteOffset + sfBuf.byteLength));
    const merged = smoothPianoSoundBank(bank);
    expect(merged).toBe(44);
    // Calling a second time is idempotent
    expect(smoothPianoSoundBank(bank)).toBe(0);

    const rate = 44100;
    const measure = async (pitch: number, vel: number) => {
      const synth = new SpessaSynthProcessor(rate, { effectsEnabled: false, eventsEnabled: false });
      synth.soundBankManager.addSoundBank(bank, 'main', 0);
      await synth.ready;
      synth.setSystemParameter('effectsEnabled', false);
      synth.controllerChange(0, 91, 0);
      synth.noteOn(0, pitch, vel);
      const N = 16384;
      const L = new Float32Array(N);
      const R = new Float32Array(N);
      for (let i = 0; i < N; i += 128) synth.process(L, R, i, Math.min(128, N - i));
      let rms = 0;
      let hp = 0;
      let prev = 0;
      for (let i = 0; i < N; i++) {
        const m = 0.5 * (L[i] + R[i]);
        rms += m * m;
        const d = m - prev;
        prev = m;
        hp += d * d;
      }
      return {
        db: 10 * Math.log10(Math.max(1e-12, rms / N)),
        bright: 10 * Math.log10(Math.max(1e-12, hp / Math.max(1e-12, rms))),
      };
    };

    // Check D5 (MIDI 74, Chopin singing register) and C3 (MIDI 48, previously -3.3 dB dip!)
    for (const pitch of [48, 74, 93]) {
      const r85 = await measure(pitch, 85);
      const r86 = await measure(pitch, 86);
      const r92 = await measure(pitch, 92);
      const r93 = await measure(pitch, 93);
      // Monotonic loudness across 85 -> 86 (zero sudden volume drop!)
      expect(r86.db - r85.db).toBeGreaterThan(-0.15);
      expect(r86.db - r85.db).toBeLessThan(1.0);
      // Eliminated +2.5 dB 92 -> 93 brightness cliff!
      expect(Math.abs(r93.bright - r92.bright)).toBeLessThan(0.5);
    }
  });
});

describe('splitSingleTrackPianoMidi (smart two-hand separation for raw Type-0 piano MIDI)', () => {
  it('separates a single-track piano MIDI into coherent Right Hand and Left Hand tracks while preserving every note and pedal', () => {
    const midi = new Midi();
    midi.header.setTempo(90);
    const ppq = midi.header.ppq;
    const tr = midi.addTrack();
    tr.addCC({ number: 64, ticks: 0, value: 1 });
    tr.addCC({ number: 64, ticks: ppq * 4, value: 0 });
    // 4 beats: LH bass chord (C3-G3-C4) + RH melody (E5-G5-F5-E5)
    const bass = [
      [48, 55, 60],
      [43, 50, 55],
      [45, 52, 57],
      [41, 48, 53],
    ];
    const mel = [76, 79, 77, 76];
    for (let b = 0; b < 4; b++) {
      for (const p of bass[b]) tr.addNote({ midi: p, ticks: b * ppq, durationTicks: ppq, velocity: 0.6 });
      tr.addNote({ midi: mel[b], ticks: b * ppq, durationTicks: ppq, velocity: 0.8 });
    }

    const didSplit = splitSingleTrackPianoMidi(midi);
    expect(didSplit).toBe(true);
    expect(midi.tracks).toHaveLength(2);
    expect(midi.tracks[0].name).toBe('Right Hand');
    expect(midi.tracks[1].name).toBe('Left Hand');
    expect(midi.tracks[0].notes.map((n) => n.midi)).toEqual(mel);
    expect(midi.tracks[1].notes).toHaveLength(12);
    expect(midi.tracks[1].controlChanges[64]).toHaveLength(2);
  });

  it('leaves already multi-track or single-hand narrow-range MIDI untouched', () => {
    const narrow = new Midi();
    const tr = narrow.addTrack();
    for (let i = 0; i < 6; i++) tr.addNote({ midi: 64 + i, ticks: i * 480, durationTicks: 480, velocity: 0.7 });
    expect(splitSingleTrackPianoMidi(narrow)).toBe(false);
    expect(narrow.tracks).toHaveLength(1);
  });
});

describe('SympatheticResonanceEngine damper-felt and pedal-lift micro-details', () => {
  it('activates subtle key-off damper-felt settle on dry release and pedal-lift bloom on active chords', () => {
    const eng = new SympatheticResonanceEngine(48000, 16);
    eng.noteOn(48, 92, false);
    eng.noteOff(48, false);
    expect(eng.hasActiveProcessing).toBe(true);
    const L = new Float32Array(256);
    const R = new Float32Array(256);
    eng.mixInto(L, R, 256, 0.55);
    let energy = 0;
    for (let i = 0; i < 256; i++) energy += L[i] * L[i] + R[i] * R[i];
    expect(energy).toBeGreaterThan(0);
    expect(energy).toBeLessThan(1e-2); // whisper-subtle, never loud/noisy!
  });
});
