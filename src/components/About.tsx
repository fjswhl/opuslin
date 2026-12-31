import { useEffect } from 'react';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { t, useLocale } from '../i18n';
import { helpPath } from '../navigation';
import { buildFeaturedPicksQueue, usePlaybackStore } from '../store/playbackStore';
import { albums, clock, seconds } from '../store/recordPlayer';
import { Button } from './ui/button';
import './about.css';

const prelude = albums.findIndex((album) => album.score === 'bach_wtc1_prelude1');

function Prelude() {
  const playing = usePlaybackStore(
    (state) => state.activePiece?.scoreId === 'bach_wtc1_prelude1' && state.playing,
  );
  if (prelude < 0) return null;
  const record = albums[prelude];
  return (
    <Button
      variant="ghost"
      className="about-prelude"
      aria-pressed={playing}
      aria-describedby="about-prelude-meta"
      onClick={() =>
        usePlaybackStore
          .getState()
          .togglePlayPiece(record.score, { queue: buildFeaturedPicksQueue() })
      }
    >
      <span className="prelude-play" aria-hidden>
        {playing ? <Pause /> : <Play />}
      </span>
      <span>
        <strong>{t(record.title)}</strong>
        <span className="sr-only"> {playing ? t('暂停') : t('播放')}</span>
        <span id="about-prelude-meta" aria-hidden="true">
          {record.artist} · {record.opus} · {clock(seconds(prelude))}
        </span>
      </span>
    </Button>
  );
}

// Project a keyboard onto a winding path. Keys narrow towards the horizon.
const blackKeys = [true, true, false, true, true, true, false];
function keyPoint(step: number, across: number) {
  const distance = (step / 28) ** 2;
  const half = 5 + 48 * distance + 138 * distance ** 2;
  const x = 415 + 96 * Math.sin(distance * 6.1) - 119 * distance;
  return Math.round(x + across * half) + ',' + Math.round(201 + distance * 259);
}

const KEY_STEPS = Array.from({ length: 28 }, (_, n) => n);

function Keyboard() {
  return (
    <g>
      <polygon
        fill="#fff1d4"
        points={[
          ...Array.from({ length: 57 }, (_, i) => keyPoint(i / 2, -1)),
          ...Array.from({ length: 57 }, (_, i) => keyPoint(28 - i / 2, 1)),
        ].join(' ')}
      />
      {KEY_STEPS.map((n) => (
        <g key={n}>
          <path
            d={'M' + keyPoint(n, -1) + 'L' + keyPoint(n, 1)}
            stroke="#543e2d"
            strokeWidth={0.4 + n / 40}
          />
          {blackKeys[n % 7] && (
            <polygon
              fill="#202a25"
              points={[
                keyPoint(n - 0.31, -0.07),
                keyPoint(n - 0.31, 1.04),
                keyPoint(n + 0.31, 1.04),
                keyPoint(n + 0.31, -0.07),
              ].join(' ')}
            />
          )}
        </g>
      ))}
    </g>
  );
}

function Hills() {
  return (
    <svg className="about-hills" viewBox="0 0 720 440" aria-hidden="true">
      <circle cx="409" cy="160" r="96" fill="#e95329" />
      <g fill="none" stroke="#c27743" strokeWidth=".8" opacity=".54">
        {Array.from({ length: 8 }, (_, i) => {
          const radius = 103 + i * 6.5;
          return <circle key={radius} cx="409" cy="160" r={radius} />;
        })}
      </g>
      <g fill="none" stroke="#33372e" strokeWidth="2.2" strokeLinecap="round">
        <path d="M182 132q10 -2 16 6q4 -12 16 -16M227 100q7 0 10 4q4 -7 11 -9M229 151q6 -1 10 3q1 -6 8 -9" />
      </g>
      <path
        fill="#e7b477"
        d="M0 266Q88 249 180 202T344 190T477 168Q538 130 592 150T720 111V440H0Z"
      />
      <path fill="#cd7044" d="M0 295Q87 294 209 209T382 191Q410 201 453 202L720 183V440H0Z" />
      <path fill="#63837a" d="M720 128Q660 111 588 162T420 201Q328 204 232 277L720 311Z" />
      <path fill="#e29a55" d="M0 318Q163 335 302 247Q389 186 461 208T720 219V440H0Z" />
      <path fill="#1e554f" d="M720 154Q635 245 542 229Q432 207 364 243T182 338L720 386Z" />
      <path fill="#a8a062" d="M0 358Q104 348 212 289T464 264L720 305V440H0Z" />
      <path fill="#ce522c" d="M720 264Q591 217 469 284T231 299Q111 244 0 320V440H720Z" />
      <path fill="#284a3d" d="M0 385Q112 376 242 321Q351 280 481 348T720 273V440H0Z" />
      <g fill="#1e3730">
        {[
          [278, 316, 64],
          [302, 311, 88],
          [322, 310, 44],
          [577, 319, 130],
          [609, 331, 204],
          [645, 331, 105],
          [687, 322, 152],
        ].map(([x, y, h]) => (
          <path
            key={x}
            transform={`translate(${x} ${y}) scale(${h / 100})`}
            d="M-1 2V-12Q-16 -15 -6 -75L0 -100Q13 -51 10 -26Q8 -12 1 -12V2Z"
          />
        ))}
      </g>
      <path fill="#182e29" d="M0 406Q112 379 262 395Q369 408 506 329Q611 269 720 295V440H0Z" />
      <Keyboard />
    </svg>
  );
}

export default function About() {
  const language = useLocale();
  useEffect(() => {
    // The same footer stays mounted across routes. Let Tab continue from the new content.
    if (document.activeElement?.closest('.site-footer')) {
      document.getElementById('about-heading')?.focus({ preventScroll: true });
    }
  }, []);
  return (
    <article className="about-page" aria-labelledby="about-heading">
      <header className="about-cover">
        <div className="about-intro">
          <h1 id="about-heading" className="kicker" tabIndex={-1}>
            <i className="press-dot" />
            {t('关于谱林')}
            <span />
          </h1>
          <p className="about-title">{t('看见音乐')}</p>
          <p className="about-lead">
            {t(
              '谱林是一座开放、交互式、可听可翻页的公共古典钢琴数字图书馆。在这里免费听全曲、跟谱看和声、用谱架自动翻页，也可以带上自己的谱子或录音。',
            )}
          </p>
          <Prelude />
        </div>
        <Hills />
      </header>
      <div className="about-notes">
        <section>
          <h2>{t('开放的代码')}</h2>
          <p>
            {t(
              '谱林的代码以 AGPLv3 开源。你可以查看演奏是怎样生成的，也可以参与开发。乐谱、音色和模型有各自的许可。',
            )}
          </p>
          <a href="/licenses/" target="_blank" rel="noreferrer">
            {t('查看许可说明')} <ArrowUpRight aria-hidden />
          </a>
        </section>
        <section>
          <h2>{t('写给谱林')}</h2>
          <p>
            {t(
              '如果听到一个错音，或发现谱面上有疏漏，欢迎告诉我们曲名和小节号。也欢迎写下你想在这里听到的作品。',
            )}
          </p>
          <a href={helpPath(language) + '#contact'} target="_blank" rel="noreferrer">
            {t('联系与反馈')} <ArrowUpRight aria-hidden />
          </a>
        </section>
      </div>
    </article>
  );
}
