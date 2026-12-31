import { describe, expect, it } from 'vitest';
import {
  createAnnotationHistory,
  emptyAnnotationDocument,
  isValidScoreKey,
  measureLocalToSvg,
  mergeAnnotationDocuments,
  pushAnnotationHistory,
  redoAnnotationHistory,
  sanitizeAnnotationDocument,
  svgPointToMeasureLocal,
  undoAnnotationHistory,
  type ScoreAnnotation,
  type ScoreMeasureBounds,
  type ScoreSystemBounds,
} from '@/store/scoreAnnotations';

describe('scoreAnnotations coordinate anchoring and reflow stability', () => {
  it('round-trips SVG coordinates to normalized measure coordinates and reflows cleanly across zoom/layout changes', () => {
    // Desktop layout: measure 4 is in system 0 at x=[60, 100], y=[10, 26]
    const desktopRow: ScoreSystemBounds = { top: 10, bottom: 26 };
    const desktopMeasures: ScoreMeasureBounds[] = [
      { number: 3, left: 20, right: 60 },
      { number: 4, left: 60, right: 100 },
    ];

    const local = svgPointToMeasureLocal(80, 14, desktopMeasures, desktopRow);
    expect(local).toEqual({ measure: 4, x: 0.5, y: 0.25 });

    // Reflowed compact/large layout: measure 4 moved to system 1 with narrower width and shifted Y
    const compactRow: ScoreSystemBounds = { top: 44, bottom: 64 };
    const compactMeasure4: ScoreMeasureBounds = { number: 4, left: 12, right: 42 };

    const reflowed = measureLocalToSvg(compactMeasure4, compactRow, local!.x, local!.y);
    expect(reflowed.svgX).toBeCloseTo(27, 4); // 12 + 0.5 * 30
    expect(reflowed.svgY).toBeCloseTo(49, 4); // 44 + 0.25 * 20
  });

  it('clamps clicks outside measure bounds to the nearest measure and preserves above/below staff offsets', () => {
    const row: ScoreSystemBounds = { top: 20, bottom: 36 };
    const measures: ScoreMeasureBounds[] = [
      { number: 1, left: 10, right: 40 },
      { number: 2, left: 40, right: 70 },
    ];

    // Click slightly above staff in measure 1
    const above = svgPointToMeasureLocal(25, 16, measures, row);
    expect(above).toEqual({ measure: 1, x: 0.5, y: -0.25 });

    // Click in right margin past measure 2 snaps to measure 2
    const rightMargin = svgPointToMeasureLocal(78, 28, measures, row);
    expect(rightMargin?.measure).toBe(2);
    expect(rightMargin?.x).toBe(0.96);
    expect(rightMargin?.y).toBe(0.5);
  });

  it('validates stable score keys (catalog and file SHA-256)', () => {
    expect(isValidScoreKey('catalog:beethoven_moonlight_1')).toBe(true);
    expect(isValidScoreKey('file:' + 'a'.repeat(64))).toBe(true);
    expect(isValidScoreKey('catalog:bad/key')).toBe(false);
    expect(isValidScoreKey('file:short')).toBe(false);
    expect(isValidScoreKey('')).toBe(false);
  });
});

describe('scoreAnnotations sanitization, merging, and undo/redo history', () => {
  it('sanitizes malformed items, trims note text, and deduplicates bar highlights per measure', () => {
    const doc = sanitizeAnnotationDocument(
      {
        version: 1,
        scoreKey: 'catalog:test_piece',
        updatedAt: 500,
        items: [
          { id: 'f1', kind: 'fingering', measure: 2, digit: '3', x: 0.4, y: 0.1, updatedAt: 100 },
          { id: 'bad-digit', kind: 'fingering', measure: 2, digit: '9', x: 0.4, y: 0.1, updatedAt: 100 },
          { id: 'h1', kind: 'highlight', measure: 2, color: 'amber', updatedAt: 100 },
          { id: 'h2', kind: 'highlight', measure: 2, color: 'rose', updatedAt: 200 },
          { id: 'n1', kind: 'note', measure: 3, text: '  molto espressivo  ', x: 0.5, y: -0.2, updatedAt: 300 },
          { id: 'n-empty', kind: 'note', measure: 3, text: '   ', x: 0.5, y: 0.5, updatedAt: 300 },
        ],
      },
      'catalog:test_piece',
    );

    expect(doc.items).toHaveLength(3);
    expect(doc.items.find((i) => i.id === 'f1')).toBeTruthy();
    expect(doc.items.find((i) => i.id === 'h2')).toMatchObject({ kind: 'highlight', measure: 2, color: 'rose' });
    expect(doc.items.find((i) => i.id === 'h1')).toBeUndefined();
    expect(doc.items.find((i) => i.id === 'n1')).toMatchObject({ kind: 'note', text: 'molto espressivo' });
  });

  it('merges local and remote documents deterministically', () => {
    const local = sanitizeAnnotationDocument(
      {
        version: 1,
        scoreKey: 'catalog:piece',
        updatedAt: 200,
        items: [{ id: 'a', kind: 'fingering', measure: 1, digit: '2', x: 0.3, y: 0.2, updatedAt: 200 }],
      },
      'catalog:piece',
    );
    const remote = sanitizeAnnotationDocument(
      {
        version: 1,
        scoreKey: 'catalog:piece',
        updatedAt: 300,
        items: [{ id: 'b', kind: 'highlight', measure: 2, color: 'sky', updatedAt: 300 }],
      },
      'catalog:piece',
    );

    const merged = mergeAnnotationDocuments(local, remote);
    expect(merged.updatedAt).toBe(300);
    expect(merged.items.map((i) => i.id).sort()).toEqual(['a', 'b']);

    // Empty local adopts remote directly
    expect(mergeAnnotationDocuments(emptyAnnotationDocument('catalog:piece'), remote).items).toHaveLength(1);
  });

  it('supports undo and redo history transitions', () => {
    const itemA: ScoreAnnotation = { id: 'a', kind: 'fingering', measure: 1, digit: '1', x: 0.5, y: 0.2, updatedAt: 1 };
    const itemB: ScoreAnnotation = { id: 'b', kind: 'highlight', measure: 1, color: 'amber', updatedAt: 2 };

    let history = createAnnotationHistory([]);
    history = pushAnnotationHistory(history, [itemA]);
    history = pushAnnotationHistory(history, [itemA, itemB]);
    expect(history.present).toHaveLength(2);

    history = undoAnnotationHistory(history);
    expect(history.present).toEqual([itemA]);
    expect(history.future).toHaveLength(1);

    history = undoAnnotationHistory(history);
    expect(history.present).toEqual([]);

    history = redoAnnotationHistory(history);
    expect(history.present).toEqual([itemA]);
  });
});
