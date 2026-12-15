import { ArrowUpRight, Globe2 } from 'lucide-react';
import { setLocale, t, useLocale } from '../i18n';
import { helpPath, pageTitles, projectUrl } from '../navigation';
import { Button } from './ui/button';
import './siteFooter.css';

function Staff() {
  return (
    <div className="footer-staff" aria-hidden="true">
      <svg viewBox="0 0 210 42" fill="none">
        {[0, 1, 2, 3, 4].map(i => (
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
          {!compact && <img src="/icons/opuslin-signature.svg" alt="Opuslin" width="146" height="35" />}
          <small>© {new Date().getFullYear()} Opuslin</small>
        </div>
        <nav aria-label={t('站点导航')}>
          <a href="#about" aria-current={about ? 'page' : undefined}
            onClick={about ? () => {
              window.scrollTo(0, 0);
              document.getElementById('about-heading')?.focus({ preventScroll: true });
            } : undefined}>{t(pageTitles.about)}</a>
          <a href={help + '#contact'} target="_blank" rel="noreferrer">{t('帮助与反馈')}</a>
          <a href={projectUrl} target="_blank" rel="noreferrer">GitHub <ArrowUpRight aria-hidden /></a>
          <a href={help + '#privacy'} target="_blank" rel="noreferrer">{t('隐私政策')}</a>
          <a href={help + '#terms'} target="_blank" rel="noreferrer">{t('使用条款')}</a>
          <a href="/licenses/" target="_blank" rel="noreferrer">{t('开源许可')}</a>
        </nav>
        <div className="footer-languages" role="group" aria-label={t('界面语言')}>
          <Globe2 aria-hidden />
          {(['zh-CN', 'en'] as const).map(locale => (
            <Button key={locale} variant="ghost" lang={locale} aria-pressed={language === locale}
              onClick={() => setLocale(locale)}>
              {locale === 'en' ? 'English' : '中文'}
            </Button>
          ))}
        </div>
      </div>
    </footer>
  );
}
