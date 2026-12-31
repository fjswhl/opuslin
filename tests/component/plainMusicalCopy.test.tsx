import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import enDict from 'virtual:i18n-locale/en';
import { registerLocale } from '@/i18n/catalog';
import { setLocale, t } from '@/i18n';
import { formatTakeModelLabel } from '@/engine/performance/rubatoStyles';
import { PIANO_PRESETS } from '@/engine/pianoAudio';
import { TRANSCRIBER_MODELS } from '@/engine/transcription/client';
import HolidayEgg from '@/components/records/HolidayEgg';
import { VirtuosoStyle } from '@/components/VirtuosoStyle';
import { RecentGenerations } from '@/components/RecentGenerations';
import { useStudioStore, type TakeRecord } from '@/store/useStudioStore';

vi.mock('@/store/generationHistory', () => ({
  listGenerations: vi.fn(async () => [
    {
      id: 'gen-1',
      title: 'Nocturne Op. 9 No. 2',
      model: 'rubato' as const,
      rubatoStyleId: 1,
      seed: 1337,
      duration: 185,
      count: 2,
      time: Date.now(),
    },
  ]),
}));

const JARGON_RE =
  /\b(OpuslinRubato|Gemini Neon|Transkun|MIDI2ScoreTransformer|M2ST|MuScriptor|WebGPU|SF3|GM)\b/;

registerLocale('en', enDict);

describe('Plain musical copy and collapsed seed disclosures', () => {
  afterEach(() => {
    setLocale('zh-CN');
  });

  it('uses plain musical labels without ML jargon in formatTakeModelLabel, PIANO_PRESETS, and TRANSCRIBER_MODELS', () => {
    for (const locale of ['zh-CN', 'en'] as const) {
      setLocale(locale);
      expect(formatTakeModelLabel('rubato', undefined, t)).not.toMatch(JARGON_RE);
      expect(formatTakeModelLabel('rubato', 0, t)).not.toMatch(JARGON_RE);
      expect(formatTakeModelLabel('rubato', 1, t)).not.toMatch(JARGON_RE);

      for (const preset of PIANO_PRESETS) {
        expect(preset.name).not.toMatch(JARGON_RE);
        expect(preset.shortName).not.toMatch(JARGON_RE);
        expect(preset.desc).not.toMatch(JARGON_RE);
      }

      for (const model of Object.values(TRANSCRIBER_MODELS)) {
        expect(model.label).not.toMatch(JARGON_RE);
        expect(model.shortLabel).not.toMatch(JARGON_RE);
      }
    }
  });

  it('renders HolidayEgg without Gemini Neon or OpuslinRubato', () => {
    setLocale('en');
    const { container } = render(<HolidayEgg openScore={vi.fn()} />);
    const text = container.textContent ?? '';
    expect(text).not.toMatch(JARGON_RE);
    expect(text).toContain('Romantic piano arrangement');
  });

  it('renders RecentGenerations with saved-takes copy and no raw Seed values', async () => {
    setLocale('en');
    const { container } = render(<RecentGenerations hasSession={false} />);
    await screen.findByText('Nocturne Op. 9 No. 2');
    const text = container.textContent ?? '';
    expect(text).toContain('Saved takes');
    expect(text).not.toContain('Recent generations');
    expect(text).not.toContain('Seed');
    expect(text).not.toContain('1337');
    expect(text).not.toMatch(JARGON_RE);
  });

  it('hides variation seed inside a collapsed disclosure in VirtuosoStyle live footer', () => {
    setLocale('en');
    const mockTake = {
      id: 'take-1',
      model: 'rubato',
      rubatoStyleId: 1,
      label: 'Dramatic Romantic',
      subtitle: '',
      seed: 4242,
      restoredNotes: [],
      restoredDuration: 60,
      virtuoso: {
        original: { notes: [], pedals: [] },
        style: {},
      },
    } as unknown as TakeRecord;

    useStudioStore.setState({
      takes: [mockTake],
      activeTakeId: 'take-1',
      busy: false,
      exportingWav: false,
    });

    const { container } = render(<VirtuosoStyle live compact />);
    const footerText = container.querySelector('.vn-save')?.textContent ?? '';
    expect(footerText).not.toMatch(JARGON_RE);
    expect(footerText).not.toContain('4242');

    const disclosures = container.querySelectorAll('details.vn-more');
    const techDetails = Array.from(disclosures).find((el) =>
      el.querySelector('summary')?.textContent?.includes('Technical details'),
    ) as HTMLDetailsElement | undefined;
    expect(techDetails).toBeDefined();
    expect(techDetails?.open).toBe(false);
    expect(techDetails?.textContent).toContain('Variation number');
    expect(techDetails?.textContent).toContain('4242');
  });
});
