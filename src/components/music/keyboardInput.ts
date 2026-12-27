import { createKeyboardSound } from '../../engine/keyboardSound';

type Key = HTMLButtonElement;
type Owner = number | string;

export function bindKeyboard(
  root: HTMLElement,
  onPressChange?: (pitch: number, pressed: boolean) => void,
) {
  const keys = [...root.querySelectorAll<Key>('[data-pitch]')];
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const strike = createKeyboardSound(options.signal);
  const pointers = new Map<number, { x: number; y: number; step: number }>();
  const owners = new Map<Owner, Key>();
  const voices = new Map<Key, () => void>();

  function play(owner: Owner, key?: Key, delay = 0) {
    const old = owners.get(owner);
    if (old === key) return;
    owners.delete(owner);
    // Fingers can meet on the same key, then leave it independently.
    if (old && ![...owners.values()].includes(old)) {
      voices.get(old)?.();
      voices.delete(old);
      delete old.dataset.pressed;
      onPressChange?.(Number(old.dataset.pitch), false);
    }
    if (!key) return;
    owners.set(owner, key);
    if (voices.has(key)) return;
    key.dataset.pressed = 'true';
    onPressChange?.(Number(key.dataset.pitch), true);
    voices.set(key, strike(Number(key.dataset.pitch), delay));
  }

  function keyAt(target: EventTarget | null) {
    return target instanceof HTMLButtonElement && target.parentElement === root
      ? target
      : undefined;
  }

  root.addEventListener(
    'pointerdown',
    (e) => {
      const key = keyAt(e.target);
      if (!key || e.button !== 0) return;
      e.preventDefault();
      root.setPointerCapture(e.pointerId);
      const step = root.querySelector<Key>('.white')!.getBoundingClientRect().width / 3;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, step });
      play(e.pointerId, key);
    },
    options,
  );

  root.addEventListener(
    'pointermove',
    (e) => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      // Touch capture fixes event.target to the original surface. Hit-test the
      // actual path to respect black-key overlap, even on a sparse, fast swipe.
      const path: (Key | undefined)[] = [];
      let key = owners.get(e.pointerId);
      const samples = e.getCoalescedEvents?.();
      for (const point of samples?.length ? samples : [e]) {
        const dx = point.clientX - last.x,
          dy = point.clientY - last.y;
        const hit = keyAt(document.elementFromPoint(point.clientX, point.clientY));
        // Exiting or re-entering the instrument must not strum unrelated keys.
        if (key && hit && hit !== key) {
          const steps = Math.min(160, Math.ceil(Math.abs(dx) / last.step));
          for (let i = 1; i < steps; i++) {
            const next = keyAt(
              document.elementFromPoint(last.x + (dx * i) / steps, last.y + (dy * i) / steps),
            );
            if (next !== key) path.push(next);
            key = next;
          }
        }
        if (hit !== key) path.push(hit);
        key = hit;
        last.x = point.clientX;
        last.y = point.clientY;
      }
      // Separate attacks delivered in the same event without building up latency.
      path.forEach((next, i) => {
        play(e.pointerId, next, i * Math.min(0.007, 0.035 / path.length));
      });
    },
    options,
  );

  function lift(e: PointerEvent) {
    if (e.type === 'lostpointercapture' && e.target !== root) return;
    if (pointers.delete(e.pointerId)) play(e.pointerId);
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    root.addEventListener(event, lift, options);
  }

  // One tab stop for the whole instrument. Space and Enter hold the key,
  // while assistive technology can also activate a button directly.
  root.addEventListener(
    'keydown',
    (e) => {
      const key = keyAt(e.target);
      if (!key || e.altKey || e.ctrlKey || e.metaKey) return;
      const index = keys.indexOf(key);
      const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: keys.length - 1 };
      if (Object.hasOwn(target, e.key)) {
        e.preventDefault();
        const next = keys[target[e.key as keyof typeof target]];
        if (next) {
          key.tabIndex = -1;
          next.tabIndex = 0;
          next.focus({ preventScroll: true });
        }
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) play(e.key, key);
      }
    },
    options,
  );
  root.addEventListener('keyup', (e) => play(e.key), options);
  root.addEventListener(
    'focusout',
    () => {
      play(' ');
      play('Enter');
    },
    options,
  );
  root.addEventListener(
    'click',
    (e) => {
      if (e.detail !== 0) return;
      play('click', keyAt(e.target));
      play('click');
    },
    options,
  );

  function silence() {
    pointers.clear();
    for (const owner of owners.keys()) play(owner);
  }
  window.addEventListener('blur', silence, options);
  window.addEventListener('pagehide', silence, options);
  document.addEventListener('visibilitychange', silence, options);
  return () => {
    controller.abort();
    silence();
  };
}
