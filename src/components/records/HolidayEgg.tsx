import { BookOpen, Play } from 'lucide-react';
import { t } from '../../i18n';
import type { AlbumPlayback } from '../../store/useScoreStore';
import { Button } from '../ui/button';
import { Jacket } from './Artwork';
import './holiday-egg.css';

interface Props {
  openScore: (id: string, play?: boolean, playback?: AlbumPlayback) => void;
}

export function isChristmasEggActive(
  now = new Date(),
  search = typeof window !== 'undefined' ? window.location.search : '',
) {
  try {
    const flag = new URLSearchParams(search).get('christmas');
    if (flag === '1' || flag === 'true') return true;
    if (flag === '0' || flag === 'false') return false;
  } catch {}
  return (
    now.getFullYear() === 2026 &&
    now.getMonth() === 11 &&
    now.getDate() >= 24 &&
    now.getDate() <= 26
  );
}

export default function HolidayEgg({ openScore }: Props) {
  return (
    <section className="holiday-egg" aria-label={t('圣诞彩蛋')}>
      <div className="holiday-egg-main">
        <Jacket scoreId="jingle_bells_romantic" priority />
        <div className="holiday-egg-body">
          <div className="holiday-egg-kicker">
            <i className="press-dot" aria-hidden="true" />
            <span>{t('圣诞彩蛋')}</span>
            <span className="holiday-egg-date">12.24 – 12.25</span>
            <span className="holiday-egg-sep" aria-hidden="true">
              ·
            </span>
            <span className="holiday-egg-dur">3:59</span>
          </div>
          <h2 className="holiday-egg-title">{t('铃儿响叮当 · D♭ 大调浪漫抒情版')}</h2>
          <p className="holiday-egg-meta">{t('Gemini Neon 改编 · OpuslinRubato 实演')}</p>
        </div>
      </div>
      <div className="holiday-egg-actions">
        <Button onClick={() => openScore('jingle_bells_romantic', true)}>
          <Play fill="currentColor" />
          {t('立即聆听')}
        </Button>
        <Button variant="outline" onClick={() => openScore('jingle_bells_romantic', false)}>
          <BookOpen />
          {t('查看曲谱')}
        </Button>
      </div>
    </section>
  );
}
