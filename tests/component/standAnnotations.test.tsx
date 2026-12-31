import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { Book } from '@/components/music/standBook';
import { useScoreAnnotationsStore } from '@/store/scoreAnnotations';
import { setLocale } from '@/i18n';

const { openBookMock } = vi.hoisted(() => ({
  openBookMock: vi.fn(),
}));

vi.mock('@/components/music/standBook', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/components/music/standBook')>();
  return {
    ...actual,
    openBook: openBookMock,
  };
});

vi.mock('@/components/FollowScorePanel', () => ({
  SystemImages: () => <g data-testid="mock-system-images" />,
}));

import Stand from '@/components/music/Stand';

function makeStandBook(): Book {
  const rowsData = Array.from({ length: 12 }, (_, idx) => ({
    page: 0,
    moment: idx,
    end: idx + 1,
    left: 10,
    right: 90,
    top: 10 + idx * 20,
    bottom: 24 + idx * 20,
  }));
  const measures = rowsData.flatMap((_row, rowIdx) => [
    { moment: rowIdx, end: rowIdx + 0.5, number: rowIdx * 2 + 1, left: 10, right: 50, row: rowIdx },
    { moment: rowIdx + 0.5, end: rowIdx + 1, number: rowIdx * 2 + 2, left: 50, right: 90, row: rowIdx },
  ]);
  return {
    scoreKey: 'catalog:test_annotations_piece',
    score: {
      rows: rowsData,
      measures,
      repeats: '',
      pages: [{ box: [0, 0, 100, 100] }],
    },
    rows: rowsData.map((row, index) => ({
      row,
      index,
      measures: measures.filter((m) => m.row === index),
      ratio: 0.2,
    })),
    pages: ['<svg viewBox="0 0 100 100"></svg>'],
    anchor: 1,
    times: new Map(),
    title: 'Test Sonata',
    credit: 'Composer · Op. 1',
    play: undefined,
    midi: { duration: 10, tracks: [], header: { tempos: [], timeSignatures: [], ppq: 480 } } as unknown as Book['midi'],
    ornaments: [],
    rawAnnotations: [],
    composer: 'Composer',
    notes: [],
    pausedBar: undefined,
  };
}

