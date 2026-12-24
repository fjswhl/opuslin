import { BookOpenText } from 'lucide-react';
import { t } from '../../i18n';
import { standHref, type StandMode } from '../../navigation';
import { Button } from '../ui/button';

export function StandLink({ id, mode = 'score', name, showLabel = !name }: {
  id?: string;
  mode?: StandMode;
  name?: string;
  showLabel?: boolean;
}) {
  const label = name ? t('在谱架打开《{0}》', name) : t('谱架');
  return (
    <Button asChild className="stand-link" variant="ghost" size={showLabel ? 'sm' : 'icon'}>
      <a href={standHref(id ?? '', mode)} aria-label={showLabel ? undefined : label} title={label}>
        <BookOpenText aria-hidden />
        {showLabel && <span>{t('谱架')}</span>}
        {showLabel && name && <span className="sr-only"> {name}</span>}
      </a>
    </Button>
  );
}
