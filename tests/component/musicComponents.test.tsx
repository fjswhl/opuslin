import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { KeyName, Signature, staffDegree } from '@/components/music/KeySignature';
import { PieceHeading } from '@/components/music/PieceHeading';
import { StandLink } from '@/components/music/StandLink';
import { expectNoA11yViolations } from '../helpers/a11y';

describe('KeySignature & KeyName', () => {
  it('wraps flat and sharp accidentals in dedicated typographic spans', () => {
    const { container } = render(<KeyName text="E♭ major / F♯ minor" />);
    const accs = container.querySelectorAll('.key-acc');
    expect(accs).toHaveLength(2);
    expect(accs[0].textContent).toBe('♭');
    expect(accs[1].textContent).toBe('♯');
  });

  it('renders exact sharp/flat count and tonic triad highlight on treble staff SVG', () => {
    const eMajor = {
      delta: 4,
      steps: 2,
      semitones: 4,
      key: 4,
      minor: false,
      tonic: 'E',
      known: true,
    };
    expect(staffDegree(eMajor)).toBe(2);

    const { container } = render(<Signature by={eMajor} highlight="mode" thirdChanged />);
    const svg = container.querySelector('svg.key-staff');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    // 1 treble clef + 4 sharp glyphs = 5 <text> elements
    expect(svg?.querySelectorAll('text')).toHaveLength(5);
    // Tonic triad has 3 notehead paths inside <g>; third notehead (index 1) highlighted in var(--red)
    const noteheads = svg?.querySelectorAll('g > path[fill-rule="evenodd"]');
    expect(noteheads).toHaveLength(3);
    expect(noteheads?.[1]).toHaveAttribute('fill', 'var(--red)');
    expect(noteheads?.[0]).toHaveAttribute('fill', 'var(--ink)');
  });
});

describe('PieceHeading', () => {
  it('splits primary title and subtitle on " · ", displays artist byline, and passes a11y checks', async () => {
    const { container } = render(
      <main>
        <PieceHeading cover={1} artist="Frédéric Chopin" title="降E大调夜曲 · Op. 9 No. 2" />
      </main>,
    );

    expect(screen.getByRole('heading', { level: 1, name: '降E大调夜曲' })).toBeInTheDocument();
    expect(screen.getByText('Op. 9 No. 2')).toBeInTheDocument();
    expect(screen.getByText('Frédéric Chopin')).toBeInTheDocument();

    await expectNoA11yViolations(container);
  });
});

describe('StandLink', () => {
  it('exposes aria-label when showLabel is true with or without a piece name', async () => {
    const { container } = render(
      <main>
        <StandLink id="clair_de_lune" name="月光" showLabel />
        <StandLink id="clair_de_lune" showLabel />
      </main>,
    );

    const links = container.querySelectorAll('a.stand-link');
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute('aria-label', '在谱架打开《月光》');
    expect(links[0]).toHaveAttribute('title', '在谱架打开《月光》');
    expect(links[0].querySelector('.sr-only')?.textContent?.trim()).toBe('月光');

    expect(links[1]).toHaveAttribute('aria-label', '谱架');
    expect(links[1]).toHaveAttribute('title', '谱架');
    expect(links[1].querySelector('.sr-only')).toBeNull();

    await expectNoA11yViolations(container);
  });
});
