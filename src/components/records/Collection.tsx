import { useState, useEffect } from 'react';
import { ArrowUpRight, AudioLines, BookOpen, Heart, Pause, Play } from 'lucide-react';
import { getLocale, t } from '../../i18n';
import { albums, matchingAlbums, togglePreview, useRecords } from '../../store/recordPlayer';
import { Button } from '../ui/button';
import { Jacket, Vinyl } from './Artwork';

type SavedScore = ReturnType<typeof useRecords.getState>['favorites'][number];
export function FavoriteButton({ score }: { score: SavedScore }) {
  const liked = useRecords((s) => s.favorites.some((x) => x.id === score.id));
  const label = t(
    liked ? '取消收藏《{0}》' : '收藏《{0}》',
    getLocale() === 'en' && score.nameEn ? score.nameEn : score.name,
  );
  return (
    <Button
      className="favorite"
      variant="ghost"
      size="icon"
      title={label}
      aria-label={label}
      aria-pressed={liked}
      onClick={() => useRecords.getState().toggleFavorite(score)}
    >
      <Heart fill={liked ? 'currentColor' : 'none'} />
    </Button>
  );
}
export function Caption({ index }: { index: number }) {
  const a = albums[index];
  return (
    <span className="trackname">
      <strong>{t(a.title)}</strong>
      <small>
        {a.artist} · {a.opus}
      </small>
    </span>
  );
}
function albumClip(index: number, clip: string) {
  return index === 0 && clip.startsWith('bwv846-') ? clip : albums[index].sample;
}
const listeningNotes = [
  '听左手的低音怎样在重复的分解和弦里缓缓移动。',
  '留意低音和第二拍的和弦之间，空出了多少时间。',
  '听右手唱出旋律，左手轻轻托住每一句。',
  '听开头的旋律从右手传到左手。',
  '留意和弦中的音怎样从低到高依次落下。',
] as const;
function daily() {
  const day = new Date();
  return Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86400000) % albums.length;
}
function lastPiece() {
  try {
    const recent = JSON.parse(localStorage.getItem('pianora.lastPiece') || 'null');
    if (
      typeof recent?.id === 'string' &&
      typeof recent.title === 'string' &&
      Number(localStorage.getItem('pianora.position.' + recent.id)) > 1
    )
      return recent as { id: string; title: string };
  } catch {}
}
export function Discover({ search, openScore }: { search: string; openScore: (id: string) => void }) {
  const [index, choose] = useState(daily);
  const [resume] = useState(lastPiece);
  useEffect(() => {
    const timer = window.setInterval(() => choose(daily()), 60000);
    return () => clearInterval(timer);
  }, []);
  const a = albums[index];
  const playing = useRecords((s) => s.playing && s.clip === albumClip(index, s.clip));
  function showFeatured() {
    openScore(a.score);
  }
  const matches = matchingAlbums(search);
  const order = [1, 2, 3, 4, 0].filter((id) => matches.includes(id) && (search || id !== index));
  return (
    <>
      {!search && (
        <section className="featured-record">
          <div className="featured-intro">
            <div className="kicker">
              <i className="press-dot" />
              <b className="daily-label">{t('今日选曲')}</b>
              <span />
              THE DAILY SPIN
            </div>
            <h1>{t(a.title)}</h1>
            <p>
              {getLocale() === 'zh-CN' ? t(a.composer) : a.artist} <span>/</span> <span className="daily-opus">{a.opus}</span>
            </p>
            <p className="listening-note">{t(listeningNotes[index])}</p>
            <div className="album-actions">
              <Button
                onClick={() =>
                  playing
                    ? useRecords.getState().pause()
                    : togglePreview(albumClip(index, useRecords.getState().clip))
                }
              >
                {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
                {playing ? t('暂停') : t('播放片段')}
              </Button>
              <Button variant="outline" onClick={showFeatured}>
                <BookOpen />
                {t('跟谱听')}
              </Button>
            </div>
          </div>
          <Button
            className="record-art"
            variant="ghost"
            aria-label={t('打开今日唱片')}
            onClick={showFeatured}
          >
            <Vinyl id={index} />
          </Button>
        </section>
      )}
      {resume && !search && (
        <Button className="resume-piece" variant="ghost" onClick={() => openScore(resume.id)}>
          <Play />
          {t('继续听')} · {resume.title}
          <ArrowUpRight />
        </Button>
      )}
      {order.length > 0 && (
        <section className="album-shelf">
          <div className="shelf-heading">
            <h2>{search ? t('可试听的唱片') : t('换一首听听')}</h2>
            <Button asChild variant="ghost">
              <a href="#transcribe">
                <AudioLines />
                {t('从录音制谱')}
                <ArrowUpRight />
              </a>
            </Button>
          </div>
          <Albums ids={order} />
        </section>
      )}
    </>
  );
}
function Albums({ ids }: { ids: number[] }) {
  const clip = useRecords((s) => s.clip);
  const active = useRecords((s) => (s.playing ? s.clip : ''));
  return (
    <div className={ids.length === 4 ? 'albums four-albums' : 'albums'}>
      {ids.map((index) => {
        const album = albums[index];
        const sample = albumClip(index, clip);
        const playing = active === sample;
        return (
          <Button
            variant="ghost"
            className="album"
            key={album.score}
            aria-label={t(playing ? '暂停《{0}》' : '试听《{0}》', t(album.title))}
            aria-pressed={playing}
            onClick={() => togglePreview(sample)}
          >
            <span className="cover">
              <Jacket id={index} />
              <span className="cover-action">{playing ? <Pause /> : <Play />}</span>
            </span>
            <Caption index={index} />
          </Button>
        );
      })}
    </div>
  );
}
export function Collection({ children, cloud }: { children: React.ReactNode; cloud?: React.ReactNode }) {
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
