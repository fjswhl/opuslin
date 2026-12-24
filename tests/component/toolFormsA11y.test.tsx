import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import TranscribePanel from '@/components/TranscribePanel';
import { WorkbenchPanel } from '@/components/WorkbenchPanel';
import { setLocale } from '@/i18n';
import { useStudioStore } from '@/store/useStudioStore';
import { expectNoA11yViolations } from '../helpers/a11y';

describe('Tool form accessibility (TranscribePanel & WorkbenchPanel)', () => {
  beforeEach(() => {
    setLocale('zh-CN');
    useStudioStore.setState({
      totalBars: 16,
      scoreMidi: null,
      busy: false,
      liveActive: false,
      cues: [
        { id: 'c1', startBar: 1, endBar: 8, tempoScale: 1.0, velOffset: 0, strength: 0.85 },
        { id: 'c2', startBar: 9, endBar: 16, tempoScale: 0.92, velOffset: -8, strength: 0.8 },
      ],
    });
  });

  it('binds TranscribePanel checkboxes to sibling Labels and helper descriptions with zero axe violations', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <TranscribePanel
        publishableKey={null}
        onOpenStudio={() => {}}
        onImported={() => {}}
      />,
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
      runOnly: { type: 'rule', values: ['button-name', 'label', 'aria-toggle-field-name', 'aria-input-field-name'] },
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
      runOnly: { type: 'rule', values: ['button-name', 'label', 'aria-toggle-field-name', 'aria-input-field-name'] },
    });
  });

  it('gives every numeric input in WorkbenchPanel Modes 3, 4, and 5 a unique accessible name and accessible delete button', async () => {
    const user = userEvent.setup();
    const { container } = render(<WorkbenchPanel />);

    // Mode 3: Inpainting
    await user.click(screen.getByRole('button', { name: '重演选段' }));
    const m3Group = screen.getByRole('group', { name: '挖空重弹：第' });
    expect(m3Group).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: '起始小节' })).toHaveAttribute('id', 'm3StartBar');
    expect(screen.getByRole('spinbutton', { name: '结束小节' })).toHaveAttribute('id', 'm3EndBar');
    for (const labelEl of container.querySelectorAll('label')) {
      expect(labelEl.querySelectorAll('input').length).toBeLessThanOrEqual(1);
    }
    await expectNoA11yViolations(container);

    // Mode 4: Dimension refinement
    await user.click(screen.getByRole('button', { name: '触键微调' }));
    const m4Group = screen.getByRole('group', { name: '作用小节：第' });
    expect(m4Group).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: '起始小节' })).toHaveAttribute('id', 'm4StartBar');
    expect(screen.getByRole('spinbutton', { name: '结束小节' })).toHaveAttribute('id', 'm4EndBar');
    for (const labelEl of container.querySelectorAll('label')) {
      expect(labelEl.querySelectorAll('input').length).toBeLessThanOrEqual(1);
    }
    await expectNoA11yViolations(container);

    // Mode 5: Conductor cues
    await user.click(screen.getByRole('button', { name: '分段指挥' }));
    for (const cueNum of [1, 2]) {
      expect(screen.getByRole('group', { name: `第 ${cueNum} 段小节范围` })).toBeInTheDocument();
      expect(screen.getByRole('spinbutton', { name: `第 ${cueNum} 段起始小节` })).toBeInTheDocument();
      expect(screen.getByRole('spinbutton', { name: `第 ${cueNum} 段结束小节` })).toBeInTheDocument();
      expect(screen.getByRole('spinbutton', { name: `第 ${cueNum} 段速度倍率` })).toBeInTheDocument();
      expect(screen.getByRole('spinbutton', { name: `第 ${cueNum} 段力度偏移` })).toBeInTheDocument();
      expect(screen.getByRole('spinbutton', { name: `第 ${cueNum} 段引导强度` })).toBeInTheDocument();

      const deleteBtn = screen.getByRole('button', { name: `删除第 ${cueNum} 段` });
      expect(deleteBtn).toHaveAttribute('title', '删除段落');
      const icon = deleteBtn.querySelector('svg');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    }

    // All numeric inputs in Mode 5 have unique accessible names
    const spinbuttons = screen.getAllByRole('spinbutton');
    const names = spinbuttons.map((el) => el.getAttribute('aria-label') || el.closest('label')?.textContent?.trim());
    expect(new Set(names).size).toBe(names.length);

    await expectNoA11yViolations(container);
  });
});
