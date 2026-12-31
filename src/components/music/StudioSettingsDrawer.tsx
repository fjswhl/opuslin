import { useEffect } from 'react';
import { ArrowUpRight, Download, X } from 'lucide-react';
import { display, t } from '../../i18n';
import { useStudioStore } from '../../store/useStudioStore';
import type { PerformanceSourceMode } from '../../store/unifiedPlayback';
import { SoundFields } from '../TransportBar';
import { Button } from '../ui/button';
import { Select, SelectOption } from '../ui/select';

export interface StudioSettingsDrawerProps {
  onClose: () => void;
  sourceMode: PerformanceSourceMode;
  onSelectModel: (mode: 'rubato' | 'original') => void;
  canExport?: boolean;
}

export default function StudioSettingsDrawer({
  onClose,
  sourceMode,
  onSelectModel,
  canExport = true,
}: StudioSettingsDrawerProps) {
  const pianoStatus = useStudioStore((s) => s.pianoStatus);
  const pianoReady = useStudioStore((s) => s.pianoReady);
  const pianoLoading = useStudioStore((s) => s.pianoLoading);
  const activeTimbreId = useStudioStore((s) => s.activeTimbreId);
  const hasScore = useStudioStore((s) => Boolean(s.scoreMidi));
  const exportingWav = useStudioStore((s) => s.exportingWav);
  const busy = useStudioStore((s) => s.busy);
  const downloadMidi = useStudioStore((s) => s.downloadMidi);
  const exportWav = useStudioStore((s) => s.exportWav);

  useEffect(() => {
    if (!pianoReady && !pianoLoading) {
      void useStudioStore.getState().switchTimbre(activeTimbreId, false);
    }
  }, [pianoReady, pianoLoading, activeTimbreId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const modelValue = sourceMode === 'original' ? 'original' : 'rubato';
  const exportDisabled = !canExport || !hasScore || busy;

  return (
    <aside
      aria-label={t('演奏室设置')}
      className="studio-settings-drawer"
      data-testid="studio-settings-drawer"
    >
      <div className="studio-drawer-head">
        <h3>{t('演奏室设置')}</h3>
        <Button
          size="icon"
          variant="ghost"
          aria-label={t('关闭演奏室设置')}
          onClick={onClose}
        >
          <X aria-hidden />
        </Button>
      </div>
      <div className="studio-drawer-body">
        <SoundFields pianoStatus={display(pianoStatus)} compact idPrefix="drawer-" />
        <div className="mixer-field studio-drawer-model">
          <label htmlFor="drawer-performance-model">{t('演奏模型')}</label>
          <Select
            id="drawer-performance-model"
            size="sm"
            wrapperClassName="w-full"
            disabled={busy}
            value={modelValue}
            onValueChange={(value) => onSelectModel(value === 'original' ? 'original' : 'rubato')}
          >
            <SelectOption value="rubato">OpuslinRubato</SelectOption>
            <SelectOption value="original">{t('原谱演奏')}</SelectOption>
          </Select>
        </div>
      </div>
      <div className="studio-drawer-footer">
        <button
          type="button"
          className="studio-drawer-export-row"
          disabled={exportDisabled || exportingWav}
          onClick={() => void exportWav()}
        >
          <span>{exportingWav ? t('渲染中…') : t('导出 WAV')}</span>
          <Download size={14} aria-hidden />
        </button>
        <button
          type="button"
          className="studio-drawer-export-row"
          disabled={exportDisabled}
          onClick={downloadMidi}
        >
          <span>{t('下载 MIDI')}</span>
          <Download size={14} aria-hidden />
        </button>
        <a className="studio-drawer-link" href="/studio">
          <span>{t('打开完整演奏室')}</span>
          <ArrowUpRight size={14} aria-hidden />
        </a>
      </div>
    </aside>
  );
}
