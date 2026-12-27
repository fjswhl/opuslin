import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Pencil,
  Play,
  Plus,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import { localizeCatalogText } from '../../../catalog/composerLocales';
import { buildOrderedPlaylist, buildShuffledPlaylist, type PlaylistCandidate } from '../../engine/playlist';
import { composerName } from '../../engine/presets';
import { isChineseLocale, t, useLocale } from '../../i18n';
import { navigate, replaceUrl, standHref } from '../../navigation';
import { albums, clock, seconds } from '../../store/recordPlayer';
import { setlistScoreIds, useSetlists, type Setlist, type SetlistItemRef } from '../../store/setlists';
import { albumArt, useScoreAlbums } from '../repertoire/albumLookup';
import type { OpenScore } from '../repertoire/types';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Jacket } from './Artwork';
import './setlists.css';

export interface AvailableWorkOption {
  item: SetlistItemRef;
  subtitle?: string;
}

function readUrlSetlistId(): string {
  try {
    return new URLSearchParams(location.search).get('setlist')?.trim() || '';
  } catch {
    return '';
  }
}

function itemDurationSeconds(item: SetlistItemRef): number {
  if (item.seconds && Number.isFinite(item.seconds) && item.seconds > 0) return item.seconds;
  const scoreId = item.kind === 'score' ? item.id : item.pieceId;
  if (!scoreId) return 0;
  const idx = albums.findIndex((a) => a.score === scoreId);
  return idx >= 0 ? seconds(idx) : 0;
}

function formatTotalMinutes(items: readonly SetlistItemRef[]): string {
  let total = 0;
  for (const item of items) total += itemDurationSeconds(item);
  if (total <= 0) return '';
  const mins = Math.max(1, Math.round(total / 60));
  return t('约 {0} 分钟', mins);
}

