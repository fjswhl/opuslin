import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { t } from '../../i18n';
import type { MessageKey } from '../../i18n/catalog';
import { Button } from '../ui/button';
import { BrowseBack } from './browseReturn';
import './catalogPageHeader.css';

export interface CatalogPageHeaderProps {
  back?: boolean | { fallback?: string; label?: MessageKey };
  kicker: string;
  title: string;
  count?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function CatalogImportButton({
  disabled,
  onClick,
}: {
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      variant="outline"
      className="rounded-full catalog-import-btn"
      disabled={disabled}
      onClick={onClick}
      aria-label={t('导入乐谱 (.ly / .mid / MusicXML)')}
    >
      <Plus aria-hidden="true" />
      <span className="import-long">{t('导入乐谱 (.ly / .mid / MusicXML)')}</span>
      <span className="import-short">{t('导入')}</span>
    </Button>
  );
}

export function CatalogPageHeader({
  back,
  kicker,
  title,
  count,
  actions,
  className,
}: CatalogPageHeaderProps) {
  const backProps = typeof back === 'object' ? back : undefined;

  return (
    <header className={className ? `catalog-page-header ${className}` : 'catalog-page-header'}>
      {back && (
        <div className="catalog-page-back">
          <BrowseBack {...backProps} />
        </div>
      )}
      <div className="catalog-page-row">
        <div className="catalog-page-copy">
          <div className="kicker">
            <i className="press-dot" aria-hidden="true" />
            {t('谱林')}
            <span aria-hidden="true" />
            {kicker}
          </div>
          <div className="catalog-page-heading">
            <h1 className="catalog-page-title">{title}</h1>
            {count != null && count !== '' && (
              <small className="catalog-page-count" aria-live="polite">
                {count}
              </small>
            )}
          </div>
        </div>
        {actions && <div className="catalog-page-actions">{actions}</div>}
      </div>
    </header>
  );
}
