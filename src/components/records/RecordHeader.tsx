import { useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  BookOpen,
  ChevronDown,
  CodeXml,
  Globe2,
  Info,
  Mail,
  Menu,
  Mic,
  Plus,
  Search,
  SlidersHorizontal,
  User,
  Users,
  X,
} from 'lucide-react';
import { Popover } from 'radix-ui';
import { LOCALE_LABELS, setLocale, SUPPORTED_LOCALES, t, useLocale, type Locale } from '../../i18n';
import { currentUrl, helpPath, linkUrl, pageTitles, type Page } from '../../navigation';
import { AppAvailability } from '../AppAvailability';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

type Props = {
  page: Page;
  detail: boolean;
  query: string;
  setQuery: (text: string) => void;
  resetSearch: () => void;
  importScore: () => void;
  pipelineBusy: boolean;
  online: boolean;
  hasAccount: boolean;
};

export function RecordHeader({
  page,
  detail,
  query,
  setQuery,
  resetSearch,
  importScore,
  pipelineBusy,
  online,
  hasAccount,
}: Props) {
  const language = useLocale();
  const catalogue = page === 'browse' || page === 'works' || page === 'albums' || page === 'composers';
  const canSearch = page === 'library' || page === 'records' || catalogue;
  const searchLabel = page === 'composers' ? t('搜索作曲家') :
    page === 'browse' || page === 'library' ? t('搜索曲名、作曲家或作品编号') :
    page === 'albums' ? t('搜索作品集、作曲家或曲名') : t('搜索曲名、作曲家');
  const [searching, setSearching] = useState(false);
  const searchOpen = searching || (!detail && (catalogue || !!query));
  const [menuOpen, setMenuOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const isToolPage =
    page === 'identify' ||
    page === 'transcribe' ||
    (page === 'browse' && location.pathname === '/browse/scores');

  const goHome = (event: React.MouseEvent<HTMLAnchorElement>) => {
    resetSearch();
    setSearching(false);
    if (linkUrl(event.currentTarget) === currentUrl()) window.scrollTo(0, 0);
  };
  useEffect(() => {
    setMenuOpen(false);
    setToolsOpen(false);
    setSearching(false);
  }, [page, detail]);

  return (
    <header className="record-header" data-browse={!detail && canSearch} data-detail={detail}>
      <a
        className="wordmark"
        href="/"
        aria-label={'Opuslin · ' + t('发现')}
        onClick={goHome}
      >
        <img src="/icons/opuslin-signature.svg" alt="Opuslin" width="146" height="35" />
      </a>
      <nav aria-label={t('工作空间')}>
        <a href="/" aria-current={page === 'library' ? 'page' : undefined} onClick={goHome}>
          {t('发现')}
          <i aria-hidden="true" />
        </a>
        <a
          href="/browse"
          className="library-nav"
          onClick={goHome}
          aria-current={
            (page === 'browse' && location.pathname !== '/browse/scores') ||
            page === 'works' ||
            page === 'albums' ||
            page === 'composers'
              ? 'page'
              : undefined
          }
        >
          {t('曲库')}
          <i aria-hidden="true" />
        </a>
        <a
          href="/records"
          aria-current={page === 'records' || page === 'profile' ? 'page' : undefined}
          onClick={goHome}
        >
          {t('我的音乐')}
          <i aria-hidden="true" />
        </a>
        <Popover.Root open={toolsOpen} onOpenChange={setToolsOpen}>
          <Popover.Trigger asChild>
            <Button
              variant="ghost"
              className="wide-nav nav-tools-trigger"
              data-active={isToolPage || undefined}
              aria-expanded={toolsOpen}
            >
              <span>{t('工具')}</span>
              <ChevronDown size={14} aria-hidden="true" />
              {isToolPage && <i aria-hidden="true" />}
            </Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="start"
              collisionPadding={10}
              className="record-menu tools-menu"
              sideOffset={8}
              aria-label={t('音乐工具')}
            >
              <nav onClick={() => setToolsOpen(false)}>
                <a href="/identify" aria-current={page === 'identify' ? 'page' : undefined}>
                  <Mic />
                  {t('听音识曲')}
                </a>
                <a href="/transcribe" aria-current={page === 'transcribe' ? 'page' : undefined}>
                  <AudioLines />
                  {t('听音扒谱')}
                </a>
                <Button variant="ghost" onClick={importScore} disabled={pipelineBusy}>
                  <Plus />
                  {t('导入乐谱 (.ly / .mid / MusicXML)')}
                </Button>
                <hr className="menu-divider" />
                <a href="/browse/scores" onClick={goHome}>
                  <SlidersHorizontal />
                  {t('筛选曲谱')}
                </a>
                <a href="/composers" onClick={goHome}>
                  <Users />
                  {t('作曲家目录')}
                </a>
              </nav>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        {page === 'studio' && (
          <a
            href="/editor"
            className="edit-session"
            aria-label={t('返回听赏')}
            title={t('返回听赏')}
          >
            <BookOpen size={15} aria-hidden="true" />
            <span>{t('返回听赏')}</span>
          </a>
        )}
      </nav>
      <div className="header-tools">
        {canSearch && (!catalogue || detail) && (
          <Button
            className="search-toggle"
            aria-expanded={searchOpen}
            aria-label={searchOpen ? t('收起搜索') : searchLabel}
            size="icon"
            variant="ghost"
            onClick={() => {
              setSearching(!searchOpen);
              if (searchOpen && !detail) setQuery('');
              else if (searchOpen) searchRef.current?.blur();
              else requestAnimationFrame(() => searchRef.current?.focus());
            }}
          >
            {searchOpen ? t('取消') : <Search />}
          </Button>
        )}
        <AppAvailability online={online} />
        {hasAccount && (
          <Button className="account-link" asChild variant="ghost" size="icon">
            <a href="/profile" aria-label={t('个人中心')} title={t('个人中心')}>
              <User />
            </a>
          </Button>
        )}
        <Popover.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <Popover.Trigger asChild>
            <Button className="menu-trigger" variant="ghost" size="icon" aria-label={t('更多操作')}>
              <Menu />
            </Button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="end"
              collisionPadding={10}
              className="record-menu"
              sideOffset={8}
              aria-label={t('更多操作')}
            >
              <nav onClick={() => setMenuOpen(false)}>
                <a className="menu-mobile-only" href="/identify">
                  <Mic />
                  {t(pageTitles.identify)}
                </a>
                <a className="menu-mobile-only" href="/transcribe">
                  <AudioLines />
                  {t(pageTitles.transcribe)}
                </a>
                <Button className="menu-mobile-only" variant="ghost" onClick={importScore} disabled={pipelineBusy}>
                  <Plus />
                  {t('导入乐谱 (.ly / .mid / MusicXML)')}
                </Button>
                <a className="menu-mobile-only" href="/browse/scores" onClick={goHome}>
                  <SlidersHorizontal />
                  {t('筛选曲谱')}
                </a>
                <a className="menu-mobile-only" href="/composers" onClick={goHome}>
                  <Users />
                  {t('作曲家目录')}
                </a>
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
              <div className="menu-language" role="group" aria-label={t('界面语言')}>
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
                        setMenuOpen(false);
                      }}
                    >
                      {LOCALE_LABELS[loc]}
                    </Button>
                  ))}
                </div>
              </div>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
      {canSearch && (
        <div className={'record-search' + (searchOpen ? ' is-open' : '')}>
          <Search />
          <Input
            ref={searchRef}
            value={query}
            maxLength={100}
            placeholder={searchLabel}
            aria-label={searchLabel}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setQuery('');
                setSearching(false);
              }
            }}
          />
          {query ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('清除搜索')}
              onClick={() => {
                setQuery('');
                searchRef.current?.focus();
              }}
            >
              <X />
            </Button>
          ) : (
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="search-identify"
            >
              <a href="/identify" aria-label={t('听音识曲')} title={t('听音识曲')}>
                <Mic />
              </a>
            </Button>
          )}
        </div>
      )}
    </header>
  );
}
