import { ScoreNoteTargets, useScoreTimeline } from './ScoreNoteSeek';
import { HarmonyLabels, useHarmonyLayout, type Harmony } from './HarmonyAnalysis';
import { readFollowScore } from '../engine/followScore';
import { t, errorText, display, type DisplayText } from '../i18n';
import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AlertCircle, FileMusic, Table2, ZoomIn, ZoomOut } from 'lucide-react';
import { useStudioStore, fmtTime } from '../store/useStudioStore';
import { Alert, AlertActions, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { LoadingStatus } from './ui/loading-status';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';

const PRINT_INK_STYLE =
  '<style>' +
  'svg{color:#251e18;fill:#251e18}' +
  '[fill="#000000"],[fill="#000"],[fill="black"],[fill="rgb(0,0,0)"]{fill:#251e18}' +
  '[stroke="#000000"],[stroke="#000"],[stroke="black"],[stroke="rgb(0,0,0)"]{stroke:#251e18}' +
  '[data-system] line,.vf-stave path{opacity:.82}' +
  '</style>';

// Treat shared pages as images, including when the full score is open.
const Engraving = memo(function Engraving({
  svg,
  box,
  label,
}: {
  svg: string;
  box: number[];
  label: string;
}) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const end = svg.lastIndexOf('</svg>');
    const parts = end >= 0 ? [svg.slice(0, end), PRINT_INK_STYLE, svg.slice(end)] : [svg];
    const object = URL.createObjectURL(new Blob(parts, { type: 'image/svg+xml' }));
    setUrl(object);
    return () => URL.revokeObjectURL(object);
  }, [svg]);
  return (
    <svg viewBox={box.join(' ')} role="img" aria-label={label}>
      {url && <image href={url} x={box[0]} y={box[1]} width={box[2]} height={box[3]} />}
    </svg>
  );
});

