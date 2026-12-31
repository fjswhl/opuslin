import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  getSingleKeyShortcutsEnabled,
  isInteractiveEventTarget,
  setSingleKeyShortcutsEnabled,
  SINGLE_KEY_SHORTCUTS_STORAGE_KEY,
  syncSingleKeyShortcutsFromStorage,
  useSpaceShortcut,
} from '@/lib/spaceShortcut';
import { RecordHeader } from '@/components/records/RecordHeader';
import Stand from '@/components/music/Stand';
import type { Book } from '@/components/music/standBook';

const openBookMock = vi.fn();
vi.mock('@/components/music/standBook', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/music/standBook')>();
  return {
    ...actual,
    openBook: (...args: unknown[]) => openBookMock(...args),
  };
});

function createSyntheticBook(rowCount = 6): Book {
  const rows = Array.from({ length: rowCount }, (_, i) => {
    const row = {
      page: 0,
      moment: i,
      end: i + 1,
      left: 0,
      right: 100,
      top: i * 20,
      bottom: i * 20 + 18,
    };
    const measure = {
      moment: i,
      end: i + 1,
      number: i + 1,
      left: 0,
      right: 100,
      row: i,
    };
    return {
      row,
      index: i,
      measures: [measure],
      ratio: (row.bottom - row.top + 1.4) / (row.right - row.left + 4),
    };
  });
  return {
    score: {
      rows: rows.map((r) => r.row),
      measures: rows.flatMap((r) => r.measures),
      repeats: '',
      pages: [{ box: [0, 0, 100, rowCount * 20] }],
    },
    rows,
    pages: ['<svg></svg>'],
    anchor: 1,
    times: new Map(),
    title: 'Test Prelude',
    credit: 'J. S. Bach',
    play: undefined,
    midi: { duration: 60 } as Book['midi'],
    pausedBar: undefined,
    ornaments: [],
    rawAnnotations: [],
    composer: undefined,
    notes: [],
  };
}

function ShortcutHarness({
  onTrigger,
  enabled,
}: {
  onTrigger: () => void;
  enabled?: boolean | (() => boolean);
}) {
  useSpaceShortcut(onTrigger, { enabled });
  return <div data-testid="page-body">Body content</div>;
}

describe('isInteractiveEventTarget', () => {
  it('returns true for all native interactive HTML elements and their descendants', () => {
    const cases: HTMLElement[] = [];

    const button = document.createElement('button');
    const buttonChild = document.createElement('span');
    button.appendChild(buttonChild);
    cases.push(button, buttonChild);

    const anchor = document.createElement('a');
    anchor.href = '/browse';
    cases.push(anchor);

    for (const tag of ['input', 'textarea', 'select', 'summary', 'audio', 'video'] as const) {
      cases.push(document.createElement(tag));
    }

    const ceBare = document.createElement('div');
    ceBare.setAttribute('contenteditable', '');
    cases.push(ceBare);

    const ceTrue = document.createElement('div');
    ceTrue.setAttribute('contenteditable', 'true');
    const ceChild = document.createElement('p');
    ceTrue.appendChild(ceChild);
    cases.push(ceTrue, ceChild);

    for (const el of cases) {
      expect(isInteractiveEventTarget(el), `expected true for ${el.outerHTML}`).toBe(true);
    }
  });

  it('returns true for all ARIA widget roles and their descendants', () => {
    const roles = [
      'button',
      'link',
      'checkbox',
      'switch',
      'radio',
      'slider',
      'tab',
      'menuitem',
      'menuitemcheckbox',
      'menuitemradio',
      'option',
      'listbox',
      'combobox',
      'textbox',
      'searchbox',
      'spinbutton',
      'treeitem',
    ] as const;

    for (const role of roles) {
      const widget = document.createElement('div');
      widget.setAttribute('role', role);
      const inner = document.createElement('span');
      widget.appendChild(inner);

      expect(isInteractiveEventTarget(widget), `role="${role}"`).toBe(true);
      expect(isInteractiveEventTarget(inner), `descendant of role="${role}"`).toBe(true);
    }
  });

  it('handles text nodes safely by inspecting parentElement', () => {
    const button = document.createElement('button');
    const buttonText = document.createTextNode('Play');
    button.appendChild(buttonText);

    const paragraph = document.createElement('p');
    const paragraphText = document.createTextNode('Plain text');
    paragraph.appendChild(paragraphText);

    expect(isInteractiveEventTarget(buttonText)).toBe(true);
    expect(isInteractiveEventTarget(paragraphText)).toBe(false);
  });

  it('returns false for non-interactive elements, contenteditable="false", anchors without href, and non-element targets', () => {
    const div = document.createElement('div');
    const p = document.createElement('p');
    const span = document.createElement('span');
    const anchorNoHref = document.createElement('a');
    const ceFalse = document.createElement('div');
    ceFalse.setAttribute('contenteditable', 'false');

    expect(isInteractiveEventTarget(div)).toBe(false);
    expect(isInteractiveEventTarget(p)).toBe(false);
    expect(isInteractiveEventTarget(span)).toBe(false);
    expect(isInteractiveEventTarget(anchorNoHref)).toBe(false);
    expect(isInteractiveEventTarget(ceFalse)).toBe(false);
    expect(isInteractiveEventTarget(null)).toBe(false);
    expect(isInteractiveEventTarget(undefined)).toBe(false);
    expect(isInteractiveEventTarget(window)).toBe(false);
    expect(isInteractiveEventTarget(document)).toBe(false);
  });
});

