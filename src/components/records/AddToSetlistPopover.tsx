import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Plus, X } from 'lucide-react';
import { t } from '../../i18n';
import { useSetlists, type SetlistItemRef } from '../../store/setlists';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import './setlists.css';

export default function AddToSetlistPopover({
  item,
  onClose,
}: {
  item: SetlistItemRef;
  onClose: () => void;
}) {
  const setlists = useSetlists((s) => s.setlists);
  const storageError = useSetlists((s) => s.storageError);
  const [newName, setNewName] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (!setlists.length) inputRef.current?.focus();
  }, [setlists.length]);

  function toggleMembership(setlistId: string, included: boolean) {
    const store = useSetlists.getState();
    if (included) store.removeItem(setlistId, item.kind, item.id);
    else store.addItem(setlistId, item);
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const created = useSetlists.getState().createSetlist(trimmed, [item]);
    if (created) {
      setNewName('');
    }
  }

  return (
    <div
      ref={panelRef}
      className="setlist-popover"
      role="dialog"
      aria-label={t('添加至曲单')}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="setlist-popover-head">
        <strong>{t('添加至曲单')}</strong>
        <Button variant="ghost" size="icon" className="setlist-popover-close" aria-label={t('关闭')} onClick={onClose}>
          <X aria-hidden />
        </Button>
      </div>
      {storageError && (
        <Alert variant="destructive" className="setlist-popover-alert">
          <AlertCircle aria-hidden />
          <AlertDescription>{t('无法保存曲单，请检查浏览器存储空间或隐私模式设置。')}</AlertDescription>
        </Alert>
      )}
      {setlists.length > 0 && (
        <div className="setlist-popover-list" role="group" aria-label={t('曲单')}>
          {setlists.map((setlist) => {
            const included = setlist.items.some((x) => x.kind === item.kind && x.id === item.id);
            return (
              <Button
                key={setlist.id}
                variant="ghost"
                className="setlist-popover-option"
                aria-pressed={included}
                onClick={() => toggleMembership(setlist.id, included)}
              >
                <span className="setlist-popover-check" data-checked={included ? 'true' : undefined} aria-hidden="true">
                  {included && <Check />}
                </span>
                <span className="setlist-popover-name">{setlist.name}</span>
                <span className="setlist-popover-count whitespace-nowrap">{setlist.items.length}</span>
              </Button>
            );
          })}
        </div>
      )}
      <form className="setlist-popover-form" onSubmit={handleCreate}>
        <Input
          ref={inputRef}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={t('输入曲单名称，例如：春季音乐会')}
          aria-label={t('曲单名称')}
          maxLength={80}
        />
        <Button type="submit" size="sm" disabled={!newName.trim()}>
          <Plus aria-hidden />
          <span>{t('新建并加入')}</span>
        </Button>
      </form>
    </div>
  );
}
