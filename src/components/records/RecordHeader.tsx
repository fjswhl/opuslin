import { useEffect, useRef, useState } from 'react';
import {
  AudioLines,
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
import { LOCALE_LABELS, setLocale, SUPPORTED_LOCALES, t, useLocale } from '../../i18n';
import { setSingleKeyShortcutsEnabled, useSingleKeyShortcutsEnabled } from '../../lib/spaceShortcut';
import { currentUrl, helpPath, linkUrl, pageTitles, type Page } from '../../navigation';
import { AppAvailability } from '../AppAvailability';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

type Props = {
  page: Page;
  detail: boolean;
  query: string;
  setQuery: (text: string) => void;
  submitSearch?: (text: string) => void;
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
  submitSearch,
  resetSearch,
  importScore,
  pipelineBusy,
  online,
  hasAccount,
}: Props) {
  const language = useLocale();
  const singleKeyShortcutsEnabled = useSingleKeyShortcutsEnabled();
  const catalogue = page === 'browse' || page === 'works' || page === 'albums' || page === 'composers' || page === 'playlists';
  const canSearch = page === 'library' || page === 'records' || catalogue;
  const compact = detail || !canSearch;
  const liveFilter = !compact && page !== 'library';
  const searchLabel = !detail && page === 'composers' ? t('搜索作曲家') :
    page === 'playlists' ? t('搜索播放列表、曲名或作曲家') :
    !detail && page === 'albums' ? t('搜索作品集、作曲家或曲名') :
    !detail && page === 'records' ? t('搜索曲名、作曲家') : t('搜索曲名、作曲家或作品编号');
  const [searching, setSearching] = useState(false);
  const [draft, setDraft] = useState(query);
  const composingRef = useRef(false);
  const searchOpen = searching || (!compact && (catalogue || !!draft || !!query));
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
  const renderTools = (mobile?: boolean) => {
    const cls = mobile ? 'menu-mobile-only' : undefined;
    return (
      <>
        <a className={cls} href="/identify" aria-current={!mobile && page === 'identify' ? 'page' : undefined}>
          <Mic />
          {t(pageTitles.identify)}
        </a>
        <a className={cls} href="/transcribe" aria-current={!mobile && page === 'transcribe' ? 'page' : undefined}>
          <AudioLines />
          {t(pageTitles.transcribe)}
        </a>
        <Button className={cls} variant="ghost" onClick={importScore} disabled={pipelineBusy}>
          <Plus />
          {t('导入乐谱 (.ly / .mid / MusicXML)')}
        </Button>
        {!mobile && <hr className="menu-divider" />}
        <a className={cls} href="/browse/scores" onClick={goHome}>
          <SlidersHorizontal />
          {t('筛选曲谱')}
        </a>
        <a className={cls} href="/composers" onClick={goHome}>
          <Users />
          {t('作曲家目录')}
        </a>
      </>
    );
  };
  useEffect(() => {
    setMenuOpen(false);
    setToolsOpen(false);
    setSearching(false);
  }, [page, detail]);
  useEffect(() => {
    setDraft(query);
  }, [query, page, detail]);

  return (
    <header
      className="record-header"
      data-browse={!compact}
      data-detail={detail}
      data-compact-search={compact || undefined}
    >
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
            page === 'playlists' ||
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
              <nav aria-label={t('音乐工具')} onClick={() => setToolsOpen(false)}>
                {renderTools()}
              </nav>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </nav>
      <div className="header-tools">
        {(compact || !catalogue) && (
          <Button
            className="search-toggle"
            aria-expanded={searchOpen}
            aria-label={searchOpen ? undefined : searchLabel}
            size="icon"
            variant="ghost"
            onClick={() => {
              const nextOpen = !searchOpen;
              setSearching(nextOpen);
              if (!nextOpen) {
                if (liveFilter) setQuery('');
                setDraft(liveFilter ? '' : query);
                searchRef.current?.blur();
              } else {
                requestAnimationFrame(() => searchRef.current?.focus());
              }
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
              <nav aria-label={t('更多操作')} onClick={() => setMenuOpen(false)}>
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
      <form
        className={'record-search' + (searchOpen ? ' is-open' : '')}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (composingRef.current) return;
          const trimmed = draft.trim();
          if (submitSearch) submitSearch(trimmed);
          else setQuery(trimmed);
          if (compact && trimmed) setSearching(false);
        }}
      >
        <Search aria-hidden="true" />
        <Input
          ref={searchRef}
          name="q"
          value={draft}
          maxLength={100}
          placeholder={searchLabel}
          aria-label={searchLabel}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={(e) => {
            composingRef.current = false;
            const next = e.currentTarget.value;
            setDraft(next);
            if (liveFilter) setQuery(next);
          }}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            if (liveFilter && !composingRef.current && !(e.nativeEvent as InputEvent | undefined)?.isComposing) {
              setQuery(next);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (composingRef.current || e.nativeEvent.isComposing || e.keyCode === 229)) {
              e.preventDefault();
              return;
            }
            if (e.key === 'Escape') {
              setDraft('');
              if (liveFilter) setQuery('');
              setSearching(false);
            }
          }}
        />
        {draft ? (
          <div className="record-search-actions">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('清除搜索')}
              onClick={() => {
                setDraft('');
                if (liveFilter) setQuery('');
                searchRef.current?.focus();
              }}
            >
              <X />
            </Button>
            <Button type="submit" size="sm" className="search-submit">
              {t('搜索')}
            </Button>
          </div>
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
      </form>
    </header>
  );
}
