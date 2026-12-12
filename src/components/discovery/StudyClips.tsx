import { useRecords } from '../../store/recordPlayer';
import { Play, Square } from 'lucide-react';
import studies from '../../../catalog/studies.json';
import { t } from '../../i18n';
import type { MessageKey } from '../../i18n/catalog';
import { Button } from '../ui/button';

const takes = { steady: '保持原速', lastbeat: '末拍放慢', rit: '两小节渐慢' } as const;
export function StudyClips({
  score,
  goal,
  compare,
}: {
  score: string;
  goal?: string;
  compare: boolean;
}) {
  const current = useRecords(s => s.playing ? s.clip : null);
  return studies
    .filter((s) => s.score === score && (!goal || s.goals.includes(goal)) && (!compare || s.comparison))
    .map((study) => {
      const prefix = [score, study.first, study.last].join('-');
      const engraver =
        score === 'bach_invention_01'
          ? 'Jeff Covey'
          : score === 'mozart_sonata_k545_1'
            ? 'Alejandro Sierra'
            : '';
      return (
        <article className="study-clip" key={prefix}>
          <div>
            <b>{t('第 {0}–{1} 小节', study.first, study.last)}</b>
            <p>{t(study.task as MessageKey)}</p>
          </div>
          <div className="study-actions">
            {(compare ? (['steady', 'lastbeat', 'rit'] as const) : (['steady'] as const)).map((take) => {
              const id = prefix + '-' + take;
              const active = current === id;
              const Icon = active ? Square : Play;
              return (
                <Button
                  variant="toggle"
                  size="sm"
                  key={id}
                  aria-pressed={active}
                  onClick={() => {
                    const player = useRecords.getState();
                    if (active) {
                      player.pause();
                      player.seek(0);
                    } else player.play(id, 0, true);
                  }}
                >
                  <Icon />
                  {compare ? t(takes[take]) : active ? t('停止试听') : t('试听片段')}
                </Button>
              );
            })}
          </div>
          {engraver && (
            <small className="study-credit">
              Mutopia · {engraver} ·{' '}
              <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">
                CC BY-SA 3.0
              </a>
            </small>
          )}
        </article>
      );
    });
}