export function SheetMusicPanel({
  harmony,
  degrees,
  tools,
}: {
  harmony?: Harmony;
  degrees: boolean;
  tools?: ReactNode;
}) {
  const [tab, setTab] = useState<'sheet' | 'ann'>('sheet');
  const [zoom, setZoom] = useState(100);

  const load = useStudioStore((s) => s.loadSheetPages);
  const [svgPages, setPages] = useState<string[]>([]);
  const score = useMemo(
    () => (svgPages.length ? readFollowScore(svgPages) : undefined),
    [svgPages],
  );
  const labels = useHarmonyLayout(score, harmony);
  const playback = useScoreTimeline(score);
  const [loading, setLoading] = useState(true);
  const [sheetError, setSheetError] = useState<DisplayText>('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    void attempt;
    if (!load) {
      setPages([]);
      setLoading(false);
      setSheetError('');
      return;
    }
    if (tab !== 'sheet') return;
    let active = true;
    setLoading(true);
    setSheetError('');
    load()
      .then((pages) => {
        if (active) setPages(pages);
      })
      .catch((error) => {
        if (active) setSheetError(() => errorText(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, load, attempt]);
  const takes = useStudioStore((s) => s.takes);
  const activeTakeId = useStudioStore((s) => s.activeTakeId);
  const activeTake = takes.find((t) => t.id === activeTakeId) ?? takes[0] ?? null;
  const arpeggios = activeTake?.arpeggios ?? [];

  const zoomButton = (label: string, delta: number, Icon: typeof ZoomIn) => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="surface"
          size="icon-sm"
          aria-label={label}
          onClick={() => setZoom((z) => Math.min(145, Math.max(60, z + delta)))}
        >
          <Icon />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );

  return (
    <Card asChild className="sheet-panel">
      <section>
        <div className="sheet-toolbar">
          <fieldset className="seg seg-sm">
            <button type="button" aria-pressed={tab === 'sheet'} onClick={() => setTab('sheet')}>
              <FileMusic />
              {t('五线谱')}
            </button>
            <button type="button" aria-pressed={tab === 'ann'} onClick={() => setTab('ann')}>
              <Table2 />
              {t('琶音明细')}
            </button>
          </fieldset>
          {tab === 'sheet' && svgPages.length > 0 && (
            <div className="zoom">
              {zoomButton(t('缩小'), -15, ZoomOut)}
              <span className="w-10 text-center tn">{zoom}%</span>
              {zoomButton(t('放大'), 15, ZoomIn)}
            </div>
          )}
          {tools}
        </div>

        {tab === 'sheet' ? (
          <div id="svgGallery">
            {loading ? (
              <LoadingStatus className="muted">{t('正在准备五线谱…')}</LoadingStatus>
            ) : sheetError ? (
              <Alert variant="destructive">
                <AlertCircle aria-hidden />
                <AlertDescription>{display(sheetError)}</AlertDescription>
                <AlertActions>
                  <Button variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)}>
                    {t('重试排版')}
                  </Button>
                </AlertActions>
              </Alert>
            ) : svgPages.length === 0 ? (
              <p className="empty-row">{t('当前演奏暂无可显示的谱面。')}</p>
            ) : (
              svgPages
                .map((svgHtml, idx) => ({ id: `page-${idx + 1}`, svgHtml, idx }))
                .map(({ id, svgHtml, idx: i }) => (
                  <div key={id} className="svg-sheet-page" style={{ width: `${zoom}%` }}>
                    <div className="harmony-page">
                      {score && (
                        <Engraving
                          svg={svgHtml}
                          box={score.pages[i].box}
                          label={t('第 {0} 页钢琴谱，共 {1} 页', i + 1, svgPages.length)}
                        />
                      )}
                      {score && playback.rows.size > 0 && (
                        <svg className="sheet-note-targets" viewBox={score.pages[i].box.join(' ')}>
                          <title>{t('第 {0} 页钢琴谱，共 {1} 页', i + 1, svgPages.length)}</title>
                          {score.rows.map(
                            (row, j) =>
                              row.page === i && (
                                <ScoreNoteTargets
                                  key={`row-${row.page}-${row.top}`}
                                  score={score}
                                  rowIndex={j}
                                  playback={playback}
                                />
                              ),
                          )}
                        </svg>
                      )}
                      {labels.length > 0 && score && (
                        <svg
                          className="harmony-overlay"
                          aria-hidden="true"
                          viewBox={score.pages[i].box.join(' ')}
                        >
                          {score.rows.map(
                            (row, j) =>
                              row.page === i && (
                                <HarmonyLabels
                                  key={`harmony-${row.page}-${row.top}`}
                                  labels={labels[j]}
                                  y={Math.max(2, (row.pageLabelTop ?? row.top) - 0.4)}
                                  harmony={harmony}
                                  degrees={degrees}
                                />
                              ),
                          )}
                        </svg>
                      )}
                    </div>
                  </div>
                ))
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{t('小节')}</th>
                  <th scope="col">{t('时刻')}</th>
                  <th scope="col">{t('和弦音数')}</th>
                  <th scope="col">{t('AI 原版跨度')}</th>
                  <th scope="col">{t('还原后滚奏')}</th>
                  <th scope="col">{t('动作')}</th>
                </tr>
              </thead>
              <tbody>
                {arpeggios.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="empty-row">
                      {activeTake ? t('该乐谱未包含 \\arpeggio 记号') : t('尚未运行')}
                    </td>
                  </tr>
                ) : (
                  arpeggios.map((a) => (
                    <tr key={`${a.bar}-${a.time_sec}`}>
                      <td className="font-semibold">{t('第 {0} 小节', a.bar)}</td>
                      <td className="tn">
                        {fmtTime(a.time_sec)} ({a.time_sec}s)
                      </td>
                      <td>
                        {a.note_count} {t('音')}
                      </td>
                      <td className="tn">{a.before_ms} ms</td>
                      <td className="em tn">{a.after_ms} ms</td>
                      <td className="muted">
                        {a.action === 'preserved (AI already rolled upward)'
                          ? t('保留 AI 的上行琶音')
                          : t('还原由低至高的琶音')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </Card>
  );
}
