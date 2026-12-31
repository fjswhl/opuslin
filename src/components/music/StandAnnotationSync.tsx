import { useAuth } from '@clerk/react';
import { useState } from 'react';
import { Check, Cloud, CloudOff, Loader2 } from 'lucide-react';
import { AccountProvider, api } from '../AccountLibrary';
import { Button } from '../ui/button';
import { display, errorText, t } from '../../i18n';
import {
  isValidScoreKey,
  mergeAnnotationDocuments,
  sanitizeAnnotationDocument,
  type ScoreAnnotationDocument,
} from '../../store/scoreAnnotations';

export interface StandAnnotationSyncProps {
  publishableKey: string;
  scoreKey: string;
  document: ScoreAnnotationDocument;
  onMerged: (merged: ScoreAnnotationDocument) => void;
}

export default function StandAnnotationSync({
  publishableKey,
  scoreKey,
  document,
  onMerged,
}: StandAnnotationSyncProps) {
  if (!publishableKey || !isValidScoreKey(scoreKey)) return null;
  return (
    <AccountProvider publishableKey={publishableKey}>
      <SyncControl scoreKey={scoreKey} document={document} onMerged={onMerged} />
    </AccountProvider>
  );
}

function SyncControl({
  scoreKey,
  document,
  onMerged,
}: Omit<StandAnnotationSyncProps, 'publishableKey'>) {
  const { isLoaded, userId, getToken } = useAuth();
  const [status, setStatus] = useState<'idle' | 'syncing' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  if (!isLoaded) return null;
  if (!userId) {
    return (
      <span className="stand-ann-sync-hint" title={t('登录后可同步标注到云端曲库')}>
        <CloudOff aria-hidden="true" />
        <span>{t('仅本机保存')}</span>
      </span>
    );
  }

  async function syncNow() {
    if (status === 'syncing') return;
    setStatus('syncing');
    setMessage('');
    try {
      const path = 'library/annotations?score=' + encodeURIComponent(scoreKey);
      const getResp = await api(getToken, path, undefined, 'GET');
      const remoteRaw = await getResp.json().catch(() => null);
      const remoteDoc = sanitizeAnnotationDocument(remoteRaw, scoreKey);
      const merged = mergeAnnotationDocuments(document, remoteDoc);
      const payload = new Blob([JSON.stringify(merged)], { type: 'application/json' });
      await api(getToken, path, payload, 'PUT');
      onMerged(merged);
      setStatus('done');
      setMessage(t('已同步至云端'));
    } catch (err) {
      setStatus('error');
      setMessage(display(errorText(err)) || t('云端同步失败'));
    }
  }

  return (
    <div className="stand-ann-sync">
      <Button
        variant="ghost"
        size="sm"
        className="stand-ann-sync-btn"
        disabled={status === 'syncing'}
        title={message || t('同步标注到云端')}
        onClick={() => void syncNow()}
      >
        {status === 'syncing' ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : status === 'done' ? (
          <Check aria-hidden="true" />
        ) : (
          <Cloud aria-hidden="true" />
        )}
        <span>
          {status === 'syncing'
            ? t('同步中…')
            : status === 'done'
              ? t('已同步')
              : t('云端同步')}
        </span>
      </Button>
      {status === 'error' && message && (
        <span className="stand-ann-sync-error" role="status">
          {message}
        </span>
      )}
    </div>
  );
}
