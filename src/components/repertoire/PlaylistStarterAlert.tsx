import { AlertCircle } from 'lucide-react';
import { t } from '../../i18n';
import { cn } from '../../lib/utils';
import { Alert, AlertActions, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import type { CuratedPlaylistError } from './usePlaylistDiscovery';

interface PlaylistStarterAlertProps {
  error: CuratedPlaylistError | null;
  busy?: boolean;
  onRetry: () => void;
  onDismiss: () => void;
  className?: string;
}

export function PlaylistStarterAlert({
  error,
  busy = false,
  onRetry,
  onDismiss,
  className,
}: PlaylistStarterAlertProps) {
  if (!error) return null;

  const message =
    error.kind === 'not_found'
      ? t('该播放列表已不可用。')
      : t('播放列表加载失败。');

  return (
    <Alert
      variant="destructive"
      className={cn(
        'flex flex-col gap-3 rounded-2xl sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <AlertCircle className="size-4 shrink-0" aria-hidden />
        <AlertDescription className="text-sm font-medium">{message}</AlertDescription>
      </div>
      <AlertActions className="shrink-0 self-end pt-0 sm:self-auto">
        {error.kind === 'network' && (
          <Button
            variant="outline"
            size="sm"
            className="rounded-full bg-background"
            disabled={busy}
            onClick={onRetry}
          >
            {t('重试')}
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full"
          onClick={onDismiss}
        >
          {t('忽略')}
        </Button>
      </AlertActions>
    </Alert>
  );
}
