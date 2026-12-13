import { useEffect, useRef, useState } from 'react';
import { AudioLines, BookOpen, Disc3, Menu, Plus, Search, User, X } from 'lucide-react';
import { Popover } from 'radix-ui';
import { t, setLocale, useLocale, type Locale } from '../../i18n';
import { pageTitles, type Page } from '../../navigation';
import { AppAvailability } from '../AppAvailability';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select, SelectOption } from '../ui/select';

type Props = {
  page: Page;
  query: string;
  setQuery: (text: string) => void;
  importScore: () => void;
  pipelineBusy: boolean;
  online: boolean;
  hasAccount: boolean;
};

export function RecordHeader({
  page,
  query,
  setQuery,
  importScore,
  pipelineBusy,
  online,
  hasAccount,
}: Props) {
  const language = useLocale();
  const canSearch = page === 'library' || page === 'records' || page === 'works';
  const [searching, setSearching] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const goHome = () => {
    setQuery('');
    setSearching(false);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    setMenuOpen(false);
    setSearching(false);
  }, [page]);
  return (
    <header className="record-header">
      <a
        className="wordmark"
        href="#library"
        aria-label={'Pianora · ' + t(pageTitles.library)}
        onClick={goHome}
      >
        pianora<span>.</span>
      </a>
      <nav aria-label={t('工作空间')}>
        <a href="#library" aria-current={page === 'library' ? 'page' : undefined} onClick={goHome}>
          {t('发现')}
        </a>
        <a href="#works" className="wide-nav" aria-current={page === 'works' ? 'page' : undefined}>
          {t('作品目录')}
        </a>
        <a
          href="#records"
          aria-current={page === 'records' || page === 'profile' ? 'page' : undefined}
          onClick={goHome}
        >
          {t('我的音乐')}
        </a>
        {page === 'studio' && (
          <a
            href="#editor"
            className="edit-session"
            aria-label={t(pageTitles.editor)}
            title={t(pageTitles.editor)}
          >
            <BookOpen size={17} />
          </a>
        )}
        <a className="wide-nav" href="#transcribe" aria-current={page === 'transcribe' ? 'page' : undefined}>
          {t('听音扒谱')}
        </a>
      </nav>
      <div className="header-tools">
        {canSearch && (
          <Button
            className="search-toggle"
            aria-expanded={searching || Boolean(query)}
            aria-label={t('搜索曲名、作曲家')}
            size="icon"
            variant="ghost"
            onClick={() => {
              setSearching(!searching && !query);
              if (searching || query) setQuery('');
              else requestAnimationFrame(() => searchRef.current?.focus());
            }}
          >
            {searching || query ? <X /> : <Search />}
          </Button>
        )}
        <Button className="record-import" variant="outline" disabled={pipelineBusy} onClick={importScore}>
          <Plus />
          {t('导入')}
        </Button>
        <AppAvailability online={online} />
        <Select
          size="sm"
          className="locale-select rounded-full"
          aria-label={t('界面语言')}
          value={language}
          onValueChange={(value) => setLocale(value as Locale)}
        >
          <SelectOption value="zh-CN" lang="zh-CN">
            中文
          </SelectOption>
          <SelectOption value="en" lang="en">
            English
          </SelectOption>
        </Select>
        {hasAccount && (
          <Button className="account-link" asChild variant="ghost" size="icon">
            <a href="#profile" aria-label={t('个人中心')} title={t('个人中心')}>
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
                <a href="#works">
                  <BookOpen />
                  {t('作品目录')}
                </a>
                <Button variant="ghost" onClick={importScore} disabled={pipelineBusy}>
                  <Plus />
                  {t('导入乐谱 (.ly / .mid / MusicXML)')}
                </Button>
                <a href="#transcribe">
                  <AudioLines />
                  {t(pageTitles.transcribe)}
                </a>
                {page !== 'studio' && (
                  <a href="#editor">
                    <BookOpen />
                    {t(pageTitles.editor)}
                  </a>
                )}
                <a href="#studio">
                  <Disc3 />
                  {t(pageTitles.studio)}
                </a>
                {hasAccount && (
                  <a className="menu-account" href="#profile">
                    <User />
                    {t(pageTitles.profile)}
                  </a>
                )}
              </nav>
              <Button
                className="menu-language"
                variant="outline"
                onClick={() => {
                  setLocale(language === 'en' ? 'zh-CN' : 'en');
                  setMenuOpen(false);
                }}
              >
                {language === 'en' ? '中文' : 'English'}
              </Button>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
      {canSearch && (
        <div className={'record-search' + (searching || query || page === 'works' ? ' is-open' : '')}>
          <Search />
          <Input
            ref={searchRef}
            value={query}
            maxLength={100}
            placeholder={t('搜索曲名、作曲家')}
            aria-label={t('搜索曲名、作曲家')}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setQuery('');
                setSearching(false);
              }
            }}
          />
          {query && (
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
          )}
        </div>
      )}
    </header>
  );
}
