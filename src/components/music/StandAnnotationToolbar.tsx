import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  Check,
  Eraser,
  Highlighter,
  MousePointer2,
  Redo2,
  StickyNote,
  Trash2,
  Undo2,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { t, type MessageKey } from '../../i18n';
import {
  FINGERING_DIGITS,
  HIGHLIGHT_COLORS,
  HIGHLIGHT_SWATCHES,
  MAX_NOTE_LENGTH,
  type AnnotationTool,
  type FingeringDigit,
  type HighlightColor,
  type ScoreAnnotation,
  type ScoreAnnotationDocument,
} from '../../store/scoreAnnotations';

const StandAnnotationSync = lazy(() => import('./StandAnnotationSync'));

export interface StandAnnotationToolbarProps {
  tool: AnnotationTool;
  onToolChange: (tool: AnnotationTool) => void;
  activeDigit: FingeringDigit;
  onDigitChange: (digit: FingeringDigit) => void;
  activeColor: HighlightColor;
  onColorChange: (color: HighlightColor) => void;
  selected: ScoreAnnotation | null;
  onUpdateSelectedDigit: (digit: FingeringDigit) => void;
  onUpdateSelectedColor: (color: HighlightColor) => void;
  onUpdateSelectedNote: (text: string) => void;
  onDeleteSelected: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  hasAny: boolean;
  onClearBar: (measure: number) => void;
  onClearAll: () => void;
  onDone: () => void;
  publishableKey?: string | null;
  scoreKey: string;
  document: ScoreAnnotationDocument;
  onMergedCloud: (doc: ScoreAnnotationDocument) => void;
}

