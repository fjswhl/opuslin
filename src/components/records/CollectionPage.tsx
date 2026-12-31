import { useState, type ReactNode } from 'react';
import { t } from '../../i18n';
import { Button } from '../ui/button';

export default function Collection({ children, cloud }: { children: ReactNode; cloud?: ReactNode }) {
  const [online, setOnline] = useState(false);
  return (
    <section className="collection">
      <div className="page-title">
        <div>
          <div className="eyebrow">{online && cloud ? t('云端曲库') : t('本机收藏')}</div>
          <h1>{t('我的音乐')}</h1>
        </div>
        {cloud && (
          <div className="music-tabs" role="group" aria-label={t('我的音乐')}>
            <Button variant="ghost" aria-pressed={!online} onClick={() => setOnline(false)}>
              {t('本机保存')}
            </Button>
            <Button variant="ghost" aria-pressed={online} onClick={() => setOnline(true)}>
              {t('云端曲库')}
            </Button>
          </div>
        )}
      </div>
      {online && cloud ? cloud : children}
    </section>
  );
}
