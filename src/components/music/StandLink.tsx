import { BookOpenText } from 'lucide-react';
import { t } from '../../i18n';
import { standHref, type StandMode } from '../../navigation';
import { Button } from '../ui/button';

export function StandLink({ id, mode = 'score', name }: {
  id?: string;
  mode?: StandMode;
  name?: string;
}) {
  const label = name ? t('在谱架打开《{0}》', name) : t('谱架');
  return (
    <Button asChild className="stand-link" variant="ghost" size={name ? 'icon' : 'sm'}>
      <a href={standHref(id ?? '', mode)} aria-label={label} title={label}>
        <BookOpenText aria-hidden />
        {!name && <span>{t('谱架')}</span>}
      </a>
    </Button>
  );
}
