import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { FollowScore } from '../../engine/followScore';
import { singleSystemScore, watchScoreHeight } from '../../engine/sheetLayout';
import { t } from '../../i18n';
import { SystemImages } from '../FollowScorePanel';
import { Button } from '../ui/button';
import { useReaderTopOffset } from './useReaderTopOffset';
import './instantSheet.css';

export interface InstantSheetPreviewProps {
  score: FollowScore;
  pages: string[];
  compact: boolean;
  bookTitle: string;
  statusText: string;
  onError?: () => void;
}

export function InstantSheetPreview({
  score,
  pages,
  compact,
  bookTitle,
  statusText,
  onError,
}: InstantSheetPreviewProps) {
  const reader = useRef<HTMLDivElement>(null);
  const shortLandscape = useSyncExternalStore(watchScoreHeight, singleSystemScore);
  const singleRow = shortLandscape;
  const step = singleRow ? 1 : 2;
  const rowCount = score.rows.length;
  const [startRow, setStartRow] = useState(0);

  useReaderTopOffset(reader, true, [rowCount, compact]);

  // Reset to opening system when a new score loads, and clamp on layout change.
  useEffect(() => {
    setStartRow(0);
  }, [score]);

  const clampedStart = Math.max(0, Math.min(startRow, Math.max(0, rowCount - 1)));
  const pageCount = Math.max(1, Math.ceil(rowCount / step));
  const currentPage = Math.min(pageCount, Math.floor(clampedStart / step) + 1);

  const handleFail = useCallback(() => {
    onError?.();
  }, [onError]);

  const fullWidth = useMemo(
    () => score.rows.reduce((max, row) => Math.max(max, row.right - row.left + 4), 0),
    [score],
  );
  const rowFrameWidth = useCallback(
    (width: number) => (fullWidth > 0 && width < fullWidth * 0.85 ? fullWidth : width),
    [fullWidth],
  );
  const slotHeight = useMemo(() => {
    const ratio = score.rows.reduce((max, row) => {
      const w = rowFrameWidth(row.right - row.left + 4);
      return w > 0 ? Math.max(max, (row.bottom - row.top + 1.4) / w) : max;
    }, 0);
    return `min(${ratio * 100}cqw, var(--row-limit))`;
  }, [score, rowFrameWidth]);

  const visibleRows = useMemo(() => {
    const indices: number[] = [];
    for (let i = clampedStart; i < Math.min(rowCount, clampedStart + step); i++) {
      indices.push(i);
    }
    return indices.map((rowIndex) => {
      const row = score.rows[rowIndex];
      const height = row.bottom - row.top;
      const width = row.right - row.left + 4;
      const frameWidth = rowFrameWidth(width);
      return {
        rowIndex,
        row,
        height,
        frameWidth,
        ratio: (height + 1.4) / frameWidth,
      };
    });
  }, [score.rows, clampedStart, rowCount, step, rowFrameWidth]);

  if (!visibleRows.length) return null;

  const averageRatio = visibleRows.reduce((sum, r) => sum + r.ratio, 0) / visibleRows.length;

  return (
    <div
      className="desk-reader instant-sheet-reader"
      ref={reader}
      data-expanded="false"
      data-instant-preview="true"
    >
      <div className="instant-sheet-header">
        <div className="instant-sheet-status" role="status">
          <span className="instant-sheet-dot" aria-hidden="true" />
          <span className="instant-sheet-status-text">{statusText}</span>
        </div>
        {pageCount > 1 && (
          <div className="page-turn instant-sheet-pager">
            <Button
              size="icon"
              variant="ghost"
              disabled={clampedStart <= 0}
              aria-label={t('上一页')}
              onClick={() => setStartRow((prev) => Math.max(0, prev - step))}
            >
              <ChevronLeft aria-hidden />
            </Button>
            <span className="whitespace-nowrap">
              <b>{currentPage}</b> / {pageCount}
            </span>
            <Button
              size="icon"
              variant="ghost"
              disabled={clampedStart + step >= rowCount}
              aria-label={t('下一页')}
              onClick={() =>
                setStartRow((prev) => Math.min(Math.max(0, rowCount - 1), prev + step))
              }
            >
              <ChevronRight aria-hidden />
            </Button>
          </div>
        )}
      </div>
      <div className="score-stage">
        <div className="score-book">
          <div className="score-binding" aria-hidden="true" />
          <div className="score-ribbon" aria-hidden="true" />
          <div className="score-book-heading" aria-hidden="true">
            <span className="score-book-caption">
              <span className="score-book-title">{bookTitle}</span>
            </span>
          </div>
          <div
            className="follow-score"
            role="group"
            data-compact={compact}
            aria-label={t('随奏谱')}
          >
            <div
              className="follow-systems"
              data-playing="false"
              data-rows={singleRow ? 1 : 2}
              style={{
                minHeight: singleRow
                  ? slotHeight
                  : `calc(2 * ${slotHeight} + var(--system-gap))`,
              }}
            >
              {visibleRows.map(({ rowIndex, row, height, frameWidth, ratio }, pos) => (
                <div
                  key={rowIndex}
                  className={pos === 0 ? 'follow-row follow-highlight' : 'follow-row'}
                >
                  <svg
                    className="follow-system"
                    role="group"
                    style={{ height: `calc(${slotHeight} * ${ratio / averageRatio})` }}
                    aria-label={t('第 {0} 行钢琴谱', rowIndex + 1)}
                    data-row={rowIndex + 1}
                    data-current={pos === 0}
                    viewBox={`${row.left - 3} ${row.top - 0.7} ${frameWidth} ${height + 1.4}`}
                  >
                    <SystemImages
                      row={row}
                      page={pages[row.page]}
                      pageBox={score.pages[row.page].box}
                      book
                      fail={handleFail}
                    />
                  </svg>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
