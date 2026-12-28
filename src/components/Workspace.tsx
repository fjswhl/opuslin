import { AudioLines, LibraryBig, Music2 } from 'lucide-react';
import { t, display, useLocale } from '../i18n';
import { currentPage, editorHref, editorPageId, isPublicScoreId, navigate, replaceUrl, standRoute } from '../navigation';
import { lazy, Suspense, useEffect, useState } from 'react';
import { isCacheEligibleWithStoredPrefs } from '../engine/audioCache';
import { ensureLivePlaybackBridge } from '../engine/livePlaybackBridge';
import type { SavedNotation } from '../engine/savedNotation';
import {
  classifyError,
  classifyResponseFailure,
  DetailLoadError,
  type DetailErrorKind,
} from '../lib/routeError';
import { usePageSeo } from '../lib/seo';
import { RouteRecoveryCard } from './RouteRecoveryCard';
import { Alert, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { LoadingStatus } from './ui/loading-status';
import { usePlaybackStore } from '../store/playbackStore';
import { followEditorLink, useScoreStore } from '../store/useScoreStore';
import { useStudioStore } from '../store/useStudioStore';
import { ScoreSidebar } from './ScoreSidebar';
import { StudioPanel } from '../routes';

const RecentGenerations = lazy(() =>
  import('./RecentGenerations').then((m) => ({ default: m.RecentGenerations })),
);

export default function Workspace({
  page, shareId, publishableKey, listenScoreId, onStudioDisplayedScoreChange,
}: {
  page: 'editor' | 'studio';
  shareId: string | null;
  publishableKey: string | null;
  listenScoreId?: string;
  onStudioDisplayedScoreChange?: (scoreId: string | null) => void;
}) {
  useEffect(() => {
    ensureLivePlaybackBridge();
  }, []);
  const locale = useLocale();
  const [shared, setShared] = useState<{ id: string; errorKind?: DetailErrorKind } | null>(null);
  const [sharedAttempt, setSharedAttempt] = useState(0);
  const studioNotFound = page === 'studio' && Boolean(shareId) && shared?.id === shareId && shared.errorKind === 'not_found';
  usePageSeo(
    studioNotFound && shareId ? `/studio/${shareId}` : null,
    studioNotFound && shareId
      ? {
          title: `${t('这场演奏暂不可用。')} | Opuslin`,
          description: t('该分享演奏链接已失效或输入有误。'),
          canonicalPath: `/studio/${shareId}`,
          robots: 'noindex, follow',
          ldJson: null,
        }
      : null,
    `${shareId ?? ''}:${locale}:${String(studioNotFound)}`,
  );
  useEffect(() => {
    if (page !== 'studio' || !shareId) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const [response, sheet] = await Promise.all(['performance','notation'].map(name =>
          fetch('/p/'+shareId+'/'+name, {signal:controller.signal})));
        const perfFailure = classifyResponseFailure(response, 'binary');
        if (perfFailure) throw perfFailure;
        const bytes = new Uint8Array(await response.arrayBuffer());
        let notation: SavedNotation | undefined;
        if (sheet.status === 404 || sheet.status === 410) {
          notation = undefined;
        } else {
          const sheetFailure = classifyResponseFailure(sheet, 'binary');
          if (sheetFailure) throw sheetFailure;
          try {
            notation = await import('../engine/savedNotation').then(({ unpackNotation }) => unpackNotation(sheet));
          } catch (err) {
            if (err instanceof DetailLoadError) throw err;
            throw new DetailLoadError('invalid_payload', 'Invalid saved notation');
          }
        }
        if (controller.signal.aborted) return;
        const sharedTitle = decodeURIComponent(response.headers.get('X-Pianora-Title') ?? '');
        const sharedTakeLabel = decodeURIComponent(response.headers.get('X-Pianora-Take') ?? '');
        try {
          useStudioStore.getState().openPerformanceMidi(bytes, sharedTitle, sharedTakeLabel, notation);
        } catch (err) {
          if (err instanceof DetailLoadError) throw err;
          throw new DetailLoadError('invalid_payload', 'Invalid performance MIDI');
        }
        const dur = useStudioStore.getState().getActiveTrackData().duration;
        if (!standRoute() && currentPage() === 'studio') {
          usePlaybackStore.getState().syncActiveSession({
            piece: {
              scoreId: shareId,
              title: sharedTitle || t('演奏室'),
              artist: sharedTakeLabel || t('演奏室'),
              href: `/studio/${shareId}`,
              source: 'shared',
            },
            backend: 'live',
            duration: dur,
            queue: null,
            playing: false,
            waiting: false,
            activateMediaSession: false,
          });
        }
        setShared({id:shareId});
      } catch (error) {
        if (!controller.signal.aborted) setShared({ id: shareId, errorKind: classifyError(error) });
      }
    })();
    return () => controller.abort();
  }, [page, shareId, sharedAttempt]);
  const takes = useStudioStore((s) => s.takes);
  const studioPieceId = useStudioStore((s) => s.pieceId);
  const error = useStudioStore(s => s.errorMsg);
  const progress = useStudioStore(s => s.progressMsg);
  const busy = useStudioStore((s) => s.busy);
  const studioDisplayedScoreId =
    page === 'studio' && takes.length > 0 && (!shareId || (shared?.id === shareId && !shared.errorKind))
      ? (studioPieceId || shareId || 'studio')
      : null;
  useEffect(() => {
    onStudioDisplayedScoreChange?.(studioDisplayedScoreId);
    return () => onStudioDisplayedScoreChange?.(null);
  }, [onStudioDisplayedScoreChange, studioDisplayedScoreId]);
  useEffect(() => {
    const source = useScoreStore.getState();
    let targetId = source.selectedPresetId;
    if (page === 'editor') {
      const urlId = listenScoreId ?? editorPageId();
      if (listenScoreId) {
        targetId = listenScoreId;
        const same =
          source.selectedPresetId === listenScoreId &&
          (source.loading ||
            Boolean(source.lyCode) ||
            Boolean(source.importedScore) ||
            source.selectedPreset?.id === listenScoreId);
        if (!same) void source.selectPreset(listenScoreId, false);
      } else if (urlId) {
        targetId = urlId;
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
        targetId = id;
        void source.selectPreset(id);
      } else if (isPublicScoreId(source.selectedPresetId)) {
        replaceUrl(editorHref(source.selectedPresetId));
      }
    }
    const studio = useStudioStore.getState();
    const skipEagerTimbre = Boolean(
      page === 'editor' &&
      !source.originalFile &&
      !source.requestedShift &&
      !source.openTranspose &&
      isCacheEligibleWithStoredPrefs(targetId),
    );
    // Default to the selected piano timbre (Abbey Road Steinway D) on cold editor entry
    // for non-cached scores; skip eager SF3 download when pre-generated cache applies.
    if (!skipEagerTimbre && !studio.pianoLoading && page === 'editor' && !studio.pianoReady) {
      void studio.switchTimbre(studio.activeTimbreId, false);
    }
  }, [page, listenScoreId]);
  if (page === 'studio' && shareId) {
    if (shared?.id !== shareId) return <LoadingStatus>{t("正在打开演奏…")}</LoadingStatus>;
    if (shared.errorKind) {
      const description =
        shared.errorKind === 'not_found'
          ? t('该分享演奏链接已失效或输入有误。')
          : shared.errorKind === 'offline'
            ? t('当前处于离线状态，联网后可重新打开这场演奏。')
            : shared.errorKind === 'invalid_payload'
              ? t('这场演奏的数据格式无效，暂时无法打开。')
              : t('请检查网络连接后重试。');
      return (
        <RouteRecoveryCard
          kind={shared.errorKind}
          headingLevel={1}
          title={t('这场演奏暂不可用。')}
          description={description}
          onRetry={() => {
            setShared(null);
            setSharedAttempt((n) => n + 1);
          }}
          actions={[
            { label: t('浏览曲库'), href: '/browse' },
            { label: t('发现'), href: '/' },
          ]}
        />
      );
    }
  }
  const content = (
    <Suspense fallback={<LoadingStatus>{t("正在打开演奏室…")}</LoadingStatus>}>
      {page === 'editor' && (
        <ScoreSidebar publishableKey={publishableKey}
          onGenerated={() => {
            if (currentPage() === 'editor') navigate('/studio');
          }}
        />
      )}
      {page === 'studio' && !takes.length && error && <Alert variant="destructive" className="mb-4"><AlertDescription>{display(error)}</AlertDescription></Alert>}
      {page === 'studio' && !takes.length && busy && <LoadingStatus className="muted mb-4">{display(progress)}</LoadingStatus>}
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
  return content;
}
