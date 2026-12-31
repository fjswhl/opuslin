import { useEffect, useRef } from 'react';
import { create } from 'zustand';

export const SINGLE_KEY_SHORTCUTS_STORAGE_KEY = 'opuslin.singleKeyShortcutsEnabled';

const SELECTOR =
  'button,a[href],input,textarea,select,summary,audio,video,[contenteditable]:not([contenteditable="false"]),' +
  'button link checkbox switch radio slider tab menuitem menuitemcheckbox menuitemradio option listbox combobox textbox searchbox spinbutton treeitem'
    .split(' ')
    .map((r) => `[role="${r}"]`)
    .join(',');

export function isInteractiveEventTarget(target: EventTarget | null | undefined): boolean {
  const el =
    typeof Element < 'u' && target
      ? target instanceof Element
        ? target
        : (target as Node).parentElement
      : null;
  return Boolean(el?.closest(SELECTOR));
}

function readPref(): boolean {
  try {
    return localStorage.getItem(SINGLE_KEY_SHORTCUTS_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

export const useSingleKeyShortcutsEnabled = create<boolean>(() => readPref());
export const getSingleKeyShortcutsEnabled = useSingleKeyShortcutsEnabled.getState;

export function setSingleKeyShortcutsEnabled(next: boolean): void {
  try {
    localStorage.setItem(SINGLE_KEY_SHORTCUTS_STORAGE_KEY, String(next));
  } catch {
    /* Private browsing */
  }
  useSingleKeyShortcutsEnabled.setState(next, true);
}

export function syncSingleKeyShortcutsFromStorage(): void {
  useSingleKeyShortcutsEnabled.setState(readPref(), true);
}

if (typeof addEventListener === 'function') {
  addEventListener('storage', (e) => {
    if (e.key === null || e.key === SINGLE_KEY_SHORTCUTS_STORAGE_KEY)
      syncSingleKeyShortcutsFromStorage();
  });
}

export function useSpaceShortcut(
  onTrigger: (event: KeyboardEvent) => void,
  options?: { enabled?: boolean | (() => boolean) },
): void {
  const on = useSingleKeyShortcutsEnabled();
  const ref = useRef({ onTrigger, enabled: options?.enabled });
  ref.current = { onTrigger, enabled: options?.enabled };
  const off = options?.enabled === false;

  useEffect(() => {
    if (!on || off) return;
    const h = (e: KeyboardEvent) => {
      if (
        e.code !== 'Space' ||
        e.defaultPrevented ||
        e.repeat ||
        e.isComposing ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.shiftKey ||
        isInteractiveEventTarget(e.target)
      )
        return;
      const en = ref.current.enabled;
      if (en !== undefined && !(typeof en === 'function' ? en() : en)) return;
      e.preventDefault();
      ref.current.onTrigger(e);
    };
    addEventListener('keydown', h);
    return () => removeEventListener('keydown', h);
  }, [on, off]);
}
