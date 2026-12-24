import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LoadingStatus } from '@/components/ui/loading-status';
import { Progress } from '@/components/ui/progress';
import { Select, SelectOption } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { expectNoA11yViolations } from '../helpers/a11y';

describe('Pianora design system components & WCAG 2.2 accessibility', () => {
  it('renders Button with variants, disabled guard, and asChild slot forwarding without nested interactive elements', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    const { container } = render(
      <div>
        <Button variant="default" onClick={onClick}>
          Render Take
        </Button>
        <Button variant="outline" disabled onClick={onClick}>
          Disabled Action
        </Button>
        <Button asChild variant="secondary">
          <a href="/browse">Explore Catalogue</a>
        </Button>
      </div>,
    );

    const primary = screen.getByRole('button', { name: 'Render Take' });
    await user.click(primary);
    expect(onClick).toHaveBeenCalledTimes(1);

    const disabledBtn = screen.getByRole('button', { name: 'Disabled Action' });
    expect(disabledBtn).toBeDisabled();
    await user.click(disabledBtn);
    expect(onClick).toHaveBeenCalledTimes(1);

    // asChild forwards styling onto <a> instead of wrapping <a> inside <button>
    const link = screen.getByRole('link', { name: 'Explore Catalogue' });
    expect(link).toHaveAttribute('data-slot', 'button');
    expect(link.closest('button')).toBeNull();

    await expectNoA11yViolations(container);
  });

  it('supports empty-string "all" option and full keyboard interaction on shared Select', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    function ControlledSelect() {
      const [val, setVal] = useState('');
      return (
        <div>
          <Label htmlFor="composer-select">Composer</Label>
          <Select
            id="composer-select"
            aria-label="Composer"
            value={val}
            onValueChange={(next) => {
              setVal(next);
              onChange(next);
            }}
          >
            <SelectOption value="">All composers</SelectOption>
            <SelectOption value="Bach">Bach</SelectOption>
            <SelectOption value="Chopin">Chopin</SelectOption>
          </Select>
        </div>
      );
    }

    const { container } = render(<ControlledSelect />);
    const trigger = screen.getByRole('combobox', { name: 'Composer' });
    expect(trigger).toHaveAttribute('data-value', '');

    // Open with keyboard and select "Bach"
    trigger.focus();
    await user.keyboard('{Enter}');
    const listbox = await screen.findByRole('listbox');
    expect(listbox).toBeVisible();

    await user.keyboard('{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenCalledWith('Bach');
    expect(trigger).toHaveAttribute('data-value', 'Bach');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    // Open and press Escape -> restores focus without changing value
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('listbox')).toBeVisible();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('data-value', 'Bach');

    await expectNoA11yViolations(container);
  });

  it('toggles shared Checkbox with click and keyboard Space and keeps accessible semantics', async () => {
    const user = userEvent.setup();

    function ControlledCheckbox() {
      const [checked, setChecked] = useState(false);
      return (
        <label className="flex items-center gap-2">
          <Checkbox checked={checked} onChange={setChecked} />
          <span>Show Roman numeral degrees</span>
        </label>
      );
    }

    const { container } = render(<ControlledCheckbox />);
    const box = screen.getByRole('checkbox', { name: 'Show Roman numeral degrees' });
    expect(box).not.toBeChecked();

    await user.click(box);
    expect(box).toBeChecked();

    box.focus();
    await user.keyboard(' ');
    expect(box).not.toBeChecked();

    await expectNoA11yViolations(container);
  });

  it('forwards id, ARIA naming/description, disabled, and className on shared Checkbox', async () => {
    const user = userEvent.setup();
    const onDisabledChange = vi.fn();

    function ExtendedCheckboxDemo() {
      const [metronome, setMetronome] = useState(false);
      return (
        <div>
          <Label htmlFor="demo-metronome">Recording metronome</Label>
          <span id="demo-metronome-desc">Clicks at the BPM above</span>
          <Checkbox
            id="demo-metronome"
            aria-describedby="demo-metronome-desc"
            className="custom-checkbox"
            checked={metronome}
            onChange={setMetronome}
          />
          <Checkbox
            aria-label="Locked option"
            disabled
            checked={true}
            onChange={onDisabledChange}
          />
        </div>
      );
    }

    const { container } = render(<ExtendedCheckboxDemo />);
    const checkbox = screen.getByRole('checkbox', { name: 'Recording metronome' });
    expect(checkbox).toHaveAttribute('id', 'demo-metronome');
    expect(checkbox).toHaveAccessibleDescription('Clicks at the BPM above');
    expect(checkbox).toHaveClass('choice-checkbox', 'custom-checkbox');
    expect(checkbox).not.toBeChecked();

    // Clicking sibling Label toggles the Checkbox via htmlFor/id
    await user.click(screen.getByText('Recording metronome'));
    expect(checkbox).toBeChecked();

    const disabledBox = screen.getByRole('checkbox', { name: 'Locked option' });
    expect(disabledBox).toBeDisabled();
    await user.click(disabledBox);
    expect(onDisabledChange).not.toHaveBeenCalled();

    await expectNoA11yViolations(container);
  });

  it('exposes accessible Slider, Input, Textarea, Card, Badge, Progress, and Alert surfaces', async () => {
    const user = userEvent.setup();
    const onSliderChange = vi.fn();

    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Studio Controls</CardTitle>
          <CardDescription>Configure sound and score metadata</CardDescription>
        </CardHeader>
        <CardContent>
          <Badge>Piano</Badge>
          <Label htmlFor="resonance">Sympathetic resonance</Label>
          <Slider
            id="resonance"
            min={0}
            max={1}
            step={0.05}
            defaultValue={0.25}
            onChange={(e) => onSliderChange(e.target.value)}
          />

          <Label htmlFor="score-title">Score title</Label>
          <Input id="score-title" placeholder="Nocturne Op. 9 No. 2" />

          <Label htmlFor="score-notes">Performance notes</Label>
          <Textarea id="score-notes" placeholder="Rubato in bar 12" />

          <Progress value={60} aria-label="Rendering progress" />

          <Alert>
            <AlertTitle>Offline ready</AlertTitle>
            <AlertDescription>Cached scores remain playable without network access.</AlertDescription>
          </Alert>
        </CardContent>
      </Card>,
    );

    const slider = screen.getByRole('slider', { name: 'Sympathetic resonance' });
    expect(slider).toHaveAttribute('data-slot', 'slider');
    fireEvent.change(slider, { target: { value: '0.5' } });
    expect(onSliderChange).toHaveBeenCalledWith('0.5');

    const titleInput = screen.getByLabelText('Score title');
    await user.type(titleInput, 'Clair de Lune');
    expect(titleInput).toHaveValue('Clair de Lune');

    const notesArea = screen.getByLabelText('Performance notes');
    await user.type(notesArea, 'Soft pedal');
    expect(notesArea).toHaveValue('Soft pedal');

    expect(screen.getByRole('alert')).toHaveTextContent('Offline ready');
    await expectNoA11yViolations(container);
  });

  it('enforces accessible names and exposes aria-valuenow on Progress, and renders polite LoadingStatus without aria-busy', async () => {
    // Compile-time guard: omitting both aria-label and aria-labelledby must be rejected by TypeScript.
    const invalidProgress = () => (
      // @ts-expect-error Progress requires aria-label or aria-labelledby
      <Progress value={50} />
    );
    expect(typeof invalidProgress).toBe('function');

    const { container } = render(
      <div>
        <Progress value={64} aria-label="Performance generation progress" />
        <div id="sidebar-progress-label">Generating performance… 42%</div>
        <Progress value={42} aria-labelledby="sidebar-progress-label" />
        <LoadingStatus className="set-notice">Opening library…</LoadingStatus>
      </div>,
    );

    const labeledBar = screen.getByRole('progressbar', { name: 'Performance generation progress' });
    expect(labeledBar).toHaveAttribute('aria-valuenow', '64');
    expect(labeledBar).toHaveAttribute('aria-valuemin', '0');
    expect(labeledBar).toHaveAttribute('aria-valuemax', '100');

    const labelledByBar = screen.getByRole('progressbar', { name: 'Generating performance… 42%' });
    expect(labelledByBar).toHaveAttribute('aria-valuenow', '42');
    expect(labelledByBar).toHaveAttribute('aria-valuemin', '0');
    expect(labelledByBar).toHaveAttribute('aria-valuemax', '100');

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Opening library…');
    expect(status).toHaveAttribute('data-slot', 'loading-status');
    expect(status).not.toHaveAttribute('aria-busy');
    expect(status).toHaveClass('set-notice');

    await expectNoA11yViolations(container);
  });

  it('supports keyboard navigation, disabled skipping, and WCAG tab semantics on shared Tabs', async () => {
    const user = userEvent.setup();

    function ControlledTabs() {
      const [tab, setTab] = useState('sheet');
      return (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="seg seg-sm" aria-label="Preview views">
            <TabsTrigger value="sheet">Sheet</TabsTrigger>
            <TabsTrigger value="midi" disabled>
              MIDI
            </TabsTrigger>
            <TabsTrigger value="roll">Piano Roll</TabsTrigger>
          </TabsList>
          <TabsContent value="sheet">Sheet preview content</TabsContent>
          <TabsContent value="midi">MIDI preview content</TabsContent>
          <TabsContent value="roll">Piano roll preview content</TabsContent>
        </Tabs>
      );
    }

    const { container } = render(<ControlledTabs />);
    const tablist = screen.getByRole('tablist', { name: 'Preview views' });
    expect(tablist).toHaveAttribute('data-slot', 'tabs-list');

    const sheetTab = screen.getByRole('tab', { name: 'Sheet' });
    const midiTab = screen.getByRole('tab', { name: 'MIDI' });
    const rollTab = screen.getByRole('tab', { name: 'Piano Roll' });

    expect(sheetTab).toHaveAttribute('aria-selected', 'true');
    expect(sheetTab).not.toHaveAttribute('aria-pressed');
    expect(sheetTab).toHaveAttribute('aria-controls');
    expect(midiTab).toBeDisabled();
    expect(rollTab).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Sheet preview content');

    // ArrowRight skips disabled MIDI tab and activates Piano Roll
    sheetTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(rollTab).toHaveAttribute('aria-selected', 'true');
    expect(rollTab).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Piano roll preview content');

    // Home returns to first tab; End moves to last tab
    await user.keyboard('{Home}');
    expect(sheetTab).toHaveAttribute('aria-selected', 'true');
    expect(sheetTab).toHaveFocus();

    await user.keyboard('{End}');
    expect(rollTab).toHaveAttribute('aria-selected', 'true');
    expect(rollTab).toHaveFocus();

    // ArrowLeft returns to Sheet
    await user.keyboard('{ArrowLeft}');
    expect(sheetTab).toHaveAttribute('aria-selected', 'true');
    expect(sheetTab).toHaveFocus();

    await expectNoA11yViolations(container);
  });
});
