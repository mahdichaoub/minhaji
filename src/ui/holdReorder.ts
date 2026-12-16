/**
 * Hold to reorder (step S22), v23's own engine (`reference/v23/index.html` 3121–3160, CSS 3406–3410):
 * hold a row 0.6 s without moving (a move of more than 8 px first is a scroll, so the hold stops),
 * the row shrinks a little while you hold, then lifts with a shadow and a buzz and follows the finger;
 * the rows it passes slide out of its way; the page scrolls by itself near the top or bottom;
 * letting go settles the row in 0.2 s, buzzes once more and saves the new order.
 * Works with touch (the page does not scroll while a row is lifted) and with a mouse.
 */
import { buzz, motionOff } from './frame';

export const HOLD_MS = 600;
const MOVE_PX = 8;

export interface HoldReorderOptions {
  /** The rows that can be held (each carries `data-row`). */
  rows: string;
  /** Called when a row lifts (for example to close an open list). */
  onLift?: (row: HTMLElement) => void;
  /**
   * Called on letting go, with the row's list, the new order of its rows' keys and the list's children in their new
   * order (for a list with headers, such as the zones of the day plan).
   */
  onDrop: (list: HTMLElement, keys: string[], children: Element[]) => void;
  /**
   * Which neighbour the lifted row may pass (v23 `canPass`); by default only other rows. The day plan's rows also pass
   * the zone headers, never the bedtime line nor above the first header.
   */
  canPass?: (sib: HTMLElement, down: boolean, list: HTMLElement) => boolean;
  /** A handle inside the row (v23 `.plg` ⠿): pressing it lifts the row at once, with no hold. */
  grip?: string;
}

interface Hold { el: HTMLElement; x: number; y: number; tm: number }
interface Drag {
  el: HTMLElement; list: HTMLElement; start: Element[];
  py: number; y0: number; moved: boolean; grab: number; ty: number; sc: HTMLElement;
}

function scrollerOf(el: HTMLElement): HTMLElement {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === 'auto' || o === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
}