export function SetlistWorkspace({
  allWorksCount,
  availableWorks,
  openScore,
  openLocalRecord,
  activeSetlistId,
  onSelectSetlist,
}: {
  allWorksCount: number;
  availableWorks: readonly AvailableWorkOption[];
  openScore: OpenScore;
  openLocalRecord: (localRecordId: string) => void;
  activeSetlistId: string | null;
  onSelectSetlist: (id: string | null) => void;
}) {
  const locale = useLocale();
  const setlists = useSetlists((s) => s.setlists);
  const storageError = useSetlists((s) => s.storageError);
  const createOpen = useSetlists((s) => s.createOpen);
  const [newName, setNewName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const createInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  // Sync initial ?setlist=<id> query parameter if present
  useEffect(() => {
    const requested = readUrlSetlistId();
    if (requested && setlists.some((s) => s.id === requested)) {
      onSelectSetlist(requested);
    }
  }, [setlists, onSelectSetlist]);

  // If the selected setlist was deleted (e.g. in another tab), fall back to All works
  useEffect(() => {
    if (activeSetlistId && !setlists.some((s) => s.id === activeSetlistId)) {
      onSelectSetlist(null);
    }
  }, [activeSetlistId, setlists, onSelectSetlist]);

  useEffect(() => {
    if (createOpen) createInputRef.current?.focus();
  }, [createOpen]);

  useEffect(() => {
    if (renamingId) renameInputRef.current?.focus();
  }, [renamingId]);

  const activeSetlist = activeSetlistId ? setlists.find((s) => s.id === activeSetlistId) ?? null : null;
  const activeScoreIds = activeSetlist ? setlistScoreIds(activeSetlist) : [];
  const scoreAlbums = useScoreAlbums(activeScoreIds);

  function selectSetlist(id: string | null) {
    onSelectSetlist(id);
    setRenamingId(null);
    setConfirmDeleteId(null);
    setPickerOpen(false);
    try {
      const params = new URLSearchParams(location.search);
      if (id) params.set('setlist', id);
      else params.delete('setlist');
      const qs = params.toString();
      replaceUrl('/records' + (qs ? '?' + qs : ''));
    } catch {
      /* Ignore URL sync errors in restricted environments. */
    }
  }

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    const created = useSetlists.getState().createSetlist(newName);
    if (!created) return;
    setNewName('');
    useSetlists.getState().setCreateOpen(false);
    selectSetlist(created.id);
  }

  function startRename(setlist: Setlist) {
    setConfirmDeleteId(null);
    setRenamingId(setlist.id);
    setRenameValue(setlist.name);
  }

  function handleRenameSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!renamingId) return;
    if (useSetlists.getState().renameSetlist(renamingId, renameValue)) {
      setRenamingId(null);
    }
  }

  function confirmDelete(id: string) {
    useSetlists.getState().deleteSetlist(id);
    setConfirmDeleteId(null);
    if (activeSetlistId === id) selectSetlist(null);
  }

  function localizedItemTitle(item: SetlistItemRef): string {
    return (!isChineseLocale(locale) && item.titleEn ? item.titleEn : localizeCatalogText(item.title, locale)) || item.title;
  }

  function launchPlayback(setlist: Setlist, shuffle: boolean, startId?: string) {
    const candidates: PlaylistCandidate[] = [];
    const seen = new Set<string>();
    for (const item of setlist.items) {
      const scoreId = item.kind === 'score' ? item.id : item.pieceId;
      if (!scoreId || seen.has(scoreId)) continue;
      seen.add(scoreId);
      candidates.push({
        id: scoreId,
        title: localizedItemTitle(item),
        subtitle: item.composer ? composerName(item.composer) : undefined,
        composer: item.composer,
      });
    }
    if (!candidates.length) return;
    const href = '/records?setlist=' + encodeURIComponent(setlist.id);
    const built = shuffle
      ? buildShuffledPlaylist(candidates, {
          title: setlist.name,
          href,
          maxSize: candidates.length,
          diversifyComposers: false,
          startId,
        })
      : buildOrderedPlaylist(candidates, {
          title: setlist.name,
          href,
          maxSize: candidates.length,
          startId,
        });
    if (built) openScore(built.startId, true, built);
  }

  function openInStand(setlist: Setlist) {
    const scoreIds = setlistScoreIds(setlist);
    if (!scoreIds.length) return;
    navigate(standHref(scoreIds[0], 'score', setlist.id));
  }

  function handleOpenRow(item: SetlistItemRef) {
    if (item.kind === 'local') {
      openLocalRecord(item.id);
    } else {
      openScore(item.id, false);
    }
  }

  function handleDrop(targetIndex: number) {
    if (activeSetlist && dragIndex !== null && dragIndex !== targetIndex) {
      useSetlists.getState().reorderItems(activeSetlist.id, dragIndex, targetIndex);
    }
    setDragIndex(null);
    setDropIndex(null);
  }

  return (
    <section className="setlists-workspace" aria-label={t('曲单')}>
      <div className="setlists-top">
        <div className="setlists-heading">
          <h2>{t('曲单')}</h2>
          <span className="setlists-count whitespace-nowrap">{setlists.length}</span>
        </div>
        <div className="setlists-chips" role="group" aria-label={t('曲单')}>
          {setlists.map((setlist) => {
            const selected = activeSetlist?.id === setlist.id;
            return (
              <Button
                key={setlist.id}
                variant={selected ? 'default' : 'outline'}
                size="sm"
                className="setlist-chip"
                aria-pressed={selected}
                onClick={() => selectSetlist(setlist.id)}
              >
                <span>{setlist.name}</span>
                <span aria-hidden="true">·</span>
                <span className="setlist-chip-count whitespace-nowrap">{setlist.items.length}</span>
              </Button>
            );
          })}
          <Button
            variant={!activeSetlist ? 'default' : 'outline'}
            size="sm"
            className="setlist-chip"
            aria-pressed={!activeSetlist}
            onClick={() => selectSetlist(null)}
          >
            <span>{t('全部作品')}</span>
            <span aria-hidden="true">·</span>
            <span className="setlist-chip-count whitespace-nowrap">{allWorksCount}</span>
          </Button>
        </div>
      </div>

      {storageError && (
        <Alert variant="destructive" className="setlist-alert-banner">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle aria-hidden className="size-4 shrink-0" />
            <AlertDescription>{t('无法保存曲单，请检查浏览器存储空间或隐私模式设置。')}</AlertDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => useSetlists.getState().clearStorageError()}>
            {t('关闭')}
          </Button>
        </Alert>
      )}

      {createOpen && (
        <form className="setlist-inline-form" onSubmit={handleCreateSubmit}>
          <Input
            ref={createInputRef}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t('输入曲单名称，例如：春季音乐会')}
            aria-label={t('曲单名称')}
            maxLength={80}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                useSetlists.getState().setCreateOpen(false);
                setNewName('');
              }
            }}
          />
          <Button type="submit" disabled={!newName.trim()}>
            {t('创建')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              useSetlists.getState().setCreateOpen(false);
              setNewName('');
            }}
          >
            {t('取消')}
          </Button>
        </form>
      )}

      {activeSetlist ? (
        <>
          <div className="setlist-detail-head">
            <div className="setlist-detail-copy">
              {renamingId === activeSetlist.id ? (
                <form className="setlist-inline-form" onSubmit={handleRenameSubmit}>
                  <Input
                    ref={renameInputRef}
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    aria-label={t('重命名曲单')}
                    maxLength={80}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setRenamingId(null);
                    }}
                  />
                  <Button type="submit" size="sm" disabled={!renameValue.trim()}>
                    {t('保存')}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setRenamingId(null)}>
                    {t('取消')}
                  </Button>
                </form>
              ) : (
                <>
                  <div className="setlist-detail-title-row">
                    <h3>{activeSetlist.name}</h3>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t('重命名曲单')}
                      title={t('重命名')}
                      onClick={() => startRename(activeSetlist)}
                    >
                      <Pencil aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t('删除曲单')}
                      title={t('删除曲单')}
                      onClick={() => setConfirmDeleteId(activeSetlist.id)}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                  <p className="setlist-detail-meta">
                    <span className="whitespace-nowrap">
                      {activeSetlist.items.length === 1 ? t('1 首曲目') : t('{0} 首曲目', activeSetlist.items.length)}
                    </span>
                    {formatTotalMinutes(activeSetlist.items) && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="whitespace-nowrap">{formatTotalMinutes(activeSetlist.items)}</span>
                      </>
                    )}
                    <span aria-hidden="true"> · </span>
                    <span>{t('保存在此设备')}</span>
                  </p>
                </>
              )}
            </div>
            <div className="setlist-detail-actions">
              <Button
                disabled={!activeScoreIds.length}
                title={!activeScoreIds.length ? t('此曲单暂无可在谱架打开的乐谱。') : undefined}
                onClick={() => openInStand(activeSetlist)}
              >
                <BookOpenText aria-hidden />
                <span>{t('在谱架中打开')}</span>
              </Button>
              <Button
                variant="outline"
                disabled={!activeScoreIds.length}
                title={!activeScoreIds.length ? t('此曲单暂无可连续播放的曲目。') : undefined}
                onClick={() => launchPlayback(activeSetlist, false)}
              >
                <Play aria-hidden />
                <span>{t('顺序播放')}</span>
              </Button>
              <Button
                variant="outline"
                disabled={!activeScoreIds.length}
                title={!activeScoreIds.length ? t('此曲单暂无可连续播放的曲目。') : undefined}
                onClick={() => launchPlayback(activeSetlist, true)}
              >
                <Shuffle aria-hidden />
                <span>{t('随机播放')}</span>
              </Button>
            </div>
          </div>

          {confirmDeleteId === activeSetlist.id && (
            <div className="setlist-confirm-delete" role="alert">
              <span>{t('确认删除曲单《{0}》？', activeSetlist.name)}</span>
              <div className="setlist-confirm-actions">
                <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(null)}>
                  {t('取消')}
                </Button>
                <Button variant="destructive" size="sm" onClick={() => confirmDelete(activeSetlist.id)}>
                  {t('删除曲单')}
                </Button>
              </div>
            </div>
          )}

          {activeSetlist.items.length > 0 ? (
            <ol className="setlist-program-list" aria-label={activeSetlist.name}>
              {activeSetlist.items.map((item, idx) => {
                const scoreId = item.kind === 'score' ? item.id : item.pieceId;
                const album = scoreId ? scoreAlbums.get(scoreId) : undefined;
                const coverIdx = scoreId ? albums.findIndex((a) => a.score === scoreId) : -1;
                const art = album
                  ? albumArt(album, scoreId)
                  : coverIdx >= 0
                    ? { id: coverIdx }
                    : { title: item.composer || 'Opuslin', subtitle: localizedItemTitle(item), scoreId };
                const rowTitle = localizedItemTitle(item);
                const duration = itemDurationSeconds(item);
                const composerLabel = item.composer
                  ? composerName(item.composer)
                  : item.kind === 'local'
                    ? t('本机唱片')
                    : '';
                return (
                  <li
                    key={item.kind + ':' + item.id}
                    className="setlist-program-row"
                    draggable
                    data-dragging={dragIndex === idx ? 'true' : undefined}
                    data-drop-target={dropIndex === idx && dragIndex !== idx ? 'true' : undefined}
                    onDragStart={(e) => {
                      setDragIndex(idx);
                      e.dataTransfer.effectAllowed = 'move';
                      try {
                        e.dataTransfer.setData('text/plain', String(idx));
                      } catch {
                        /* Some synthetic drag events omit dataTransfer setters. */
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dropIndex !== idx) setDropIndex(idx);
                    }}
                    onDragLeave={() => {
                      if (dropIndex === idx) setDropIndex(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const rawFrom = e.dataTransfer?.getData('text/plain');
                      const parsed = rawFrom ? Number(rawFrom) : NaN;
                      if (Number.isInteger(parsed) && parsed !== idx) {
                        useSetlists.getState().reorderItems(activeSetlist.id, parsed, idx);
                        setDragIndex(null);
                        setDropIndex(null);
                      } else {
                        handleDrop(idx);
                      }
                    }}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setDropIndex(null);
                    }}
                  >
                    <div className="setlist-row-main">
                      <span className="setlist-drag-handle" aria-hidden="true" title={t('拖拽排序')}>
                        <GripVertical size={16} />
                      </span>
                      <span className="setlist-row-index whitespace-nowrap">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="setlist-row-cover" aria-hidden="true">
                        <Jacket {...art} />
                      </span>
                      <Button variant="ghost" className="setlist-row-open" onClick={() => handleOpenRow(item)}>
                        <span className="setlist-row-copy">
                          <span className="setlist-row-title">{rowTitle}</span>
                          {composerLabel && <span className="setlist-row-sub">{composerLabel}</span>}
                        </span>
                      </Button>
                    </div>
                    <div className="setlist-row-right">
                      {duration > 0 && (
                        <span className="setlist-row-duration whitespace-nowrap">{clock(duration)}</span>
                      )}
                      <div className="setlist-row-controls">
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={idx === 0}
                          aria-label={t('上移《{0}》', rowTitle)}
                          title={t('上移')}
                          onClick={() => useSetlists.getState().moveItem(activeSetlist.id, idx, -1)}
                        >
                          <ChevronUp aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={idx === activeSetlist.items.length - 1}
                          aria-label={t('下移《{0}》', rowTitle)}
                          title={t('下移')}
                          onClick={() => useSetlists.getState().moveItem(activeSetlist.id, idx, 1)}
                        >
                          <ChevronDown aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="setlist-row-remove"
                          aria-label={t('从曲单移出《{0}》', rowTitle)}
                          title={t('移出曲单')}
                          onClick={() => useSetlists.getState().removeItem(activeSetlist.id, item.kind, item.id)}
                        >
                          <X aria-hidden />
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="setlists-empty" role="status">
              <p>{t('此曲单还没有曲目。')}</p>
            </div>
          )}

          <Button
            variant="ghost"
            className="setlist-add-dashed"
            aria-expanded={pickerOpen}
            onClick={() => setPickerOpen((v) => !v)}
          >
            <Plus aria-hidden />
            <span>{t('从我的音乐或曲库添加曲目')}</span>
          </Button>

          {pickerOpen && (
            <div className="setlist-picker">
              {availableWorks.length > 0 ? (
                <div className="setlist-picker-list">
                  {availableWorks.map((entry) => {
                    const included = activeSetlist.items.some(
                      (x) => x.kind === entry.item.kind && x.id === entry.item.id,
                    );
                    const entryTitle = localizedItemTitle(entry.item);
                    return (
                      <div key={entry.item.kind + ':' + entry.item.id} className="setlist-picker-item">
                        <div className="setlist-picker-meta">
                          <strong>{entryTitle}</strong>
                          {entry.subtitle && <small>{entry.subtitle}</small>}
                        </div>
                        <Button
                          size="sm"
                          variant={included ? 'secondary' : 'outline'}
                          onClick={() => {
                            const store = useSetlists.getState();
                            if (included) store.removeItem(activeSetlist.id, entry.item.kind, entry.item.id);
                            else store.addItem(activeSetlist.id, entry.item);
                          }}
                        >
                          {included ? <Check aria-hidden /> : <Plus aria-hidden />}
                          <span>{included ? t('已加入') : t('加入')}</span>
                        </Button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground m-0">
                  {t('暂无可添加的本机作品，可前往曲库浏览添加。')}
                </p>
              )}
              <div className="setlist-picker-foot">
                <Button asChild variant="outline" size="sm">
                  <a href="/browse">
                    {t('浏览曲库')}
                    <ArrowUpRight aria-hidden />
                  </a>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setPickerOpen(false)}>
                  {t('关闭')}
                </Button>
              </div>
            </div>
          )}
        </>
      ) : setlists.length > 0 ? (
        <div className="setlist-cards">
          {setlists.map((setlist) => {
            const scoreIds = setlistScoreIds(setlist);
            const mins = formatTotalMinutes(setlist.items);
            return (
              <article key={setlist.id} className="setlist-card">
                <div>
                  <div className="setlist-card-head">
                    <Button
                      variant="ghost"
                      className="setlist-card-title"
                      onClick={() => selectSetlist(setlist.id)}
                    >
                      {setlist.name}
                    </Button>
                  </div>
                  <div className="setlist-card-meta">
                    <span className="whitespace-nowrap">
                      {setlist.items.length === 1 ? t('1 首曲目') : t('{0} 首曲目', setlist.items.length)}
                    </span>
                    {mins && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="whitespace-nowrap">{mins}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="setlist-card-actions">
                  <Button
                    size="sm"
                    disabled={!scoreIds.length}
                    onClick={() => openInStand(setlist)}
                  >
                    <BookOpenText aria-hidden />
                    <span>{t('在谱架中打开')}</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!scoreIds.length}
                    onClick={() => launchPlayback(setlist, false)}
                  >
                    <Play aria-hidden />
                    <span>{t('顺序播放')}</span>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="setlists-empty" role="status">
          <p>{t('创建自定义曲单，按演奏顺序编排曲目并在谱架中连续翻阅。')}</p>
          <Button onClick={() => useSetlists.getState().setCreateOpen(true)}>
            <Plus aria-hidden />
            <span>{t('新建曲单')}</span>
          </Button>
        </div>
      )}
    </section>
  );
}
