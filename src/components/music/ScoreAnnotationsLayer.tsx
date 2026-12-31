import { memo, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  HIGHLIGHT_SWATCHES,
  measureLocalToSvg,
  svgPointToMeasureLocal,
  type ScoreAnnotation,
  type ScoreMeasureBounds,
  type ScoreSystemBounds,
  type AnnotationTool,
} from '../../store/scoreAnnotations';

export interface ScoreAnnotationsLayerProps {
  row: ScoreSystemBounds & { left: number; right: number };
  measures: readonly ScoreMeasureBounds[];
  items: readonly ScoreAnnotation[];
  interactive?: boolean;
  tool?: AnnotationTool;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onPlaceFingering?: (measure: number, x: number, y: number) => void;
  onToggleHighlight?: (measure: number) => void;
  onPlaceNote?: (measure: number, x: number, y: number) => void;
  onMoveAnnotation?: (id: string, measure: number, x: number, y: number) => void;
}

function clientToSvgPoint(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number,
  fallbackBox: { x: number; y: number; width: number; height: number },
): { x: number; y: number } {
  const ctm = typeof svg.getScreenCTM === 'function' ? svg.getScreenCTM() : null;
  if (ctm && typeof svg.createSVGPoint === 'function') {
    const inv = ctm.inverse();
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const mapped = pt.matrixTransform(inv);
    if (Number.isFinite(mapped.x) && Number.isFinite(mapped.y)) {
      return { x: mapped.x, y: mapped.y };
    }
  }
  const rect = svg.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    return {
      x: fallbackBox.x + ((clientX - rect.left) / rect.width) * fallbackBox.width,
      y: fallbackBox.y + ((clientY - rect.top) / rect.height) * fallbackBox.height,
    };
  }
  return { x: fallbackBox.x + fallbackBox.width * 0.5, y: fallbackBox.y + fallbackBox.height * 0.5 };
}

function estimateTextUnits(text: string): number {
  let units = 0;
  for (const ch of text) {
    units += ch.charCodeAt(0) > 0x2e80 ? 1.0 : 0.6;
  }
  return Math.max(2.2, units);
}

