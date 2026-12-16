// v23's frame motion (S21), copied with v23's own timings. Every helper here does nothing when the phone asks for
// reduced motion, when the app is set to still motion, or when the browser cannot animate (tests).
//  - the tapped box: v23 remembers the last tapped button for 1.5 s, so a screen can open from it (line 2621)
//  - the tap bounce: a tapped button shrinks to 94 % and back in 0.32 s (lines 374, 2622)
//  - buzz: a short vibration (line 1592)

export interface Box { top: number; left: number; right: number; bottom: number; width: number; height: number }

/** Motion is off: the phone's reduced-motion setting, or the app's own switch (data-motion="reduce"). */
export function motionOff(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  if (document.documentElement.dataset.motion === 'reduce') return true;
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The browser can run an animation on this element (jsdom cannot). */
export function canAnimate(el: Element | null | undefined): el is HTMLElement {
  return !!el && typeof (el as HTMLElement).animate === 'function' && !motionOff();
}

export function buzz(ms: number | number[] = 12): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(ms);
  } catch {
    /* no vibration on this phone */
  }
}

let lastTap: Box | null = null;
let lastTapAt = 0;

/** The box tapped in the last 1.5 s, if any (v23 tapRect, line 2624). */
export function tappedBox(): Box | null {
  return lastTap && Date.now() - lastTapAt < 1500 ? lastTap : null;
}

/** Forget the tapped box (tests). */
export function clearTappedBox(): void {
  lastTap = null;
}

// v23 bounces every tapped control except the menu, the big counters and the tasbih orb (line 2622).
const TAP = 'button, [role="button"], a[href], .tab, summary';
const NO_BOUNCE = '.home-bar, .menu-panel, .menu-tab, .tb-press, .counter-orb, .bigc, .deck-card';

let installed = false;

/** Listens once for taps: remembers the tapped box and gives it v23's bounce. */
export function installTapEffects(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener(
    'pointerdown',
    (e) => {
      const t = e.target as Element | null;
      const b = t && typeof t.closest === 'function' ? (t.closest(TAP) as HTMLElement | null) : null;
      if (!b) return;
      const r = b.getBoundingClientRect();
      lastTap = { top: r.top, left: r.left, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      lastTapAt = Date.now();
      if (motionOff() || b.closest(NO_BOUNCE)) return;
      b.classList.remove('tapfx');
      void b.offsetWidth;
      b.classList.add('tapfx');
    },
    { capture: true, passive: true },
  );
  document.addEventListener(
    'animationend',
    (e) => {
      if (e.animationName === 'tapfx') (e.target as Element).classList.remove('tapfx');
    },
    true,
  );
}
