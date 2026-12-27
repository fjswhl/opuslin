import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronRight,
  Copy,
  Download,
  FileMusic,
  FileText,
  Link2,
  LoaderCircle,
  LockKeyhole,
  Piano,
  Printer,
} from 'lucide-react';
import { Midi } from '@tonejs/midi';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { LoadingStatus } from '../ui/loading-status';
import { Select, SelectOption } from '../ui/select';
import { t } from '../../i18n';
import { targetInterval, changedKey } from '../../engine/modes';
import { shareKey } from '../../store/scoreKeys';
import { useStudioStore } from '../../store/useStudioStore';
import { interval, type Transposition } from '../../engine/transpose';
import type { ScorePreset } from '../../engine/presets';
import { scoreMidiBytes } from '../../engine/takeMidi';
import { scoreToPerformanceTime } from '../../engine/performanceClock';
import { convertMidiToMusicXml } from '../../engine/midiToMusicXml';
import { printScore, renderPaper, scorePdf, type Paper } from '../../engine/scorePrint';
import { formatTakeModelLabel } from '../../engine/performance/rubatoStyles';
import { keyLabel, methodName, offset } from './keyLabels';
import { KeyName, Signature } from './KeySignature';
import { trackScoreExported, trackShareCreated } from '../../lib/analytics';
import type { Panel } from './TransposeTools';

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.replace(/[\\/:*?"<>|]/g, '_');
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function exportMidi(state: Transposition) {
  const studio = useStudioStore.getState();
  const bytes = studio.activeMidi();
  const score = state.current.piece.scoreMidi;
  if (
    !changedKey(state) ||
    studio.activeTrack === 'score' ||
    !studio.takes[0]?.scoreBytes ||
    !score.header.keySignatures.length
  )
    return bytes;
  // Model takes use the performed clock. Keep their note and control timings,
  // mapping the written key changes onto that clock for MIDI readers.
  const performance = new Midi(bytes);
  const at = scoreToPerformanceTime(studio.getActiveTrackData().notes);
  performance.header.keySignatures = score.header.keySignatures.map((event) => ({
    ...event,
    ticks: performance.header.secondsToTicks(at(score.header.ticksToSeconds(event.ticks))),
  }));
  return scoreMidiBytes(performance);
}

type Props = {
  title: string;
  state: Transposition;
  score: ScorePreset | null;
  panel: Panel;
  show: (v: Panel) => void;
};
export default function ScoreExport({ title, state, score, panel, show }: Props) {
  const { current, original, semitones } = state;
  const link = score ? shareKey(score.id, state) : '';
  const description = keyLabel(state) + (semitones ? ' (' + offset(semitones) + ')' : '');
  const filename = title + ' - ' + description;
  const [paper, setPaper] = useState<Paper>('A4');
  const [copyState, copied] = useState<'yes' | 'manual'>();
  const [error, failed] = useState(false);
  const [preview, setPreview] = useState('');
  const [busy, progress] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const job = useRef<AbortController | null>(null);
  const track = useStudioStore((s) => s.activeTrack);
  const activeTake = useStudioStore((s) => s.takes[0]);
  const model = activeTake?.scoreBytes;
  const creator =
    score?.composer ||
    current.importedScore?.composer ||
    current.lyCode.match(/composer\s*=\s*"([^"]+)"/)?.[1] ||
    '';
  const credit = [creator, score?.sourceName, score?.transcriber, score?.license, score?.sourceUrl]
    .filter(Boolean)
    .join(' · ');
  const info = { title, key: description, credit };
  const summary = (
    <div className="key-summary">
      <div>
        <b>
          <KeyName text={keyLabel(state)} />
        </b>
        <small>
          {state.arrangement
            ? methodName(state.arrangement)
            : semitones
              ? t('相对原调 {0} 个半音', offset(semitones))
              : t('原调')}
        </small>
      </div>
      <Signature
        by={targetInterval(interval(original.piece.scoreMidi, semitones)!, state.arrangement)}
        highlight={changedKey(state)}
      />
    </div>
  );
  useEffect(() => {
    const controller = new AbortController();
    job.current = controller;
    let url = '';
    failed(false);
    progress('');
    setPreview('');
    if (panel === 'print') {
      void current.piece
        .loadPages(false)
        .then((pages) =>
          renderPaper(
            pages,
            paper,
            { title, key: description, credit },
            controller.signal,
            () => {},
            true,
          ),
        )
        .then(({ images }) => {
          if (!controller.signal.aborted) {
            url = URL.createObjectURL(images[0]);
            setPreview(url);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) failed(true);
        });
    }
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [panel, paper, current, title, description, credit]);

  async function output(format: 'pdf' | 'print' | 'midi' | 'xml') {
    const signal = job.current?.signal;
    if (busy || !signal || signal.aborted) return;
    failed(false);
    try {
      if (format === 'midi') {
        download(
          new Blob([new Uint8Array(exportMidi(state))], { type: 'audio/midi' }),
          filename + '.mid',
        );
        trackScoreExported('midi');
        show(null);
      } else if (format === 'xml') {
        const music =
          current.importedScore?.musicXmlText ??
          convertMidiToMusicXml(scoreMidiBytes(current.piece.scoreMidi), {
            title: filename,
            creator: credit,
          });
        download(
          new Blob([music], { type: 'application/vnd.recordare.musicxml+xml' }),
          filename + '.musicxml',
        );
        trackScoreExported('musicxml');
      } else {
        progress(t('正在排版…'));
        const pages = await current.piece.loadPages(false);
        const rendered = await renderPaper(pages, paper, info, signal, (i) =>
          progress(i + ' / ' + pages.length),
        );
        signal.throwIfAborted();
        if (format === 'print') await printScore(rendered, signal);
        else download(scorePdf(rendered), filename + '.pdf');
        trackScoreExported('pdf');
      }
    } catch {
      if (!signal.aborted) failed(true);
    } finally {
      if (!signal.aborted) progress('');
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      copied('yes');
      trackShareCreated('public_key');
    } catch {
      input.current?.select();
      copied('manual');
    }
  }
  return (
    <>
      {panel === 'print' ? (
        <>
          <div className="key-print">
            {preview ? (
              <img
                src={preview}
                width={paper === 'A4' ? 595 : 612}
                height={paper === 'A4' ? 842 : 792}
                decoding="async"
                alt={t('首页预览')}
              />
            ) : (
              !error && <LoaderCircle className="spin" />
            )}
            <div>
              <strong>{title}</strong>
              <div className="key-caption">{creator}</div>
              <p>{description}</p>
            </div>
          </div>
          <hr />
          <div className="key-between">
            {t('纸张大小')}
            <Select
              wrapperClassName="key-paper"
              aria-label={t('纸张大小')}
              value={paper}
              disabled={!!busy}
              onValueChange={(v) => setPaper(v as Paper)}
            >
              <SelectOption value="A4">A4</SelectOption>
              <SelectOption value="Letter">Letter</SelectOption>
            </Select>
          </div>
          <p className="key-note">{t('保留作品名称、当前调性和乐谱署名。')}</p>
          <div className="key-actions">
            <Button variant="outline" disabled={!!busy} onClick={() => output('print')}>
              <Printer />
              {t('打印')}
            </Button>
            <Button disabled={!!busy} onClick={() => output('pdf')}>
              <Download />
              {t('下载 PDF')}
            </Button>
          </div>
        </>
      ) : panel === 'share' && link ? (
        <>
          <b>{title}</b>
          {summary}
          <p className="key-note">
            <Link2 />
            {t('链接只包含公开作品和调性，不会改变对方的默认调性。')}
          </p>
          <Input
            aria-label={t('调性链接')}
            ref={input}
            readOnly
            value={link}
            onFocus={(e) => e.target.select()}
          />
          {copyState === 'manual' && (
            <Alert variant="info" role="status">
              <AlertDescription>{t('请手动复制已选中的链接。')}</AlertDescription>
            </Alert>
          )}
          <Button className="key-wide" onClick={copy}>
            {copyState === 'yes' ? (
              <>
                <Check />
                {t('已复制')}
              </>
            ) : (
              <>
                <Copy />
                {t('复制链接')}
              </>
            )}
          </Button>
        </>
      ) : (
        <>
          {summary}
          <Button variant="ghost" className="key-row" onClick={() => show('print')}>
            <FileText />
            <span>
              <b>{t('PDF 乐谱')}</b>
              <small>{t('查看版式、打印或下载')}</small>
            </span>
            <ChevronRight />
          </Button>
          <Button
            variant="ghost"
            className="key-row"
            aria-label={t('下载 MusicXML')}
            onClick={() => output('xml')}
          >
            <FileMusic />
            <span>
              <b>MusicXML</b>
              <small>
                {original.importedScore?.musicXmlText
                  ? t('在制谱软件中继续编辑')
                  : t('由音符重建，部分演奏标记会简化')}
              </small>
            </span>
            <Download />
          </Button>
          <Button
            variant="ghost"
            className="key-row"
            aria-label={t('下载 MIDI')}
            onClick={() => output('midi')}
          >
            <Piano />
            <span>
              <b>MIDI</b>
              <small>
                {t('当前演奏')} ·{' '}
                {model && activeTake && track !== 'score'
                  ? formatTakeModelLabel(activeTake.model, activeTake.rubatoStyleId, t)
                  : t('原谱演奏')}
              </small>
            </span>
            <Download />
          </Button>
          <hr />
          {link ? (
            <Button variant="ghost" className="key-row" onClick={() => show('share')}>
              <Link2 />
              <span>
                <b>{t('分享调性链接')}</b>
                <small>{t('打开时使用 {0}', keyLabel(state))}</small>
              </span>
              <ChevronRight />
            </Button>
          ) : (
            <p className="key-note">
              <LockKeyhole />
              {t('私人导入的乐谱只能在本机导出。')}
            </p>
          )}
        </>
      )}
      {busy && <LoadingStatus>{busy}</LoadingStatus>}
      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>{t('导出失败，请重试。')}</AlertDescription>
        </Alert>
      )}
    </>
  );
}
