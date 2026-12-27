import { AlertCircle, AudioLines, LibraryBig, Music2 } from 'lucide-react';
import { t, display, errorText, type DisplayText } from '../i18n';
import {
  currentPage,
  editorHref,
  editorPageId,
  isPublicScoreId,
  navigate,
  replaceUrl,
  standRoute,
} from '../navigation';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Alert, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { LoadingStatus } from './ui/loading-status';
import { followEditorLink, useScoreStore } from '../store/useScoreStore';
import { useStudioStore } from '../store/useStudioStore';
import { ScoreSidebar } from './ScoreSidebar';
import { StudioPanel } from '../routes';
import { StudioBar } from './TransportBar';
import { useSpaceShortcut } from '../lib/spaceShortcut';

const RecentGenerations = lazy(() =>
  import('./RecentGenerations').then((m) => ({ default: m.RecentGenerations })),
);

export default function Workspace({
  page,
  shareId,
  publishableKey,
}: {
  page: 'editor' | 'studio';
  shareId: string | null;
  publishableKey: string | null;
}) {
  const [shared, setShared] = useState<{ id: string; error?: DisplayText } | null>(null);
  const [sharedAttempt, setSharedAttempt] = useState(0);
  useEffect(() => {
    void sharedAttempt;
    if (page !== 'studio' || !shareId) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const [response, sheet] = await Promise.all(
          ['performance', 'notation'].map((name) =>
            fetch('/p/' + shareId + '/' + name, { signal: controller.signal }),
          ),
        );
        if (!response.ok) throw new Error(t('这场演奏暂不可用。'));
        const bytes = new Uint8Array(await response.arrayBuffer());
        const notation =
          sheet.status === 404
            ? undefined
            : await import('../engine/savedNotation').then(({ unpackNotation }) =>
                unpackNotation(sheet),
              );
        if (controller.signal.aborted) return;
        useStudioStore
          .getState()
          .openPerformanceMidi(
            bytes,
            decodeURIComponent(response.headers.get('X-Pianora-Title') ?? ''),
            decodeURIComponent(response.headers.get('X-Pianora-Take') ?? ''),
            notation,
          );
        setShared({ id: shareId });
      } catch (error) {
        if (!controller.signal.aborted) setShared({ id: shareId, error: errorText(error) });
      }
    })();
    return () => controller.abort();
  }, [page, shareId, sharedAttempt]);
  const takes = useStudioStore((s) => s.takes);
  const error = useStudioStore((s) => s.errorMsg);
  const progress = useStudioStore((s) => s.progressMsg);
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
        } catch {
          /* Storage can be disabled in private browsing. */
        }
        void source.selectPreset(id);
      } else if (isPublicScoreId(source.selectedPresetId)) {
        replaceUrl(editorHref(source.selectedPresetId));
      }
    }
    const studio = useStudioStore.getState();
    // Default to the selected piano timbre (Abbey Road Steinway D) on cold editor entry.
    // Do not override an instrument the musician already loaded or a multichannel score.
    if (!studio.pianoLoading && page === 'editor' && !studio.pianoReady) {
      void studio.switchTimbre(studio.activeTimbreId, false);
    }
  }, [page]);
  useSpaceShortcut(() => useStudioStore.getState().togglePlay(), {
    enabled: () => {
      if ((page === 'editor' && !document.getElementById('playBtn')) || standRoute()) return false;
      const { scoreMidi, busy, streamingReady } = useStudioStore.getState();
      return Boolean(scoreMidi && (!busy || streamingReady));
    },
  });
  if (page === 'studio' && shareId) {
    if (shared?.id !== shareId) return <LoadingStatus>{t('正在打开演奏…')}</LoadingStatus>;
    if (shared.error) {
      return (
        <Card className="studio-empty grid items-center text-center" role="alert">
          <AlertCircle size={20} aria-hidden />
          <h1>{t('这场演奏暂不可用。')}</h1>
          <p>{display(shared.error)}</p>
          <div className="studio-empty-actions">
            <Button
              onClick={() => {
                setShared(null);
                setSharedAttempt((n) => n + 1);
              }}
            >
              {t('重试')}
            </Button>
            <Button asChild variant="outline">
              <a href="/browse">{t('浏览曲库')}</a>
            </Button>
            <Button asChild variant="outline">
              <a href="/">{t('发现')}</a>
            </Button>
          </div>
        </Card>
      );
    }
  }
  const content = (
    <Suspense fallback={<LoadingStatus>{t('正在打开演奏室…')}</LoadingStatus>}>
      {page === 'editor' && (
        <ScoreSidebar
          publishableKey={publishableKey}
          onGenerated={() => {
            if (currentPage() === 'editor') navigate('/studio');
          }}
        />
      )}
      {page === 'studio' && !takes.length && error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{display(error)}</AlertDescription>
        </Alert>
      )}
      {page === 'studio' && !takes.length && busy && (
        <LoadingStatus className="muted mb-4">{display(progress)}</LoadingStatus>
      )}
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
      {page === 'studio' && takes.length > 0 && (
        <StudioPanel publishableKey={publishableKey} key={takes[0].id} />
      )}
      {page === 'studio' && !shareId && <RecentGenerations hasSession={Boolean(takes.length)} />}
    </Suspense>
  );
  // The audio session can already be playing when the studio chunk is cold.
  // Keep the transport mounted even if Suspense needs to show its fallback.
  return (
    <>
      {content}
      {page === 'studio' && takes.length > 0 && <StudioBar />}
    </>
  );
}