describe('Stand measure-anchored SVG annotations', () => {
  beforeEach(() => {
    localStorage.clear();
    setLocale('zh-CN');
    useScoreAnnotationsStore.setState({ visible: true, docs: {}, loaded: {} });
    openBookMock.mockReset();
    openBookMock.mockResolvedValue(makeStandBook());

    class MockResizeObserver {
      cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
      }
      observe(target: Element) {
        this.cb(
          [{ contentRect: { width: 900, height: 600 }, target } as ResizeObserverEntry],
          this as unknown as ResizeObserver,
        );
      }
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver);
  });

  async function renderStand() {
    const close = vi.fn();
    const utils = render(
      <Stand
        request={{ mode: 'score', id: 'test_annotations_piece' }}
        direct={false}
        close={close}
        listenFrom={vi.fn()}
      />,
    );
    await waitFor(() => {
      expect(utils.container.querySelector('.stand-system svg')).not.toBeNull();
    });
    return { ...utils, close };
  }

  it('adds fingering, bar highlight, and short text note, supports undo/redo, clear, visibility toggle, and gesture isolation', async () => {
    const { container, close } = await renderStand();

    // Enter annotation mode
    const editBtn = screen.getByRole('button', { name: '标注谱面' });
    fireEvent.click(editBtn);
    expect(screen.getByRole('toolbar', { name: '谱面标注工具栏' })).toBeInTheDocument();

    // Gesture & keyboard isolation while annotating: ArrowRight and Space must NOT turn the page
    const progressBefore = container.querySelector('.stand-progress b')?.textContent;
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: ' ', code: 'Space' });
    expect(container.querySelector('.stand-progress b')?.textContent).toBe(progressBefore);

    // Place fingering digit '3' on the first system hit layer
    fireEvent.click(screen.getByRole('button', { name: '指法 3' }));
    const hitRect = container.querySelector('.score-ann-hit')!;
    expect(hitRect).not.toBeNull();
    fireEvent.pointerDown(hitRect, { button: 0, clientX: 50, clientY: 50 });

    await waitFor(() => {
      const fingering = container.querySelector('.score-ann-fingering');
      expect(fingering).not.toBeNull();
      expect(fingering?.getAttribute('data-digit')).toBe('3');
    });

    // Switch to highlight tool and tap system to add a bar highlight
    fireEvent.click(screen.getByRole('button', { name: '高亮' }));
    fireEvent.pointerDown(container.querySelector('.score-ann-hit')!, { button: 0, clientX: 50, clientY: 50 });
    await waitFor(() => {
      expect(container.querySelector('.score-ann-highlight')).not.toBeNull();
    });

    // Switch to note tool, place a note, and edit its text
    fireEvent.click(screen.getByRole('button', { name: '注释' }));
    fireEvent.pointerDown(container.querySelector('.score-ann-hit')!, { button: 0, clientX: 50, clientY: 50 });
    const noteInput = await screen.findByLabelText('注释内容');
    fireEvent.change(noteInput, { target: { value: '轻柔渐弱' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));

    await waitFor(() => {
      const noteEl = container.querySelector('.score-ann-note text');
      expect(noteEl?.textContent).toBe('轻柔渐弱');
    });

    // Undo reverts note text edit, Redo restores it
    fireEvent.click(screen.getByRole('button', { name: '撤销' }));
    await waitFor(() => {
      expect(container.querySelector('.score-ann-note text')?.textContent).toBe('注释');
    });
    fireEvent.click(screen.getByRole('button', { name: '重做' }));
    await waitFor(() => {
      expect(container.querySelector('.score-ann-note text')?.textContent).toBe('轻柔渐弱');
    });

    // Escape exits annotation mode without closing Stand
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('toolbar', { name: '谱面标注工具栏' })).toBeNull();
    expect(close).not.toHaveBeenCalled();

    // Markings remain visible in reading mode
    expect(container.querySelector('.score-ann-fingering')).not.toBeNull();
    expect(container.querySelector('.score-ann-highlight')).not.toBeNull();
    expect(container.querySelector('.score-ann-note')).not.toBeNull();

    // Visibility toggle hides all markings without deleting data, and restores them
    fireEvent.click(screen.getByRole('button', { name: '隐藏标注' }));
    expect(container.querySelector('.score-ann-fingering')).toBeNull();
    expect(container.querySelector('.score-ann-highlight')).toBeNull();
    expect(container.querySelector('.score-ann-note')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '显示标注' }));
    expect(container.querySelector('.score-ann-fingering')).not.toBeNull();
    expect(container.querySelector('.score-ann-highlight')).not.toBeNull();
    expect(container.querySelector('.score-ann-note')).not.toBeNull();

    // Exiting annotation mode restores keyboard page turns (2 half-page turns advance from 1 / 2 to 2 / 2)
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(container.querySelector('.stand-progress b')?.textContent).not.toBe(progressBefore);

    // Re-enter annotation mode and clear all markings with inline confirmation (no window.confirm)
    fireEvent.click(screen.getByRole('button', { name: '标注谱面' }));
    fireEvent.click(screen.getByRole('button', { name: '清空全谱' }));
    fireEvent.click(screen.getByRole('button', { name: '确认清空' }));
    expect(container.querySelector('.score-ann-fingering')).toBeNull();
    expect(container.querySelector('.score-ann-highlight')).toBeNull();
    expect(container.querySelector('.score-ann-note')).toBeNull();

    // Undo restores cleared markings
    fireEvent.click(screen.getByRole('button', { name: '撤销' }));
    await waitFor(() => {
      expect(useScoreAnnotationsStore.getState().docs['catalog:test_annotations_piece']?.items).toHaveLength(3);
    });
  });
});