export function StandAnnotationToolbar({
  tool,
  onToolChange,
  activeDigit,
  onDigitChange,
  activeColor,
  onColorChange,
  selected,
  onUpdateSelectedDigit,
  onUpdateSelectedColor,
  onUpdateSelectedNote,
  onDeleteSelected,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  hasAny,
  onClearBar,
  onClearAll,
  onDone,
  publishableKey,
  scoreKey,
  document,
  onMergedCloud,
}: StandAnnotationToolbarProps) {
  const [noteDraft, setNoteDraft] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    toolbarRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (selected?.kind === 'note') {
      setNoteDraft(selected.text);
    } else {
      setNoteDraft('');
    }
  }, [selected?.id, selected?.kind === 'note' ? selected.text : '']);

  useEffect(() => {
    setConfirmClearAll(false);
  }, [hasAny]);

  const commitNote = () => {
    if (selected?.kind !== 'note') return;
    const trimmed = noteDraft.trim().slice(0, MAX_NOTE_LENGTH);
    if (!trimmed) {
      onDeleteSelected();
    } else {
      onUpdateSelectedNote(trimmed);
    }
  };

  return (
    <div
      ref={toolbarRef}
      tabIndex={-1}
      className="stand-ann-toolbar"
      role="toolbar"
      aria-label={t('谱面标注工具栏')}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="stand-ann-row">
        <div className="stand-ann-group" role="group" aria-label={t('标注工具')}>
          <Button
            variant="ghost"
            size="sm"
            className="stand-ann-tool"
            aria-pressed={tool === 'select'}
            title={t('选择或拖动标注')}
            onClick={() => onToolChange('select')}
          >
            <MousePointer2 aria-hidden="true" />
            <span>{t('选择')}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="stand-ann-tool"
            aria-pressed={tool === 'fingering'}
            title={t('点击谱面添加指法（1–5）')}
            onClick={() => onToolChange('fingering')}
          >
            <span className="stand-ann-glyph" aria-hidden="true">1</span>
            <span>{t('指法')}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="stand-ann-tool"
            aria-pressed={tool === 'highlight'}
            title={t('点击小节添加高亮')}
            onClick={() => onToolChange('highlight')}
          >
            <Highlighter aria-hidden="true" />
            <span>{t('高亮')}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="stand-ann-tool"
            aria-pressed={tool === 'note'}
            title={t('点击谱面添加简短注释')}
            onClick={() => onToolChange('note')}
          >
            <StickyNote aria-hidden="true" />
            <span>{t('注释')}</span>
          </Button>
        </div>

        {(tool === 'fingering' || selected?.kind === 'fingering') && (
          <div className="stand-ann-group stand-ann-digits" role="group" aria-label={t('指法数字')}>
            {FINGERING_DIGITS.map((digit) => {
              const pressed = selected?.kind === 'fingering'
                ? selected.digit === digit
                : activeDigit === digit;
              return (
                <Button
                  key={digit}
                  variant="ghost"
                  size="sm"
                  className="stand-ann-digit"
                  aria-pressed={pressed}
                  aria-label={t('指法 {0}', digit)}
                  onClick={() => {
                    onDigitChange(digit);
                    if (selected?.kind === 'fingering') onUpdateSelectedDigit(digit);
                  }}
                >
                  {digit}
                </Button>
              );
            })}
          </div>
        )}

        {(tool === 'highlight' || selected?.kind === 'highlight') && (
          <div className="stand-ann-group stand-ann-colors" role="group" aria-label={t('高亮颜色')}>
            {HIGHLIGHT_COLORS.map((color) => {
              const swatch = HIGHLIGHT_SWATCHES[color];
              const pressed = selected?.kind === 'highlight'
                ? selected.color === color
                : activeColor === color;
              const label = t(swatch.labelKey as MessageKey);
              return (
                <Button
                  key={color}
                  variant="ghost"
                  size="icon"
                  className="stand-ann-swatch"
                  aria-pressed={pressed}
                  aria-label={label}
                  title={label}
                  onClick={() => {
                    onColorChange(color);
                    if (selected?.kind === 'highlight') onUpdateSelectedColor(color);
                  }}
                >
                  <span
                    className="stand-ann-dot"
                    style={{ backgroundColor: swatch.fill, borderColor: swatch.stroke }}
                    aria-hidden="true"
                  />
                </Button>
              );
            })}
          </div>
        )}

        <div className="stand-ann-group stand-ann-history" role="group" aria-label={t('撤销与重做')}>
          <Button
            variant="ghost"
            size="icon"
            disabled={!canUndo}
            aria-label={t('撤销')}
            title={t('撤销')}
            onClick={onUndo}
          >
            <Undo2 aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            disabled={!canRedo}
            aria-label={t('重做')}
            title={t('重做')}
            onClick={onRedo}
          >
            <Redo2 aria-hidden="true" />
          </Button>
        </div>

        <div className="stand-ann-group stand-ann-clear">
          {selected && (
            <Button
              variant="ghost"
              size="sm"
              title={t('清除第 {0} 小节标注', selected.measure)}
              onClick={() => onClearBar(selected.measure)}
            >
              <Eraser aria-hidden="true" />
              <span>{t('清空本小节')}</span>
            </Button>
          )}
          {hasAny && !confirmClearAll && (
            <Button
              variant="ghost"
              size="sm"
              title={t('清空全谱标注')}
              onClick={() => setConfirmClearAll(true)}
            >
              <Trash2 aria-hidden="true" />
              <span>{t('清空全谱')}</span>
            </Button>
          )}
          {hasAny && confirmClearAll && (
            <div className="stand-ann-confirm">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  setConfirmClearAll(false);
                  onClearAll();
                }}
              >
                {t('确认清空')}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmClearAll(false)}>
                {t('取消')}
              </Button>
            </div>
          )}
        </div>

        {publishableKey && navigator.onLine && scoreKey && (
          <Suspense fallback={null}>
            <StandAnnotationSync
              publishableKey={publishableKey}
              scoreKey={scoreKey}
              document={document}
              onMerged={onMergedCloud}
            />
          </Suspense>
        )}

        <Button
          variant="default"
          size="sm"
          className="stand-ann-done rounded-full"
          onClick={onDone}
        >
          <Check aria-hidden="true" />
          <span>{t('完成标注')}</span>
        </Button>
      </div>

      {selected && (
        <div className="stand-ann-inspector">
          <span className="stand-ann-bar-tag">{t('第 {0} 小节', selected.measure)}</span>
          {selected.kind === 'note' && (
            <div className="stand-ann-note-editor">
              <Input
                value={noteDraft}
                maxLength={MAX_NOTE_LENGTH}
                placeholder={t('输入简短注释…')}
                aria-label={t('注释内容')}
                onChange={(e) => setNoteDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitNote();
                  }
                }}
              />
              <Button variant="outline" size="sm" onClick={commitNote}>
                {t('保存')}
              </Button>
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="stand-ann-delete"
            aria-label={t('删除所选标注')}
            title={t('删除所选标注')}
            onClick={onDeleteSelected}
          >
            <Trash2 aria-hidden="true" />
            <span>{t('删除')}</span>
          </Button>
        </div>
      )}
    </div>
  );
}