export const ScoreAnnotationsLayer = memo(function ScoreAnnotationsLayer({
  row,
  measures,
  items,
  interactive = false,
  tool = 'select',
  selectedId = null,
  onSelect,
  onPlaceFingering,
  onToggleHighlight,
  onPlaceNote,
  onMoveAnnotation,
}: ScoreAnnotationsLayerProps) {
  const measureMap = useMemo(() => {
    const map = new Map<number, ScoreMeasureBounds>();
    for (const m of measures) map.set(m.number, m);
    return map;
  }, [measures]);

  const [dragState, setDragState] = useState<{
    id: string;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    moved: boolean;
    measure: number;
    x: number;
    y: number;
  } | null>(null);
  const dragRef = useRef(dragState);
  dragRef.current = dragState;

  const rowItems = useMemo(
    () => items.filter((item) => measureMap.has(item.measure)),
    [items, measureMap],
  );

  if (!interactive && rowItems.length === 0) return null;

  const boxX = row.left - 3;
  const boxY = row.top - 0.7;
  const boxWidth = row.right - row.left + 4;
  const boxHeight = row.bottom - row.top + 1.4;
  const fallbackBox = { x: boxX, y: boxY, width: boxWidth, height: boxHeight };
  const sysHeight = Math.max(6, row.bottom - row.top);
  const unit = Math.max(1.05, Math.min(2.4, sysHeight * 0.145));

  const highlights = rowItems.filter((item) => item.kind === 'highlight');
  const marks = rowItems.filter((item) => item.kind !== 'highlight');

  function handleCanvasPointerDown(e: ReactPointerEvent<SVGRectElement>) {
    if (!interactive || e.button !== 0) return;
    e.stopPropagation();
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const pt = clientToSvgPoint(svg, e.clientX, e.clientY, fallbackBox);
    const local = svgPointToMeasureLocal(pt.x, pt.y, measures, row);
    if (!local) return;
    if (tool === 'fingering') {
      onPlaceFingering?.(local.measure, local.x, local.y);
    } else if (tool === 'highlight') {
      onToggleHighlight?.(local.measure);
    } else if (tool === 'note') {
      onPlaceNote?.(local.measure, local.x, local.y);
    } else {
      onSelect?.(null);
    }
  }

  function handleMarkPointerDown(item: ScoreAnnotation, e: ReactPointerEvent<SVGGElement>) {
    if (!interactive || e.button !== 0) return;
    e.stopPropagation();
    if (item.kind === 'highlight') {
      if (tool === 'highlight') {
        onToggleHighlight?.(item.measure);
      } else {
        onSelect?.(item.id);
      }
      return;
    }
    onSelect?.(item.id);
    if (tool !== 'select') return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch { /* Synthetic event in tests may not support pointer capture. */ }
    setDragState({
      id: item.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false,
      measure: item.measure,
      x: item.x,
      y: item.y,
    });
  }

  function handleMarkPointerMove(e: ReactPointerEvent<SVGGElement>) {
    const current = dragRef.current;
    if (!current || current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const moved =
      current.moved ||
      Math.hypot(e.clientX - current.startClientX, e.clientY - current.startClientY) >= 4;
    if (!moved) return;
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const pt = clientToSvgPoint(svg, e.clientX, e.clientY, fallbackBox);
    const local = svgPointToMeasureLocal(pt.x, pt.y, measures, row);
    if (!local) return;
    setDragState((prev) => (prev ? { ...prev, moved: true, ...local } : null));
  }

  function handleMarkPointerUp(e: ReactPointerEvent<SVGGElement>) {
    const current = dragRef.current;
    if (!current || current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    setDragState(null);
    if (current.moved) {
      onMoveAnnotation?.(current.id, current.measure, current.x, current.y);
    }
  }

  return (
    <g
      className="score-annotations"
      data-interactive={interactive ? 'true' : undefined}
      data-tool={interactive ? tool : undefined}
      style={{ pointerEvents: interactive ? 'auto' : 'none' }}
    >
      {/* Bar highlights sit beneath fingerings and notes */}
      {highlights.map((item) => {
        const measure = measureMap.get(item.measure);
        if (!measure) return null;
        const swatch = HIGHLIGHT_SWATCHES[item.color];
        const isSelected = interactive && selectedId === item.id;
        return (
          <g
            key={item.id}
            className="score-ann-highlight"
            data-annotation-id={item.id}
            data-annotation-kind="highlight"
            data-measure={item.measure}
            data-color={item.color}
            data-selected={isSelected ? 'true' : undefined}
            onPointerDown={interactive ? (e) => handleMarkPointerDown(item, e) : undefined}
          >
            <rect
              x={measure.left + 0.1}
              y={row.top - 0.35}
              width={Math.max(0.5, measure.right - measure.left - 0.2)}
              height={row.bottom - row.top + 0.7}
              rx={unit * 0.2}
              fill={swatch.fill}
              fillOpacity={isSelected ? 0.36 : 0.24}
              stroke={isSelected ? swatch.stroke : 'none'}
              strokeWidth={isSelected ? unit * 0.14 : 0}
            />
          </g>
        );
      })}

      {/* Transparent hit target captures placement taps across the entire system */}
      {interactive && (
        <rect
          className="score-ann-hit"
          x={boxX}
          y={boxY}
          width={boxWidth}
          height={boxHeight}
          fill="transparent"
          onPointerDown={handleCanvasPointerDown}
        />
      )}

      {/* Fingerings and text notes */}
      {marks.map((item) => {
        const activeDrag = dragState?.id === item.id ? dragState : null;
        const effectiveMeasureNum = activeDrag ? activeDrag.measure : item.measure;
        const measure = measureMap.get(effectiveMeasureNum);
        if (!measure) return null;
        const { svgX, svgY } = measureLocalToSvg(
          measure,
          row,
          activeDrag ? activeDrag.x : item.x,
          activeDrag ? activeDrag.y : item.y,
        );
        const isSelected = interactive && selectedId === item.id;

        if (item.kind === 'fingering') {
          const radius = unit * 0.64;
          return (
            <g
              key={item.id}
              className="score-ann-fingering"
              transform={`translate(${svgX.toFixed(3)} ${svgY.toFixed(3)})`}
              data-annotation-id={item.id}
              data-annotation-kind="fingering"
              data-measure={effectiveMeasureNum}
              data-digit={item.digit}
              data-selected={isSelected ? 'true' : undefined}
              style={interactive ? { cursor: tool === 'select' ? 'grab' : 'pointer' } : undefined}
              onPointerDown={interactive ? (e) => handleMarkPointerDown(item, e) : undefined}
              onPointerMove={interactive ? handleMarkPointerMove : undefined}
              onPointerUp={interactive ? handleMarkPointerUp : undefined}
              onPointerCancel={interactive ? () => setDragState(null) : undefined}
            >
              <circle
                r={radius}
                fill="#fffcf6"
                fillOpacity="0.94"
                stroke={isSelected ? '#bf4923' : '#6c5a49'}
                strokeWidth={isSelected ? unit * 0.16 : unit * 0.08}
              />
              <text
                x="0"
                y={unit * 0.31}
                textAnchor="middle"
                fontSize={unit * 0.92}
                fontWeight="700"
                fill={isSelected ? '#bf4923' : '#261e17'}
              >
                {item.digit}
              </text>
            </g>
          );
        }

        if (item.kind === 'note') {
          const fontSize = unit * 0.72;
          const padX = unit * 0.42;
          const boxH = unit * 1.24;
          const textW = estimateTextUnits(item.text) * fontSize;
          const boxW = Math.max(unit * 1.8, textW + padX * 2);
          return (
            <g
              key={item.id}
              className="score-ann-note"
              transform={`translate(${svgX.toFixed(3)} ${svgY.toFixed(3)})`}
              data-annotation-id={item.id}
              data-annotation-kind="note"
              data-measure={effectiveMeasureNum}
              data-selected={isSelected ? 'true' : undefined}
              style={interactive ? { cursor: tool === 'select' ? 'grab' : 'pointer' } : undefined}
              onPointerDown={interactive ? (e) => handleMarkPointerDown(item, e) : undefined}
              onPointerMove={interactive ? handleMarkPointerMove : undefined}
              onPointerUp={interactive ? handleMarkPointerUp : undefined}
              onPointerCancel={interactive ? () => setDragState(null) : undefined}
            >
              <rect
                x={-boxW / 2}
                y={-boxH / 2}
                width={boxW}
                height={boxH}
                rx={unit * 0.24}
                fill="#fffaf0"
                fillOpacity="0.95"
                stroke={isSelected ? '#bf4923' : '#b8853a'}
                strokeWidth={isSelected ? unit * 0.14 : unit * 0.08}
              />
              <text
                x="0"
                y={fontSize * 0.34}
                textAnchor="middle"
                fontSize={fontSize}
                fontWeight="500"
                fill="#261e17"
              >
                {item.text}
              </text>
            </g>
          );
        }

        return null;
      })}
    </g>
  );
});
