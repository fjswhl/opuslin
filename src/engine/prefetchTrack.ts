import { compactScore } from './sheetLayout';
import { preparePiece } from './piece';
import { getPreset } from './presets';
import { isCacheEligible } from './audioCache';
import { loadCachedSyncData } from './audioCacheSync';
import { changedKey } from './modes';
import { rememberedShift } from '../store/scoreKeys';
import { loadPresetSource } from '../store/useScoreStore';
import { useStudioStore } from '../store/useStudioStore';

export async function prefetchNextTrack(nextTrackId: string, signal: AbortSignal): Promise<void> {
  try {
    if (signal.aborted || useStudioStore.getState().busy) return;
    const st = useStudioStore.getState();
    const shift = rememberedShift('catalog:' + nextTrackId);
    const cacheEligible =
      !changedKey(shift) &&
      isCacheEligible({
        scoreId: nextTrackId,
        isCustomOrImported: false,
        isMultiInstrument: false,
        isStudioCustomTake: false,
        activeTrack: 'final_restored',
        semitones: shift.semitones,
        hasArrangement: Boolean(shift.arrangement),
        rubatoStyleId: st.rubatoStyleId,
        rubatoCfgScale: st.rubatoCfgScale,
        activeTimbreId: st.activeTimbreId,
        activeHallId: st.activeHallId,
        reverbWet: st.reverbWet,
        resonanceAmount: st.resonanceAmount,
      });
    if (cacheEligible) {
      const syncData = await loadCachedSyncData(nextTrackId, signal);
      if (signal.aborted) return;
      void syncData.loadPages(compactScore()).catch(() => {});
      return;
    }
    const preset = await getPreset(nextTrackId);
    if (signal.aborted) return;
    const input = await loadPresetSource(preset, signal);
    if (signal.aborted) return;
    const piece = await preparePiece(nextTrackId, input.lyCode.trim(), input.importedScore, preset.url);
    if (signal.aborted) return;
    const compact = compactScore();
    const isCachedXml = input.importedScore ? Boolean(await piece.hasCachedPages?.(compact)) : false;
    if (signal.aborted) return;
    if (!input.importedScore || isCachedXml || !useStudioStore.getState().isPlaying) {
      void piece.loadPages(compact).catch(() => {});
    }
  } catch {
    // Background prefetch is strictly best-effort and must never surface errors.
  }
}
