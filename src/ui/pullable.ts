// v23 `pullable` (reference/v23/index.html 2711–2727): stretch at the edges, Android 12 style, and pull on to the
// next main page. A sideways drag that starts at the end of a deck (or anywhere there is nothing to scroll sideways)
// stretches what is under the finger a little (at most 11 %, easing off), from the side it is pulled from; let go
// and it springs back in 0.5 s. On a main page, a deck pulled past its end shows the next page's name once the
// pull passes 70 px, and moves to that page when let go past 140 px.
import { useEffect, useRef, type RefObject } from 'react';
import { motionOff } from './frame';

/** v23 shows the next page's name past this pull. */
export const PULL_HINT_PX = 70;
/** v23 moves to the next page when let go past this pull. */
export const PULL_GO_PX = 140;

/** Drags that belong to something else: the menu's edge and panel, sheets, sliders, a held row. */
const NO_PULL = '.edge-swipe, .menu-layer, .menu-tab, .sheet-layer, input[type="range"], .is-holding, .grip';

/** The nearest parent between `t` and `stop` that scrolls sideways (v23 hScroller). */
export function hScroller(t: Element | null, stop: Element): HTMLElement | null {
  for (let n = t; n && n !== stop && n.nodeType === 1; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 2) {
      const ox = getComputedStyle(n).overflowX;
      if (ox === 'auto' || ox === 'scroll') return n as HTMLElement;
    }
  }
  return null;
}

/** How much the stretch grows for a pull of `dx` px (v23: .11*(1-e^(-|dx|/240))). */
export const stretchOf = (dx: number): number => 0.11 * (1 - Math.exp(-Math.abs(dx) / 240));

/**
 * Wires v23's edge stretch on `ref`. `next(dir)` names the page a pull leads to (dir 1: finger moving right, -1:
 * left), or null; `onPull(dir)` moves there. Without them, the edges only stretch (v23's full views).
 */
export function usePullable(
  ref: RefObject<HTMLElement | null>,
  next: ((dir: 1 | -1) => string | null) | null,
  onPull: ((dir: 1 | -1) => void) | null,
): void {
  // the latest callbacks, so a re-render in the middle of a pull does not drop it
  const cb = useRef({ next, onPull });
  cb.current = { next, onPull };
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let x0: number | null = null, y0 = 0, dx = 0, act = false, dir: 1 | -1 = 1;
    let tg: HTMLElement = root, sc: HTMLElement | null = null, eS = true, eE = true, nav = false;
    let hint: HTMLElement | null = null;
    const edge = (): [boolean, boolean] => {
      if (!sc) return [true, true];
      const max = sc.scrollWidth - sc.clientWidth, x = Math.abs(sc.scrollLeft);
      return [x <= 2, x >= max - 2];
    };
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1) { x0 = null; return; }
      // the menu's own edge, open layers and sliders keep their drags
      if ((e.target as Element | null)?.closest?.(NO_PULL)) { x0 = null; return; }
      x0 = e.touches[0]!.clientX; y0 = e.touches[0]!.clientY; dx = 0; act = false;
      sc = hScroller(e.target as Element, root); tg = sc ?? root; [eS, eE] = edge();
    };
    const move = (e: TouchEvent) => {
      if (x0 == null) return;
      const mx = e.touches[0]!.clientX - x0, my = e.touches[0]!.clientY - y0;
      if (!act) {
        if (Math.abs(mx) < 10) return;
        if (Math.abs(my) > Math.abs(mx)) { x0 = null; return; }
        const [s2, e2] = edge();
        if (mx > 0 && !(e2 && eE)) { x0 = null; return; }
        if (mx < 0 && !(s2 && eS)) { x0 = null; return; }
        act = true; dir = mx > 0 ? 1 : -1; x0 += mx > 0 ? 10 : -10;
        const { next, onPull } = cb.current;
        nav = !!onPull && !!next && !!sc && sc.classList.contains('deck-track');
        if (nav) {
          const t = next!(dir);
          if (!t) nav = false;
          else {
            hint = document.createElement('div');
            hint.className = 'pullh';
            hint.setAttribute('aria-hidden', 'true');
            hint.textContent = dir > 0 ? `‹ ${t}` : `${t} ›`;
            hint.style[dir > 0 ? 'left' : 'right'] = '14px';
            document.body.appendChild(hint);
          }
        }
      }
      dx = e.touches[0]!.clientX - x0;
      if (dir * dx < 0) dx = 0;
      if (hint) hint.classList.toggle('on', Math.abs(dx) > PULL_HINT_PX);
      if (!motionOff()) {
        tg.style.transition = 'none';
        tg.style.transformOrigin = dir > 0 ? 'left center' : 'right center';
        tg.style.transform = `scaleX(${(1 + stretchOf(dx)).toFixed(4)})`;
      }
    };
    const end = () => {
      if (act) {
        tg.style.transition = 'transform .5s cubic-bezier(.2,.9,.25,1.2)';
        tg.style.transform = '';
        if (nav && Math.abs(dx) > PULL_GO_PX) cb.current.onPull?.(dir);
        const t2 = tg;
        setTimeout(() => { t2.style.transition = ''; }, 520);
      }
      if (hint) { const h2 = hint; h2.classList.remove('on'); setTimeout(() => h2.remove(), 250); hint = null; }
      x0 = null; act = false;
    };
    root.addEventListener('touchstart', start, { passive: true });
    root.addEventListener('touchmove', move, { passive: true });
    root.addEventListener('touchend', end, { passive: true });
    root.addEventListener('touchcancel', end, { passive: true });
    return () => {
      root.removeEventListener('touchstart', start);
      root.removeEventListener('touchmove', move);
      root.removeEventListener('touchend', end);
      root.removeEventListener('touchcancel', end);
      hint?.remove();
    };
  }, [ref]);
}
