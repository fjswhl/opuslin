import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import IdentifyPanel from '@/components/IdentifyPanel';
import { loadLocale, setLocale } from '@/i18n';

const startSpy = vi.fn<() => Promise<void>>();
const startedSources: string[] = [];

vi.mock('@/engine/scoreIdentify/client', () => ({
  ScoreIdentifySession: class MockSession {
    private readonly source: string;
    constructor(opts: { source: string }) {
      this.source = opts.source;
    }
    async start() {
      startedSources.push(this.source);
      return startSpy();
    }
    async stop() {}
  },
}));

describe('IdentifyPanel source-aware errors and recovery actions', () => {
  const originalMediaDevices = navigator.mediaDevices;
  const originalRequestMIDIAccess = navigator.requestMIDIAccess;

  beforeEach(async () => {
    localStorage.clear();
    startSpy.mockReset();
    startedSources.length = 0;
    await loadLocale('en');
    setLocale('en');

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getDisplayMedia: vi.fn(),
        getUserMedia: vi.fn(),
      },
    });
    Object.defineProperty(navigator, 'requestMIDIAccess', {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    localStorage.clear();
    setLocale('zh-CN');
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
    Object.defineProperty(navigator, 'requestMIDIAccess', {
      configurable: true,
      value: originalRequestMIDIAccess,
    });
  });

  it('shows MIDI-specific permission guidance and Use microphone recovery CTA on MIDI NotAllowedError', async () => {
    startSpy.mockRejectedValueOnce(new DOMException('Permission denied', 'NotAllowedError'));

    render(<IdentifyPanel openScore={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'MIDI piano' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start listening' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Please allow Web MIDI access in your browser and connect a MIDI piano, then try again.',
    );
    expect(alert).not.toHaveTextContent(/microphone access/i);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();

    const useMicBtn = screen.getByRole('button', { name: 'Use microphone' });
    startSpy.mockResolvedValueOnce(undefined);
    fireEvent.click(useMicBtn);

    await waitFor(() => {
      expect(startedSources).toEqual(['midi', 'mic']);
      expect(screen.getByRole('button', { name: 'Microphone' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
  });

  it('shows localized System audio guidance instead of raw "Not supported" and offers Use microphone recovery', async () => {
    startSpy.mockRejectedValueOnce(new DOMException('Not supported', 'NotSupportedError'));

    render(<IdentifyPanel openScore={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'System audio' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start listening' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'System audio capture is not supported on this browser or device. Switch to the microphone instead.',
    );
    expect(alert.textContent).not.toBe('Not supported');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Use microphone' })).toBeInTheDocument();
  });

  it('never leaks raw err.message on unknown errors across mic, system, and midi', async () => {
    render(<IdentifyPanel openScore={vi.fn()} />);

    // Mic fallback
    startSpy.mockRejectedValueOnce(new Error('Raw browser mic glitch 0x99'));
    fireEvent.click(screen.getByRole('button', { name: 'Start listening' }));
    const micAlert = await screen.findByRole('alert');
    expect(micAlert).not.toHaveTextContent('Raw browser mic glitch 0x99');
    expect(micAlert).toHaveTextContent(/Could not start microphone listening/i);
    expect(screen.getByRole('button', { name: 'Use system audio' })).toBeInTheDocument();

    // System fallback
    startSpy.mockRejectedValueOnce(new Error('Raw display stream failure'));
    fireEvent.click(screen.getByRole('button', { name: 'System audio' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start listening' }));
    const sysAlert = await screen.findByRole('alert');
    expect(sysAlert).not.toHaveTextContent('Raw display stream failure');
    expect(sysAlert).toHaveTextContent(/Could not capture system audio/i);

    // MIDI NotFoundError
    startSpy.mockRejectedValueOnce(new DOMException('No MIDI ports', 'NotFoundError'));
    fireEvent.click(screen.getByRole('button', { name: 'MIDI piano' }));
    fireEvent.click(screen.getByRole('button', { name: 'Start listening' }));
    const midiAlert = await screen.findByRole('alert');
    expect(midiAlert).not.toHaveTextContent('No MIDI ports');
    expect(midiAlert).toHaveTextContent(/No connected MIDI piano was found/i);
  });
});