/** Installs the engine on `root`; returns the function that removes it. */
export function installHoldReorder(root: HTMLElement, o: HoldReorderOptions): () => void {
  let H: Hold | null = null;
  let G: Drag | null = null;
  let raf = 0;
  let quietUntil = 0;
  const rowOf = (t: EventTarget | null): HTMLElement | null => {
    const el = t instanceof Element ? t.closest<HTMLElement>(o.rows) : null;
    return el && root.contains(el) ? el : null;
  };
  const isRow = (n: Element | null): n is HTMLElement => !!n && n instanceof HTMLElement && n.matches(o.rows);
  const passes = (n: Element | null, down: boolean, list: HTMLElement): n is HTMLElement =>
    !!n && n instanceof HTMLElement && (o.canPass ? o.canPass(n, down, list) : isRow(n));

  const cancelHold = () => {
    if (!H) return;
    clearTimeout(H.tm);
    H.el.classList.remove('is-holding');
    H = null;
  };

  const fixTy = () => {
    const g = G!;
    g.el.style.transform = 'none';
    const nat = g.el.getBoundingClientRect().top;
    g.ty = g.py - g.grab - nat;
    g.el.style.transform = `translateY(${g.ty}px) scale(1.02)`;
  };
  const flip = (sib: HTMLElement, fn: () => void) => {
    const a = sib.getBoundingClientRect().top;
    fn();
    const b = sib.getBoundingClientRect().top;
    if (motionOff() || a === b) return;
    sib.style.transition = 'none';
    sib.style.transform = `translateY(${a - b}px)`;
    void sib.offsetWidth;
    sib.style.transition = 'transform .2s cubic-bezier(.2,.8,.2,1)';
    sib.style.transform = '';
  };
  const place = () => {
    const g = G!;
    const r = g.el.getBoundingClientRect();
    const nat = r.top - g.ty;
    g.ty = g.py - g.grab - nat;
    g.el.style.transform = `translateY(${g.ty}px) scale(1.02)`;
    for (let k = 0; k < 20; k++) {
      const nx = g.el.nextElementSibling;
      const pv = g.el.previousElementSibling;
      if (passes(nx, true, g.list)) {
        const q = nx.getBoundingClientRect();
        if (g.py > q.top + q.height / 2) { flip(nx, () => g.list.insertBefore(nx, g.el)); fixTy(); continue; }
      }
      if (passes(pv, false, g.list)) {
        const q = pv.getBoundingClientRect();
        if (g.py < q.top + q.height / 2) { flip(pv, () => g.list.insertBefore(g.el, pv)); fixTy(); continue; }
      }
      break;
    }
  };
  const tick = () => {
    if (!G) return;
    const sc = G.sc;
    // The page scrolls by itself only once the finger has moved the lifted row: a row lifted near the bottom
    // of a small screen and let go where it is stays where it is.
    if (!G.moved) { raf = requestAnimationFrame(tick); return; }
    const top = sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top;
    const bottom = sc === document.scrollingElement ? window.innerHeight : sc.getBoundingClientRect().bottom;
    const e = 56;
    let v = 0;
    if (G.py < top + e) v = -Math.ceil((top + e - G.py) / 6);
    else if (G.py > bottom - e - 90) v = Math.ceil((G.py - (bottom - e - 90)) / 6);
    if (v) {
      const b = sc.scrollTop;
      sc.scrollTop += v;
      if (sc.scrollTop !== b) place();
    }
    raf = requestAnimationFrame(tick);
  };

  const lift = () => {
    if (!H) return;
    const el = H.el;
    clearTimeout(H.tm);
    el.classList.remove('is-holding');
    const list = el.parentElement!;
    const r = el.getBoundingClientRect();
    G = { el, list, start: [...list.children], py: H.y, y0: H.y, moved: false, grab: H.y - r.top, ty: 0, sc: scrollerOf(el) };
    H = null;
    el.classList.add('is-lifted');
    document.body.classList.add('is-dragging');
    buzz(25);
    o.onLift?.(el);
    tick();
  };
  const moveTo = (y: number) => { if (G) { G.py = y; if (Math.abs(y - G.y0) > MOVE_PX) G.moved = true; place(); } };
  const drop = () => {
    const g = G;
    if (!g) return;
    cancelAnimationFrame(raf);
    G = null;
    quietUntil = Date.now() + 450;
    const children = [...g.list.children];
    const keys = children.filter(isRow).map((c) => c.dataset['row'] ?? '').filter(Boolean);
    const moved = children.some((c, i) => c !== g.start[i]);
    // Put the rows back as the screen drew them, then let the screen draw the new order.
    for (const c of g.start) g.list.appendChild(c);
    if (moved) o.onDrop(g.list, keys, children);
    const el = g.el;
    fixTyAfter(el, g);
    setTimeout(() => {
      el.classList.remove('is-lifted');
      el.style.transition = '';
      document.body.classList.remove('is-dragging');
    }, 210);
    buzz(15);
  };
  // After the new order is drawn, the row glides from where the finger left it into its place.
  const fixTyAfter = (el: HTMLElement, g: Drag) => {
    el.style.transform = 'none';
    const nat = el.getBoundingClientRect().top;
    const from = g.py - g.grab - nat;
    el.style.transition = 'none';
    el.style.transform = `translateY(${from}px) scale(1.02)`;
    void el.offsetWidth;
    el.style.transition = motionOff() ? 'none' : 'transform .2s cubic-bezier(.2,.8,.2,1)';
    el.style.transform = '';
  };

  const down = (e: PointerEvent) => {
    if (e.button > 0 || G) return;
    const t = e.target;
    const el = rowOf(t);
    if (!el || (t instanceof Element && t.closest('input,select,textarea'))) return;
    cancelHold();
    if (o.grip && t instanceof Element && t.closest(o.grip)) {
      e.preventDefault();
      H = { el, x: e.clientX, y: e.clientY, tm: 0 };
      lift();
      return;
    }
    el.classList.add('is-holding');
    H = { el, x: e.clientX, y: e.clientY, tm: window.setTimeout(lift, HOLD_MS) };
  };
  const move = (e: PointerEvent) => {
    if (G) { moveTo(e.clientY); return; }
    if (H) {
      if (Math.abs(e.clientX - H.x) > MOVE_PX || Math.abs(e.clientY - H.y) > MOVE_PX) cancelHold();
      else H.y = e.clientY;
    }
  };
  const up = () => { if (G) drop(); else cancelHold(); };
  const touchMove = (e: TouchEvent) => {
    if (!G) return;
    e.preventDefault();
    e.stopPropagation();
    const y = e.touches[0]?.clientY;
    if (y != null) moveTo(y);
  };
  const touchEnd = () => { if (G) drop(); };
  const click = (e: MouseEvent) => {
    if (Date.now() < quietUntil) { e.preventDefault(); e.stopImmediatePropagation(); }
  };
  const menu = (e: Event) => { if (G || H || rowOf(e.target)) e.preventDefault(); };
  const select = (e: Event) => { if (G || H) e.preventDefault(); };

  const cap = { capture: true } as const;
  document.addEventListener('pointerdown', down, cap);
  document.addEventListener('pointermove', move, cap);
  document.addEventListener('pointerup', up, cap);
  document.addEventListener('pointercancel', up, cap);
  window.addEventListener('touchmove', touchMove, { passive: false, capture: true });
  window.addEventListener('touchend', touchEnd, cap);
  document.addEventListener('click', click, cap);
  document.addEventListener('contextmenu', menu, cap);
  document.addEventListener('selectstart', select, cap);
  return () => {
    cancelHold();
    if (G) { cancelAnimationFrame(raf); document.body.classList.remove('is-dragging'); G = null; }
    document.removeEventListener('pointerdown', down, cap);
    document.removeEventListener('pointermove', move, cap);
    document.removeEventListener('pointerup', up, cap);
    document.removeEventListener('pointercancel', up, cap);
    window.removeEventListener('touchmove', touchMove, cap);
    window.removeEventListener('touchend', touchEnd, cap);
    document.removeEventListener('click', click, cap);
    document.removeEventListener('contextmenu', menu, cap);
    document.removeEventListener('selectstart', select, cap);
  };
}
