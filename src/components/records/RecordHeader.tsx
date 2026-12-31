import { Suspense, useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, Mic, Search, User, X } from 'lucide-react';
import { t } from '../../i18n';
import { currentUrl, linkUrl, type Page } from '../../navigation';
import { HeaderMenu } from '../../routes';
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
  const catalogue =
    page === 'browse' ||
    page === 'works' ||
    page === 'albums' ||
    page === 'composers' ||
    page === 'playlists';
  const canSearch = page === 'library' || page === 'records' || catalogue;
  const compact = detail || !canSearch;
  const liveFilter = !compact && page !== 'library';
  const searchLabel =
    !detail && page === 'composers'
      ? t('搜索作曲家')
      : page === 'playlists'
        ? t('搜索播放列表、曲名或作曲家')
        : !detail && page === 'albums'
          ? t('搜索作品集、作曲家或曲名')
          : !detail && page === 'records'
            ? t('搜索曲名、作曲家')
            : t('搜索曲名、作曲家或作品编号');
  const [searching, setSearching] = useState(false);
  const [draft, setDraft] = useState(query);
  const composingRef = useRef(false);
  const searchOpen = searching || (!compact && (catalogue || !!draft || !!query));
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuMounted, setMenuMounted] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [toolsMounted, setToolsMounted] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const isToolPage = page === 'identify' || page === 'transcribe' || page === 'studio';

  const goHome = (event: React.MouseEvent<HTMLAnchorElement>) => {
    composingRef.current = false;
    setDraft('');
    resetSearch();
    setSearching(false);
    if (linkUrl(event.currentTarget) === currentUrl()) window.scrollTo(0, 0);
  };
  useEffect(() => {
    void HeaderMenu.preload().catch(() => {});
  }, []);
  useEffect(() => {
    void page;
    void detail;
    setMenuOpen(false);
    setToolsOpen(false);
    setSearching(false);
  }, [page, detail]);
  useEffect(() => {
    void page;
    void detail;
    setDraft(query);
  }, [query, page, detail]);

  const preloadMenu = () => {
    void HeaderMenu.preload().catch(() => {});
  };

  const toolsTrigger = (
    <Button
      variant="ghost"
      className="wide-nav nav-tools-trigger"
      data-active={isToolPage || undefined}
      aria-haspopup="dialog"
      aria-expanded={toolsOpen}
      onPointerEnter={preloadMenu}
      onFocus={preloadMenu}
      onClick={
        toolsMounted
          ? undefined
          : () => {
              setToolsMounted(true);
              setToolsOpen(true);
            }
      }
    >
      <span>{t('工具')}</span>
      <ChevronDown size={14} aria-hidden="true" />
      {isToolPage && <i aria-hidden="true" />}
    </Button>
  );

  const moreTrigger = (
    <Button
      className="menu-trigger"
      variant="ghost"
      size="icon"
      aria-label={t('更多操作')}
      aria-haspopup="dialog"
      aria-expanded={menuOpen}
      onPointerEnter={preloadMenu}
      onFocus={preloadMenu}
      onClick={
        menuMounted
          ? undefined
          : () => {
              setMenuMounted(true);
              setMenuOpen(true);
            }
      }
    >
      <Menu />
    </Button>
  );

  return (
    <header
      className="record-header"
      data-browse={!compact}
      data-detail={detail}
      data-compact-search={compact || undefined}
    >
      <a className="wordmark" href="/" aria-label={'Opuslin · ' + t('发现')} onClick={goHome}>
        <img src="/icons/opuslin-signature.svg" alt="Opuslin" width="146" height="35" />
      </a>
      <nav aria-label={t('工作空间')}>
        <a
          href="/"
          aria-current={page === 'library' || page === 'picks' ? 'page' : undefined}
          onClick={goHome}
        >
          {t('发现')}
          <i aria-hidden="true" />
        </a>
        <a
          href="/browse"
          className="library-nav"
          onClick={goHome}
          aria-current={catalogue ? 'page' : undefined}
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
        {toolsMounted ? (
          <Suspense fallback={toolsTrigger}>
            <HeaderMenu
              kind="tools"
              open={toolsOpen}
              onOpenChange={setToolsOpen}
              page={page}
              hasAccount={hasAccount}
              pipelineBusy={pipelineBusy}
              importScore={importScore}
              trigger={toolsTrigger}
            />
          </Suspense>
        ) : (
          toolsTrigger
        )}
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
                composingRef.current = false;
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
        {menuMounted ? (
          <Suspense fallback={moreTrigger}>
            <HeaderMenu
              kind="more"
              open={menuOpen}
              onOpenChange={setMenuOpen}
              page={page}
              hasAccount={hasAccount}
              pipelineBusy={pipelineBusy}
              importScore={importScore}
              trigger={moreTrigger}
            />
          </Suspense>
        ) : (
          moreTrigger
        )}
      </div>
      <search style={{ display: 'contents' }}>
        <form
          className={'record-search' + (searchOpen ? ' is-open' : '')}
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
              if (
                liveFilter &&
                !composingRef.current &&
                !(e.nativeEvent as InputEvent | undefined)?.isComposing
              ) {
                setQuery(next);
              }
            }}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' &&
                (composingRef.current || e.nativeEvent.isComposing || e.keyCode === 229)
              ) {
                e.preventDefault();
                return;
              }
              if (e.key === 'Escape') {
                composingRef.current = false;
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
                  composingRef.current = false;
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
            <Button asChild variant="ghost" size="icon" className="search-identify">
              <a href="/identify" aria-label={t('听音识曲')} title={t('听音识曲')}>
                <Mic />
              </a>
            </Button>
          )}
        </form>
      </search>
    </header>
  );
}
