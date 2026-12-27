import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import TranscribePanel from '@/components/TranscribePanel';
import { setLocale } from '@/i18n';
import { useStudioStore } from '@/store/useStudioStore';
import { expectNoA11yViolations } from '../helpers/a11y';

describe('Tool form accessibility (TranscribePanel)', () => {
  beforeEach(() => {
    setLocale('zh-CN');
    useStudioStore.setState({
      totalBars: 16,
      scoreMidi: null,
      busy: false,
    });
  });

  it('binds TranscribePanel checkboxes to sibling Labels and helper descriptions with zero axe violations', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TranscribePanel publishableKey={null} onOpenStudio={() => {}} onImported={() => {}} />,
    );

    // Auto-open studio checkbox is visible in default upload mode
    const autoOpen = screen.getByRole('checkbox', { name: '完成后自动进入演奏室' });
    expect(autoOpen).toHaveAttribute('id', 'transcribeAutoOpenStudio');
    expect(autoOpen).toHaveAccessibleDescription('关闭时留在当前页对比试听与导出');
    const initialAutoOpen = autoOpen.getAttribute('aria-checked') === 'true';

    // Clicking the visible Label toggles the checkbox
    await user.click(screen.getByText('完成后自动进入演奏室'));
    expect(autoOpen).toHaveAttribute('aria-checked', String(!initialAutoOpen));

    // Audit the settings form card with full axe-core rules and check naming/labeling rules across the entire panel
    const settingsCard = autoOpen.closest('[data-slot="card"]') ?? container;
    await expectNoA11yViolations(settingsCard);
    await expectNoA11yViolations(container, {
      runOnly: {
        type: 'rule',
        values: ['button-name', 'label', 'aria-toggle-field-name', 'aria-input-field-name'],
      },
    });

    // Switch to microphone mode so the metronome checkbox is also rendered
    await user.click(screen.getByRole('tab', { name: /现场录音/ }));
    const metronome = screen.getByRole('checkbox', { name: '录音节拍器' });
    expect(metronome).toHaveAttribute('id', 'transcribeMetronome');
    expect(metronome).toHaveAccessibleDescription('按上方 BPM 打拍');
    const initialMetronome = metronome.getAttribute('aria-checked') === 'true';

    await user.click(screen.getByText('录音节拍器'));
    expect(metronome).toHaveAttribute('aria-checked', String(!initialMetronome));

    await expectNoA11yViolations(settingsCard);
    await expectNoA11yViolations(container, {
      runOnly: {
        type: 'rule',
        values: ['button-name', 'label', 'aria-toggle-field-name', 'aria-input-field-name'],
      },
    });
  });
});
