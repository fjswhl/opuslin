import { BookOpen, Play } from 'lucide-react';
import { t } from '../../i18n';
import type { AlbumPlayback } from '../../store/useScoreStore';
import { Button } from '../ui/button';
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
  return now.getFullYear() === 2026 && now.getMonth() === 11 && now.getDate() >= 24 && now.getDate() <= 26;
}

function ChristmasJacket() {
  return (
    <span className="jacket" data-sleeve="christmas-2026" data-scene="holiday" aria-hidden="true">
      <svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
        <rect width="300" height="300" fill="#153f35" />
        <g fill="#f6e7c3" fontFamily="Baskerville, Times New Roman, Songti SC, serif">
          <text x="16" y="50" fontSize="46" letterSpacing="-.04em">
            Noël
          </text>
          <text x="18" y="75" fontSize="14" fontStyle="italic">
            Jingle Bells · D♭
          </text>
          <text
            x="283"
            y="21"
            fontSize="8.5"
            textAnchor="end"
            fontFamily="ui-monospace, monospace"
            fontWeight="600"
            letterSpacing=".8"
          >
            OP · 1225
          </text>
        </g>
        <rect x="0" y="88" width="300" height="212" fill="#0d2923" />
        <circle cx="150" cy="212" r="76" fill="none" stroke="#2c6656" strokeWidth="1.4" />
        <circle cx="150" cy="212" r="54" fill="none" stroke="#c99c4e" strokeOpacity="0.45" strokeWidth="1.2" />
        <path d="M150 118 L188 184 L112 184 Z" fill="#1e594a" />
        <path d="M150 146 L202 224 L98 224 Z" fill="#2a725e" />
        <path d="M150 176 L216 262 L84 262 Z" fill="#194a3e" />
        <rect x="145" y="262" width="10" height="22" rx="1.5" fill="#c99c4e" />
        <path
          d="M150 100 L153.5 110.5 L164 114 L153.5 117.5 L150 128 L146.5 117.5 L136 114 L146.5 110.5 Z"
          fill="#f7cf79"
        />
        <circle cx="150" cy="206" r="10.5" fill="#e14821" />
        <circle cx="122" cy="236" r="4.5" fill="#f7cf79" />
        <circle cx="178" cy="236" r="4.5" fill="#f7cf79" />
        <circle cx="150" cy="172" r="3.5" fill="#f6e7c3" />
      </svg>
    </span>
  );
}

export default function HolidayEgg({ openScore }: Props) {
  return (
    <section className="holiday-egg" aria-label={t('圣诞彩蛋')}>
      <div className="holiday-egg-main">
        <ChristmasJacket />
        <div className="holiday-egg-body">
          <div className="holiday-egg-kicker">
            <i className="press-dot" aria-hidden="true" />
            <span>{t('圣诞彩蛋')}</span>
            <span className="holiday-egg-date">12.24 – 12.25</span>
            <span className="holiday-egg-sep" aria-hidden="true">·</span>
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
