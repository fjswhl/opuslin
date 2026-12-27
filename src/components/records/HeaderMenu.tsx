import type { MouseEvent, ReactNode } from 'react';
import {
  AudioLines,
  CodeXml,
  Globe2,
  Info,
  Mail,
  Mic,
  Plus,
  SlidersHorizontal,
  User,
  Users,
} from 'lucide-react';
import { Popover } from 'radix-ui';
import { LOCALE_LABELS, setLocale, SUPPORTED_LOCALES, t, useLocale } from '../../i18n';
import {
  setSingleKeyShortcutsEnabled,
  useSingleKeyShortcutsEnabled,
} from '../../lib/spaceShortcut';
import {
  canonicalPathname,
  currentUrl,
  helpPath,
  linkUrl,
  navigate,
  pageTitles,
  type Page,
} from '../../navigation';
import { Button } from '../ui/button';

export interface HeaderMenuProps {
  kind: 'tools' | 'more';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  page: Page;
  hasAccount: boolean;
  pipelineBusy: boolean;
  importScore: () => void;
  goHome: (event: MouseEvent<HTMLAnchorElement>) => void;
  trigger: ReactNode;
}

export function HeaderMenu({
  kind,
  open,
  onOpenChange,
  page,
  hasAccount,
  pipelineBusy,
  importScore,
  goHome,
  trigger,
}: HeaderMenuProps) {
  const language = useLocale();
  const singleKeyShortcutsEnabled = useSingleKeyShortcutsEnabled();

  const goTool = (event: MouseEvent<HTMLAnchorElement>) => {
    goHome(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const from = currentUrl();
    const to = linkUrl(event.currentTarget);
    if (canonicalPathname(to) === canonicalPathname(location.pathname)) return;
    event.preventDefault();
    navigate(to, { state: { browseOrigin: { from, to, title: t(pageTitles[page]) } } });
  };

  const renderTools = (mobile?: boolean) => {
    const cls = mobile ? 'menu-mobile-only' : undefined;
    return (
      <>
        <a
          className={cls}
          href="/identify"
          aria-current={!mobile && page === 'identify' ? 'page' : undefined}
        >
          <Mic />
          {t(pageTitles.identify)}
        </a>
        <a
          className={cls}
          href="/transcribe"
          aria-current={!mobile && page === 'transcribe' ? 'page' : undefined}
        >
          <AudioLines />
          {t(pageTitles.transcribe)}
        </a>
        <Button className={cls} variant="ghost" onClick={importScore} disabled={pipelineBusy}>
          <Plus />
          {t('导入乐谱 (.ly / .mid / MusicXML)')}
        </Button>
        {!mobile && <hr className="menu-divider" />}
        <a className={cls} href="/browse/scores" onClick={goTool}>
          <SlidersHorizontal />
          {t('筛选曲谱')}
        </a>
        <a className={cls} href="/composers" onClick={goTool}>
          <Users />
          {t('作曲家目录')}
        </a>
      </>
    );
  };

  if (kind === 'tools') {
    return (
      <Popover.Root open={open} onOpenChange={onOpenChange}>
        <Popover.Trigger asChild>{trigger}</Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            collisionPadding={10}
            className="record-menu tools-menu"
            sideOffset={8}
            aria-label={t('音乐工具')}
          >
            <nav
              aria-label={t('音乐工具')}
              onClick={() => onOpenChange(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onOpenChange(false);
              }}
            >
              {renderTools()}
            </nav>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    );
  }

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          collisionPadding={10}
          className="record-menu"
          sideOffset={8}
          aria-label={t('更多操作')}
        >
          <nav
            aria-label={t('更多操作')}
            onClick={() => onOpenChange(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onOpenChange(false);
            }}
          >
            {renderTools(true)}
            <hr className="menu-divider menu-mobile-only" />
            {hasAccount && (
              <a className="menu-account" href="/profile">
                <User />
                {t(pageTitles.profile)}
              </a>
            )}
            <a href="/about" aria-current={page === 'about' ? 'page' : undefined}>
              <Info aria-hidden />
              {t(pageTitles.about)}
            </a>
            <a href={helpPath(language)} target="_blank" rel="noopener noreferrer">
              <Mail />
              {t('联系与帮助')}
            </a>
            <a href="/licenses/" target="_blank" rel="noopener noreferrer">
              <CodeXml />
              {t('源代码与许可证')}
            </a>
          </nav>
          <div className="menu-language">
            <Button
              type="button"
              variant={singleKeyShortcutsEnabled ? 'secondary' : 'outline'}
              size="sm"
              className="w-full justify-between"
              data-shortcut-toggle="single-key"
              aria-pressed={singleKeyShortcutsEnabled}
              onClick={() => setSingleKeyShortcutsEnabled(!singleKeyShortcutsEnabled)}
            >
              {t('单键快捷键（空格）')}
              <span>{singleKeyShortcutsEnabled ? t('已开启') : t('已关闭')}</span>
            </Button>
          </div>
          <fieldset className="menu-language" aria-label={t('界面语言')}>
            <span className="menu-language-head">
              <Globe2 size={14} aria-hidden="true" />
              {t('界面语言')}
            </span>
            <div className="menu-language-list">
              {SUPPORTED_LOCALES.map((loc) => (
                <Button
                  key={loc}
                  variant={language === loc ? 'secondary' : 'outline'}
                  size="sm"
                  lang={loc}
                  data-locale={loc}
                  aria-pressed={language === loc}
                  onClick={() => {
                    setLocale(loc);
                    onOpenChange(false);
                  }}
                >
                  {LOCALE_LABELS[loc]}
                </Button>
              ))}
            </div>
          </fieldset>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
