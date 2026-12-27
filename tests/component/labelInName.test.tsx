import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import About from '@/components/About';
import { ModeControls } from '@/components/music/ModeControls';
import { Jacket, Vinyl } from '@/components/records/Artwork';
import { Discover } from '@/components/records/Collection';
import { RecordBar } from '@/components/records/Listening';
import { Button } from '@/components/ui/button';
import { expectNoA11yViolations } from '../helpers/a11y';

describe('WCAG 2.2 SC 2.5.3 Label in Name & procedural img sleeves', () => {
  it('renders procedural Jacket sleeves as decorative img data URIs without inline svg text', async () => {
    const { container } = render(
      <main>
        <Button className="record-art" variant="ghost" aria-label="Open featured record">
          <Vinyl id={1} priority />
        </Button>
      </main>,
    );

    const img = container.querySelector('.jacket img');
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('alt', '');
    expect(img?.getAttribute('src')).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
    expect(container.querySelectorAll('.jacket svg')).toHaveLength(0);
    expect(container.querySelectorAll('.jacket text')).toHaveLength(0);

    await expectNoA11yViolations(container);
  });

  it('exposes visible title plus sr-only action on RecordBar link without aria-label override', async () => {
    const { container } = render(
      <main>
        <RecordBar expanded={false} returnHref="/" />
      </main>,
    );

    const link = container.querySelector('.sample-title > a');
    expect(link).toBeInTheDocument();
    expect(link).not.toHaveAttribute('aria-label');
    expect(link?.querySelector('.sr-only')?.textContent?.trim()).toBeTruthy();

    await expectNoA11yViolations(container);
  });

  it('derives ModeControls specimen-plate accessible name from visible text without aria-label override', async () => {
    const from = {
      delta: 0,
      steps: 0,
      semitones: 0,
      key: 0,
      minor: false,
      tonic: 'C',
      known: true,
    };
    const to = { delta: 2, steps: 1, semitones: 2, key: 2, minor: false, tonic: 'D', known: true };
    const { container } = render(
      <main>
        <ModeControls
          original={{ notes: [], xml: '', midi: new Uint8Array(), times: new Map() } as never}
          from={from}
          to={to}
          choices={[from, to]}
          easiest={[from]}
          originalMode="major"
          mode="major"
          smart={false}
          isModeChanged={false}
          isApplied={false}
          atLimit={false}
          low={60}
          preference={null}
          disabled={false}
          pickShift={vi.fn()}
          pickMode={vi.fn()}
          pickSmart={vi.fn()}
        />
      </main>,
    );

    const plates = container.querySelectorAll('.specimen-plate');
    expect(plates).toHaveLength(2);
    expect(plates[0]).not.toHaveAttribute('aria-label');
    expect(plates[0]).toHaveAttribute('aria-pressed', 'false');
    expect(plates[0].querySelector('.audition-text')?.textContent).toBeTruthy();
    await expectNoA11yViolations(container);
  });

  it('preserves visible labels on Discover album cards, follow links, and About prelude', async () => {
    const { container } = render(
      <main>
        <Discover search="" openScore={vi.fn()} />
        <About />
      </main>,
    );

    const albumButtons = container.querySelectorAll('button.album');
    expect(albumButtons.length).toBeGreaterThan(0);
    for (const btn of albumButtons) {
      expect(btn).not.toHaveAttribute('aria-label');
      expect(btn).toHaveAttribute('aria-describedby');
    }

    const followLinks = container.querySelectorAll('a.album-follow-link');
    expect(followLinks.length).toBeGreaterThan(0);
    for (const link of followLinks) {
      expect(link).not.toHaveAttribute('aria-label');
      expect(link.querySelector('.sr-only')?.textContent?.trim()).toBeTruthy();
    }

    const prelude = container.querySelector('button.about-prelude');
    expect(prelude).toBeInTheDocument();
    expect(prelude).not.toHaveAttribute('aria-label');
    expect(prelude).toHaveAttribute('aria-describedby', 'about-prelude-meta');

    await expectNoA11yViolations(container);
  });

  it('encodes special XML characters safely in Jacket SVG data URIs', () => {
    const { container } = render(<Jacket title="A & B <C>" subtitle='Op. 1 "Test"' />);
    const src = container.querySelector('.jacket img')?.getAttribute('src') ?? '';
    const decoded = decodeURIComponent(src.replace('data:image/svg+xml;charset=utf-8,', ''));
    expect(decoded).toContain('A &#38; B &#60;C&#62;');
    expect(decoded).toContain('Op. 1 &#34;Test&#34;');
  });
});
