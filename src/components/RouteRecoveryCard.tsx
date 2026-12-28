import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { isChineseLocale, t, useLocale } from '../i18n';
import type { DetailErrorKind } from '../lib/routeError';
import { Button } from './ui/button';
import { Card } from './ui/card';

export interface RecoveryAction {
  label: string;
  href?: string;
  onClick?: () => void;
  variant?: 'default' | 'outline';
}

export interface RouteRecoveryCardProps {
  kind: DetailErrorKind;
  title: string;
  description: string;
  headingLevel?: 1 | 2;
  headingId?: string;
  variant?: 'page' | 'stand';
  onRetry?: () => void;
  retryLabel?: string;
  actions: RecoveryAction[];
  showQuickLinks?: boolean;
  children?: ReactNode;
}

export function RouteRecoveryCard({
  kind,
  title,
  description,
  headingLevel = 1,
  headingId,
  variant = 'page',
  onRetry,
  retryLabel,
  actions,
  showQuickLinks = variant === 'page',
  children,
}: RouteRecoveryCardProps) {
  const locale = useLocale();
  const chinese = isChineseLocale(locale);
  const role = kind === 'not_found' ? 'status' : 'alert';
  const showRetry = Boolean(onRetry) && (kind === 'offline' || kind === 'network');
  const Heading = headingLevel === 2 ? 'h2' : 'h1';

  const actionNodes = (
    <>
      {showRetry && (
        <Button className="rounded-full" onClick={onRetry}>
          {retryLabel ?? t('重试')}
        </Button>
      )}
      {actions.map((action, index) => {
        const buttonVariant = action.variant ?? (showRetry || index > 0 ? 'outline' : 'default');
        return action.href ? (
          <Button key={action.label} asChild variant={buttonVariant} className="rounded-full">
            <a href={action.href}>{action.label}</a>
          </Button>
        ) : (
          <Button key={action.label} variant={buttonVariant} className="rounded-full" onClick={action.onClick}>
            {action.label}
          </Button>
        );
      })}
    </>
  );

  if (variant === 'stand') {
    return (
      <section className="stand-recovery-card" role={role} aria-labelledby={headingId}>
        <div className="stand-recovery-head">
          <div className="stand-recovery-badge" aria-hidden="true">
            <AlertCircle />
          </div>
          <Heading id={headingId}>{title}</Heading>
          <p>{description}</p>
        </div>
        {children}
        <div className="stand-recovery-actions">{actionNodes}</div>
      </section>
    );
  }

  return (
    <Card className="studio-empty grid items-center text-center" role={role} aria-labelledby={headingId}>
      <AlertCircle size={20} aria-hidden />
      <Heading id={headingId}>{title}</Heading>
      <p>{description}</p>
      {children}
      <div className="studio-empty-actions">{actionNodes}</div>
      {showQuickLinks && (
        <>
          <hr className="recovery-divider" />
          <div className="recovery-quick">
            <span>{t('或直接前往：')}</span>
            <nav aria-label={t('快速前往')} className="recovery-quick-links">
              <a href="/albums">{chinese ? t('作品集') : t('作品集与专辑')}</a>
              <a href="/composers">{chinese ? t('作曲家') : t('作曲家目录')}</a>
              <a href="/playlists">{t('播放列表')}</a>
            </nav>
          </div>
        </>
      )}
    </Card>
  );
}
