import { Globe2 } from 'lucide-react';
import { LOCALE_LABELS, setLocale, SUPPORTED_LOCALES, t, useLocale, type Locale } from '../i18n';
import { helpPath, pageTitles } from '../navigation';
import { Select, SelectOption } from './ui/select';
import './siteFooter.css';

function Staff() {
  return (
    <div className="footer-staff" aria-hidden="true">
      <svg viewBox="0 0 210 42" fill="none" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M0 24 C47 24 55 ${-14 + 7 * i} 105 ${19 + i * 3} S165 24 210 24`} />
        ))}
        <circle cx="114" cy="10" r="4.5" />
      </svg>
    </div>
  );
}

export function SiteFooter({ compact, about }: { compact: boolean; about: boolean }) {
  const language = useLocale();
  const help = helpPath(language);
  return (
    <footer className="site-footer" data-compact={compact}>
      {!compact && <Staff />}
      <div className="footer-body">
        <div className="footer-signature">
          {!compact && (
            <img src="/icons/opuslin-signature.svg" alt="Opuslin" width="146" height="35" />
          )}
          <small>© {new Date().getFullYear()} Opuslin</small>
        </div>
        <nav aria-label={t('站点导航')}>
          <div>
            <a
              href="/about"
              aria-current={about ? 'page' : undefined}
              onClick={
                about
                  ? () => {
                      window.scrollTo(0, 0);
                      document.getElementById('about-heading')?.focus({ preventScroll: true });
                    }
                  : undefined
              }
            >
              {t(pageTitles.about)}
            </a>
            <a href={help + '#contact'} target="_blank" rel="noreferrer">
              {t('帮助与反馈')}
            </a>
          </div>
          <div>
            <a href={help + '#privacy'} target="_blank" rel="noreferrer">
              {t('隐私政策')}
            </a>
            <a href={help + '#terms'} target="_blank" rel="noreferrer">
              {t('使用条款')}
            </a>
            <a href="/licenses/" target="_blank" rel="noreferrer">
              {t('开源许可')}
            </a>
          </div>
        </nav>
        <div className="footer-languages">
          <Globe2 aria-hidden />
          <Select
            size="sm"
            className="footer-locale-select rounded-full"
            aria-label={t('界面语言')}
            value={language}
            onValueChange={(value) => setLocale(value as Locale)}
          >
            {SUPPORTED_LOCALES.map((loc) => (
              <SelectOption key={loc} value={loc} lang={loc}>
                {LOCALE_LABELS[loc]}
              </SelectOption>
            ))}
          </Select>
        </div>
      </div>
    </footer>
  );
}
