import { AudioLines, LibraryBig, Music2 } from 'lucide-react';
import { DEFAULT_TIMBRE_ID, PREVIEW_TIMBRE_ID } from '../engine/pianoAudio';
import { t, display, errorText, type DisplayText } from '../i18n';
import { currentPage, editorHref, editorPageId, isPublicScoreId, navigate, replaceUrl, standRoute } from '../navigation';
import { Suspense, useEffect, useState } from 'react';
import { Alert, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { followEditorLink, useScoreStore } from '../store/useScoreStore';
import { useStudioStore } from '../store/useStudioStore';
import { RecentGenerations } from './RecentGenerations';
import { ScoreSidebar } from './ScoreSidebar';
import { StudioPanel } from '../routes';
import { StudioBar } from './TransportBar';

export default function Workspace({
  page, shareId, publishableKey,
}: {
  page: 'editor' | 'studio';
  shareId: string | null;
  publishableKey: string | null;
}) {
  const [shared, setShared] = useState<{id: string; error?: DisplayText} | null>(null);
  useEffect(() => {
    if (page !== 'studio' || !shareId) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const [response, sheet] = await Promise.all(['performance','notation'].map(name =>
          fetch('/p/'+shareId+'/'+name, {signal:controller.signal})));
        if (!response.ok) throw new Error(t("这场演奏暂不可用。"));
        const bytes = new Uint8Array(await response.arrayBuffer());
        const notation = sheet.status === 404
          ? undefined
          : await import('../engine/savedNotation').then(({ unpackNotation }) => unpackNotation(sheet));
        if (controller.signal.aborted) return;
        useStudioStore.getState().openPerformanceMidi(bytes,
          decodeURIComponent(response.headers.get('X-Pianora-Title') ?? ''),
          decodeURIComponent(response.headers.get('X-Pianora-Take') ?? ''), notation);
        setShared({id:shareId});
      } catch (error) { if (!controller.signal.aborted) setShared({id:shareId, error:errorText(error)}); }
    })();
    return () => controller.abort();
  }, [page, shareId]);
  const takes = useStudioStore((s) => s.takes);
  const error = useStudioStore(s => s.errorMsg);
  const progress = useStudioStore(s => s.progressMsg);
  const busy = useStudioStore((s) => s.busy);
  useEffect(() => {
    const source = useScoreStore.getState();
    if (page === 'editor') {
      const urlId = editorPageId();
      if (urlId) {
        followEditorLink(urlId, location.search);
      } else if (
        !source.lyCode &&
        !source.importedScore &&
        !source.loading &&
        !source.selectedPreset
      ) {
        let id = 'short_etude';
        try {
          const recent = JSON.parse(localStorage.getItem('pianora.lastPiece') || 'null');
          if (isPublicScoreId(recent?.id)) id = recent.id;
        } catch { /* Storage can be disabled in private browsing. */ }
        void source.selectPreset(id);
      } else if (isPublicScoreId(source.selectedPresetId)) {
        replaceUrl(editorHref(source.selectedPresetId));
      }
    }
    const studio = useStudioStore.getState();
    // Cold catalogue listening uses the local sample bank. Do not override
    // an instrument the musician already loaded or a multichannel score.
    if (!studio.pianoLoading) {
      if (page === 'editor' && !studio.pianoReady)
        void studio.switchTimbre(source.playOnReady && studio.activeTimbreId === DEFAULT_TIMBRE_ID
          ? PREVIEW_TIMBRE_ID : studio.activeTimbreId, false);
      else if (!shareId && page === 'studio' && studio.activeTimbreId === PREVIEW_TIMBRE_ID)
        void studio.switchTimbre(DEFAULT_TIMBRE_ID, false);
    }
    const play = (e: KeyboardEvent) => {
      if (
        (page !== 'studio' && page !== 'editor') ||
        (page === 'editor' && !document.getElementById('playBtn')) ||
        e.defaultPrevented || standRoute() ||
        e.code !== 'Space' ||
        (e.target as HTMLElement).closest(
          'button,input,textarea,a,summary,[role=listbox],[role=option],[contenteditable]',
        )
      )
        return;
      const st = useStudioStore.getState();
      if (st.scoreMidi && (!st.busy || st.streamingReady)) {
        e.preventDefault();
        st.togglePlay();
      }
    };
    window.addEventListener('keydown', play);
    return () => window.removeEventListener('keydown', play);
  }, [page]);
  if (page === 'studio' && shareId) {
    if (shared?.id !== shareId) return <p role="progressbar" aria-busy="true">{t("正在打开演奏…")}</p>;
    if (shared.error) return <p role="alert">{display(shared.error)}</p>;
  }
  const content = (
    <Suspense fallback={<p role="progressbar" aria-busy="true">{t("正在打开演奏室…")}</p>}>
      {page === 'editor' && (
        <ScoreSidebar publishableKey={publishableKey}
          onGenerated={() => {
            if (currentPage() === 'editor') navigate('/studio');
          }}
        />
      )}
      {page === 'studio' && !takes.length && error && <Alert variant="destructive" className="mb-4"><AlertDescription>{display(error)}</AlertDescription></Alert>}
      {page === 'studio' && !takes.length && busy && <p role="status" className="muted mb-4">{display(progress)}</p>}
      {page === 'studio' && !takes.length && !busy && !error && (
        <Card className="studio-empty grid items-center text-center">
          <div className="tx-drop-icon" aria-hidden="true">
            <Music2 size={20} />
          </div>
          <h1>{t('演奏室准备就绪')}</h1>
          <p>{t('挑一首作品，边听边看谱。也可以把扒谱结果送到这里试听。')}</p>
          <div className="studio-empty-actions">
            <Button asChild>
              <a href="/browse">
                <LibraryBig size={15} />
                {t('浏览曲库')}
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href="/transcribe">
                <AudioLines size={15} />
                {t('打开听音扒谱')}
              </a>
            </Button>
          </div>
        </Card>
      )}
      {page === 'studio' && takes.length > 0 && <StudioPanel publishableKey={publishableKey} key={takes[0].id} />}
      {page === 'studio' && !shareId && <RecentGenerations hasSession={Boolean(takes.length)} />}
    </Suspense>
  );
  // The audio session can already be playing when the studio chunk is cold.
  // Keep the transport mounted even if Suspense needs to show its fallback.
  return <>
    {content}
    {page === 'studio' && takes.length > 0 && <StudioBar />}
  </>;
}