describe('useSpaceShortcut', () => {
  beforeEach(() => {
    localStorage.clear();
    setSingleKeyShortcutsEnabled(true);
  });

  afterEach(() => {
    localStorage.clear();
    setSingleKeyShortcutsEnabled(true);
  });

  it('fires and calls preventDefault() on bare Space over non-interactive content', () => {
    const onTrigger = vi.fn();
    render(<ShortcutHarness onTrigger={onTrigger} />);

    const event = new KeyboardEvent('keydown', {
      code: 'Space',
      key: ' ',
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(event);

    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('ignores non-Space keys, modifier combinations, repeat, composing, and defaultPrevented events', () => {
    const onTrigger = vi.fn();
    render(<ShortcutHarness onTrigger={onTrigger} />);

    const ignoredEvents: KeyboardEvent[] = [
      new KeyboardEvent('keydown', {
        code: 'Enter',
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      }),
      new KeyboardEvent('keydown', {
        code: 'Space',
        key: ' ',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      }),
      new KeyboardEvent('keydown', {
        code: 'Space',
        key: ' ',
        altKey: true,
        bubbles: true,
        cancelable: true,
      }),
      new KeyboardEvent('keydown', {
        code: 'Space',
        key: ' ',
        metaKey: true,
        bubbles: true,
        cancelable: true,
      }),
      new KeyboardEvent('keydown', {
        code: 'Space',
        key: ' ',
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      }),
      new KeyboardEvent('keydown', {
        code: 'Space',
        key: ' ',
        repeat: true,
        bubbles: true,
        cancelable: true,
      }),
      new KeyboardEvent('keydown', {
        code: 'Space',
        key: ' ',
        isComposing: true,
        bubbles: true,
        cancelable: true,
      }),
    ];

    for (const ev of ignoredEvents) {
      document.body.dispatchEvent(ev);
      expect(ev.defaultPrevented).toBe(false);
    }

    // Already defaultPrevented by a child component
    const prevented = new KeyboardEvent('keydown', {
      code: 'Space',
      key: ' ',
      bubbles: true,
      cancelable: true,
    });
    prevented.preventDefault();
    document.body.dispatchEvent(prevented);

    expect(onTrigger).not.toHaveBeenCalled();
  });

  it('does not hijack Space on interactive HTML elements or ARIA widgets', () => {
    const onTrigger = vi.fn();
    const { container } = render(
      <div>
        <ShortcutHarness onTrigger={onTrigger} />
        <button type="button">Btn</button>
        <a href="/browse">Browse catalog</a>
        <input aria-label="Text" />
        <textarea aria-label="Area" />
        <select aria-label="Select">
          <option value="a">A</option>
        </select>
        <details>
          <summary>Summary</summary>
        </details>
        <div contentEditable suppressContentEditableWarning data-testid="ce">
          Editable
        </div>
        <div role="switch" aria-checked="false" tabIndex={0} data-testid="role-switch" />
        <div role="tab" aria-selected="false" tabIndex={0} data-testid="role-tab" />
        <div role="slider" aria-valuenow={50} tabIndex={0} data-testid="role-slider" />
      </div>,
    );

    const targets = [
      container.querySelector('button')!,
      container.querySelector('a')!,
      container.querySelector('input')!,
      container.querySelector('textarea')!,
      container.querySelector('select')!,
      container.querySelector('summary')!,
      screen.getByTestId('ce'),
      screen.getByTestId('role-switch'),
      screen.getByTestId('role-tab'),
      screen.getByTestId('role-slider'),
    ];

    for (const target of targets) {
      const ev = new KeyboardEvent('keydown', {
        code: 'Space',
        key: ' ',
        bubbles: true,
        cancelable: true,
      });
      target.dispatchEvent(ev);
      expect(ev.defaultPrevented, `Space should not be prevented on ${target.tagName}`).toBe(false);
    }

    expect(onTrigger).not.toHaveBeenCalled();
  });

  it('respects options.enabled boolean and dynamic predicate without preventing default', () => {
    const onTrigger = vi.fn();
    let active = false;
    render(<ShortcutHarness onTrigger={onTrigger} enabled={() => active} />);

    const disabledEvent = new KeyboardEvent('keydown', {
      code: 'Space',
      key: ' ',
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(disabledEvent);
    expect(onTrigger).not.toHaveBeenCalled();
    expect(disabledEvent.defaultPrevented).toBe(false);

    active = true;
    const enabledEvent = new KeyboardEvent('keydown', {
      code: 'Space',
      key: ' ',
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(enabledEvent);
    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(enabledEvent.defaultPrevented).toBe(true);
  });

  it('reacts live to preference updates without reload and persists in localStorage', () => {
    const onTrigger = vi.fn();
    render(<ShortcutHarness onTrigger={onTrigger} />);

    act(() => {
      setSingleKeyShortcutsEnabled(false);
    });
    expect(localStorage.getItem(SINGLE_KEY_SHORTCUTS_STORAGE_KEY)).toBe('false');
    expect(getSingleKeyShortcutsEnabled()).toBe(false);

    const offEvent = new KeyboardEvent('keydown', {
      code: 'Space',
      key: ' ',
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(offEvent);
    expect(onTrigger).not.toHaveBeenCalled();
    expect(offEvent.defaultPrevented).toBe(false);

    // Cross-tab storage sync
    localStorage.setItem(SINGLE_KEY_SHORTCUTS_STORAGE_KEY, 'true');
    act(() => {
      syncSingleKeyShortcutsFromStorage();
    });
    expect(getSingleKeyShortcutsEnabled()).toBe(true);

    const onEvent = new KeyboardEvent('keydown', {
      code: 'Space',
      key: ' ',
      bubbles: true,
      cancelable: true,
    });
    document.body.dispatchEvent(onEvent);
    expect(onTrigger).toHaveBeenCalledTimes(1);
    expect(onEvent.defaultPrevented).toBe(true);
  });

  it('falls back safely when localStorage throws (private browsing)', () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('SecurityError');
    });

    expect(() => setSingleKeyShortcutsEnabled(false)).not.toThrow();
    expect(getSingleKeyShortcutsEnabled()).toBe(false);
    expect(() => syncSingleKeyShortcutsFromStorage()).not.toThrow();
    expect(getSingleKeyShortcutsEnabled()).toBe(true);

    setItemSpy.mockRestore();
    getItemSpy.mockRestore();
  });
});

describe('RecordHeader single-key shortcut toggle', () => {
  beforeEach(() => {
    localStorage.clear();
    setSingleKeyShortcutsEnabled(true);
  });

  afterEach(() => {
    localStorage.clear();
    setSingleKeyShortcutsEnabled(true);
  });

  it('exposes a keyboard-accessible aria-pressed toggle inside the global menu popover', async () => {
    const user = userEvent.setup();
    render(
      <RecordHeader
        page="library"
        detail={false}
        query=""
        setQuery={vi.fn()}
        resetSearch={vi.fn()}
        importScore={vi.fn()}
        pipelineBusy={false}
        online={true}
        hasAccount={false}
      />,
    );

    const menuTrigger = screen.getByRole('button', { name: '更多操作' });
    await user.click(menuTrigger);

    const toggle = await waitFor(() => {
      const el = document.querySelector<HTMLButtonElement>('[data-shortcut-toggle="single-key"]');
      expect(el).not.toBeNull();
      return el!;
    });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(toggle!);
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(getSingleKeyShortcutsEnabled()).toBe(false);
    expect(localStorage.getItem(SINGLE_KEY_SHORTCUTS_STORAGE_KEY)).toBe('false');

    fireEvent.click(toggle!);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(getSingleKeyShortcutsEnabled()).toBe(true);
    expect(localStorage.getItem(SINGLE_KEY_SHORTCUTS_STORAGE_KEY)).toBe('true');
  });
});

describe('Stand Space page-turn shortcut', () => {
  const originalMediaDevices = navigator.mediaDevices;

  beforeEach(() => {
    localStorage.clear();
    setSingleKeyShortcutsEnabled(true);
    openBookMock.mockResolvedValue(createSyntheticBook(6));
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getDisplayMedia: vi.fn() },
    });
  });

  afterEach(() => {
    localStorage.clear();
    setSingleKeyShortcutsEnabled(true);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
  });

  async function renderStand() {
    const view = render(
      <Stand
        request={{ mode: 'track', id: 'test_piece' }}
        direct={true}
        close={vi.fn()}
        listenFrom={vi.fn()}
      />,
    );
    await waitFor(() => {
      expect(view.container.querySelector('.stand-page')).not.toBeNull();
    });
    return view;
  }

  function progressText(container: HTMLElement) {
    return container.querySelector('.stand-progress b')?.textContent?.trim();
  }

  function backButton(container: HTMLElement) {
    return container.querySelector<HTMLButtonElement>('.stand-back')!;
  }

  function dispatchKey(
    target: EventTarget,
    init: KeyboardEventInit & { key: string; code: string },
  ) {
    const ev = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(ev);
    return ev;
  }

  it('turns pages on bare Space when single-key shortcuts are enabled', async () => {
    const { container } = await renderStand();
    const main = container.querySelector('#stand-main')!;

    expect(progressText(container)).toBe('1 / 3');
    expect(backButton(container)).toBeDisabled();

    // First Space advances half-page preview; second Space lands on page 2 / 3.
    let ev!: KeyboardEvent;
    act(() => {
      ev = dispatchKey(main, { code: 'Space', key: ' ' });
    });
    expect(ev.defaultPrevented).toBe(true);
    expect(backButton(container)).not.toBeDisabled();

    act(() => {
      ev = dispatchKey(main, { code: 'Space', key: ' ' });
    });
    expect(ev.defaultPrevented).toBe(true);
    expect(progressText(container)).toBe('2 / 3');
  });

  it('suppresses Space page turns when singleKeyShortcutsEnabled is false', async () => {
    setSingleKeyShortcutsEnabled(false);
    const { container } = await renderStand();
    const main = container.querySelector('#stand-main')!;

    expect(progressText(container)).toBe('1 / 3');
    expect(backButton(container)).toBeDisabled();

    let ev!: KeyboardEvent;
    act(() => {
      ev = dispatchKey(main, { code: 'Space', key: ' ' });
    });
    expect(ev.defaultPrevented).toBe(false);
    expect(progressText(container)).toBe('1 / 3');
    expect(backButton(container)).toBeDisabled();
  });

  it('suppresses Shift+Space even when single-key shortcuts are enabled', async () => {
    const { container } = await renderStand();
    const main = container.querySelector('#stand-main')!;

    expect(progressText(container)).toBe('1 / 3');
    expect(backButton(container)).toBeDisabled();

    let ev!: KeyboardEvent;
    act(() => {
      ev = dispatchKey(main, { code: 'Space', key: ' ', shiftKey: true });
    });
    expect(ev.defaultPrevented).toBe(false);
    expect(progressText(container)).toBe('1 / 3');
    expect(backButton(container)).toBeDisabled();
  });

  it('suppresses Space page turns while follow settings are open', async () => {
    const { container } = await renderStand();
    const gear = container.querySelector<HTMLButtonElement>('.stand-follow-gear')!;
    expect(gear).not.toBeNull();

    fireEvent.click(gear);
    expect(gear).toHaveAttribute('aria-pressed', 'true');

    const main = container.querySelector('#stand-main')!;
    let ev!: KeyboardEvent;
    act(() => {
      ev = dispatchKey(main, { code: 'Space', key: ' ' });
    });
    expect(ev.defaultPrevented).toBe(false);
    expect(progressText(container)).toBe('1 / 3');
    expect(backButton(container)).toBeDisabled();
  });

  it('does not hijack Space on focused a.skip-link or buttons inside Stand', async () => {
    const { container } = await renderStand();
    const skipLink = container.querySelector<HTMLAnchorElement>('a.skip-link')!;
    const zoomBtn = container.querySelector<HTMLButtonElement>('header button')!;
    expect(skipLink).not.toBeNull();
    expect(zoomBtn).not.toBeNull();

    skipLink.focus();
    let skipEv!: KeyboardEvent;
    act(() => {
      skipEv = dispatchKey(skipLink, { code: 'Space', key: ' ' });
    });
    expect(skipEv.defaultPrevented).toBe(false);
    expect(progressText(container)).toBe('1 / 3');
    expect(backButton(container)).toBeDisabled();

    zoomBtn.focus();
    let btnEv!: KeyboardEvent;
    act(() => {
      btnEv = dispatchKey(zoomBtn, { code: 'Space', key: ' ' });
    });
    expect(btnEv.defaultPrevented).toBe(false);
    expect(progressText(container)).toBe('1 / 3');
    expect(backButton(container)).toBeDisabled();
  });

  it('keeps PageDown, ArrowRight, PageUp, ArrowLeft, Home, and End working when single-key shortcuts are disabled', async () => {
    setSingleKeyShortcutsEnabled(false);
    const { container } = await renderStand();
    const main = container.querySelector('#stand-main')!;

    expect(progressText(container)).toBe('1 / 3');
    expect(backButton(container)).toBeDisabled();

    // PageDown -> half-turn preview; ArrowRight -> page 2 / 3
    act(() => {
      dispatchKey(main, { code: 'PageDown', key: 'PageDown' });
    });
    expect(backButton(container)).not.toBeDisabled();

    act(() => {
      dispatchKey(main, { code: 'ArrowRight', key: 'ArrowRight' });
    });
    expect(progressText(container)).toBe('2 / 3');

    // PageUp -> back to half-turn preview on page 1; ArrowLeft -> start of page 1 / 3
    act(() => {
      dispatchKey(main, { code: 'PageUp', key: 'PageUp' });
    });
    expect(progressText(container)).toBe('1 / 3');
    expect(backButton(container)).not.toBeDisabled();

    act(() => {
      dispatchKey(main, { code: 'ArrowLeft', key: 'ArrowLeft' });
    });
    expect(progressText(container)).toBe('1 / 3');
    expect(backButton(container)).toBeDisabled();

    // End -> last page (3 / 3); Home -> first page (1 / 3)
    act(() => {
      dispatchKey(main, { code: 'End', key: 'End' });
    });
    expect(progressText(container)).toBe('3 / 3');

    act(() => {
      dispatchKey(main, { code: 'Home', key: 'Home' });
    });
    expect(progressText(container)).toBe('1 / 3');
    expect(backButton(container)).toBeDisabled();
  });
});
