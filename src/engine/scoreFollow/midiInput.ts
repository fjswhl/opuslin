/**
 * Optional zero-latency Web MIDI input for digital pianos (Desktop Chrome/Edge, Android Chrome).
 * Feature-detects cleanly so iOS/iPadOS Safari (which does not support Web MIDI) simply hides
 * or skips the MIDI option while using acoustic microphone tracking seamlessly.
 */

import type { MidiNoteInput } from './types';

export function supportsWebMidi(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function';
}

export interface MidiInputStatus {
  connected: boolean;
  deviceNames: string[];
}

export class LiveMidiInput {
  private access: MIDIAccess | null = null;
  private startPerfMs = 0;
  private readonly onNote: (input: MidiNoteInput) => void;
  private readonly onStatus?: (status: MidiInputStatus) => void;

  constructor(opts: {
    onNote: (input: MidiNoteInput) => void;
    onStatus?: (status: MidiInputStatus) => void;
  }) {
    this.onNote = opts.onNote;
    this.onStatus = opts.onStatus;
  }

  async start(): Promise<MidiInputStatus> {
    if (!supportsWebMidi()) {
      throw new Error('当前浏览器不支持 Web MIDI，请使用麦克风听音模式。');
    }
    const access = await navigator.requestMIDIAccess({ sysex: false });
    this.access = access;
    this.startPerfMs = performance.now();

    const bindAll = (): MidiInputStatus => {
      const names: string[] = [];
      const cur = this.access;
      if (!cur) return { connected: false, deviceNames: [] };
      cur.inputs.forEach((port) => {
        if (port.state === 'connected') {
          names.push(port.name || 'MIDI Piano');
          port.onmidimessage = (ev) => {
            const d = ev.data;
            if (!d || d.length < 3) return;
            const status = d[0] & 0xf0;
            const pitch = d[1];
            const velocity = d[2];
            const timeSec = Math.max(0, (performance.now() - this.startPerfMs) / 1000);
            if (status === 0x90 && velocity > 0) {
              this.onNote({ timeSec, pitch, velocity, isNoteOn: true });
            } else if (status === 0x80 || (status === 0x90 && velocity === 0)) {
              this.onNote({ timeSec, pitch, velocity: 0, isNoteOn: false });
            }
          };
        } else {
          port.onmidimessage = null;
        }
      });
      const st = { connected: names.length > 0, deviceNames: names };
      this.onStatus?.(st);
      return st;
    };

    access.onstatechange = () => {
      bindAll();
    };
    return bindAll();
  }

  stop(): void {
    const cur = this.access;
    if (!cur) return;
    cur.onstatechange = null;
    cur.inputs.forEach((port) => {
      port.onmidimessage = null;
    });
    this.access = null;
    this.onStatus?.({ connected: false, deviceNames: [] });
  }
}
