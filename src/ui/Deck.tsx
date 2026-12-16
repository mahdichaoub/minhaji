// A horizontal deck of cards, as v23's `deckify` decks (reference/v23/index.html 2640–2700, CSS 170–182, 3179–3193):
//  - swipe sideways to move; while the deck moves, the side cards shrink (to 92 %) and fade (to 50 %) by their
//    distance from the middle (v23 `deckFx`);
//  - under it, v23's dots: a saffron glowing pill for the current card, at most 7 dots, the end ones smaller when
//    there are more cards (v23 `deckNav`); no arrow buttons. The dots strip is one control: tap a dot to go to
//    its card, or use the arrow keys (← next, → back, as v23's keys in a right-to-left page);
//  - a "flip" deck (today's task cards) does not slide: a swipe left, right, up or down turns the card in 3D,
//    the old card tilts back and rises away while the next rolls in from below (v23 `deckFlip`, `flipSwipe`);
//    it can carry v23's saffron «القائمة» pill that goes back to the first card.
// Only decks move sideways; a card's own list scrolls down (R15). Nothing moves with reduced motion (R17).
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { canAnimate, motionOff } from './frame';
import { Icon } from './icons';

export const MAX_DOTS = 7;
/** v23 deckFlip: 0.55 s with cubic-bezier(0.22,1,0.36,1). */
export const DECK_FLIP_MS = 550;
/** v23 done turn: 0.76 s in all, the old card turning away in the first half (index.html 2659–2662). */
export const DECK_TURN_MS = 760;

/** v23 deckSwap: when a deck's content is swapped (another time, another settings tab, another library shelf) the
 * cards rise 10 px and grow from 97 % as they fade in, 0.38 s (index.html 2636). */
/** v23's nudge when a flip deck is asked past its end (2653). */
export const DECK_END_MS = 280;
export const DECK_SWAP_MS = 380;
export function deckSwap(el: Element | null | undefined): void {
  const t = (el?.matches('.deck-track') ? el : el?.querySelector('.deck-track')) as HTMLElement | null | undefined;
  if (!t || motionOff() || typeof t.animate !== 'function') return;
  t.animate([{ opacity: 0, transform: 'translateY(10px) scale(.97)' }, { opacity: 1, transform: 'none' }],
    { duration: DECK_SWAP_MS, easing: 'cubic-bezier(.16,1,.3,1)' });
}
/** Plays deckSwap on the deck found by `get` each time `key` changes while `on` (never on the first show). */
export function useDeckSwap(get: () => Element | null | undefined, key: string, on = true): void {
  const last = useRef(key);
  useLayoutEffect(() => {
    if (last.current === key) return;
    last.current = key;
    if (on) deckSwap(get());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

export interface DeckProps {
  /** what the deck holds, said by screen readers, e.g. «ورد اليوم» */
  label: string;
  cards: ReactNode[];
  /** controlled index (optional) */
  index?: number;
  onIndexChange?: (i: number) => void;
  /** start on this card when not controlled */
  initialIndex?: number;
  /** jump to a new card without sliding or turning (the done turn turns the cards itself) */
  instant?: boolean;
  /** v23's task deck: no sliding; swipes and dots turn the card in 3D */
  flip?: boolean;
  /** v23 done turn (`deckFlip(d,to,true)`): the next change turns the card round its side, the old one away in
   * 0.38 s while the new one waits edge-on, then turns in, 0.76 s in all */
  turn?: boolean;
  /** v23's «القائمة» pill: goes back to this card; hidden on it */
  menuTo?: number;
}

/** The dots shown for `n` cards around `i` (v23 deckNav: a window of 7, the end ones small when cut). */
export function dotWindow(n: number, i: number): { j: number; small: boolean }[] {
  let a = 0, z = n;
  if (n > MAX_DOTS) { a = Math.max(0, Math.min(n - MAX_DOTS, i - 3)); z = a + MAX_DOTS; }
  const out: { j: number; small: boolean }[] = [];
  for (let j = a; j < z; j++) out.push({ j, small: n > MAX_DOTS && ((j === a && a > 0) || (j === z - 1 && z < n)) });
  return out;
}

export function Deck({ label, cards, index, onIndexChange, initialIndex = 0, instant = false, flip = false, turn = false, menuTo }: DeckProps) {
  const n = cards.length;
  const [own, setOwn] = useState(() => clamp(initialIndex, n));
  const current = clamp(index ?? own, n);
  const track = useRef<HTMLDivElement>(null);
  const fromScroll = useRef(false);
  const shown = useRef(current);
  // While the deck moves itself to a card, its own scroll events must not pick another card
  // (a tab change, a chip or a flip would otherwise land one card off).
  const moving = useRef(false);
  const movingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(movingTimer.current), []);

  const go = useCallback(
    (i: number) => {
      const next = clamp(i, n);
      // v23 deckFlip (2653): asked past the first or last card, the card nudges up 8 px and back in 0.28 s.
      if (flip && next === current && Math.round(i) !== current) {
        const el = track.current?.children[current];
        if (canAnimate(el)) el.animate([{ transform: 'none' }, { transform: 'translateY(-8px)' }, { transform: 'none' }], { duration: DECK_END_MS, easing: 'cubic-bezier(.2,.8,.2,1)' });
        return;
      }
      setOwn(next);
      onIndexChange?.(next);
    },
    [n, onIndexChange, flip, current],
  );

  // v23 deckFx: side cards shrink and fade by their distance from the middle.
  const fx = useCallback(() => {
    const box = track.current;
    if (!box) return;
    const still = motionOff();
    const b = box.getBoundingClientRect();
    const cx = b.left + b.width / 2, w = b.width || 1;
    for (const c of Array.from(box.children) as HTMLElement[]) {
      if (still) { c.style.transform = ''; c.style.opacity = ''; continue; }
      const r = c.getBoundingClientRect();
      const k = Math.min(1, Math.abs(r.left + r.width / 2 - cx) / w);
      if (k < 0.004) { c.style.transform = ''; c.style.opacity = ''; }
      else { c.style.transform = `scale(${(1 - 0.08 * k).toFixed(3)})`; c.style.opacity = (1 - 0.5 * k).toFixed(3); }
    }
  }, []);

  // Bring the current card into view when it changes from a dot, a key or a button (not from the finger).
  useLayoutEffect(() => {
    const from = shown.current;
    shown.current = current;
    if (fromScroll.current) {
      fromScroll.current = false;
      return;
    }
    // Only the track moves sideways: the page around the deck is never scrolled (Home's first view stays at the top, R12).
    const box = track.current;
    const el = box?.children[current] as HTMLElement | undefined;
    if (!box || !el) return;
    const still = instant || motionOff();
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    const left = r.left + r.width / 2 - (b.left + b.width / 2);
    if (flip && from !== current && !still && typeof el.animate === 'function') {
      if (turn) turnSide(box, from, current);
      else turn3d(box, from, current);
      return;
    }
    if (Math.abs(left) > 1 && typeof box.scrollTo === 'function') {
      moving.current = true;
      clearTimeout(movingTimer.current);
      movingTimer.current = setTimeout(() => { moving.current = false; fx(); }, still || flip ? 150 : 700);
      // An absolute target, not a relative step: with «scroll-snap-stop: always» a relative step
      // stops at the next card, so a jump of several cards (a chip, a tab) would land on card 2.
      box.scrollTo({ left: box.scrollLeft + left, behavior: still || flip ? 'auto' : 'smooth' });
    }
    fx();
  }, [current]);

  // v23 flipSwipe: on a flip deck, a swipe sideways or up/down turns the card.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const scrollsInside = (t: EventTarget | null): boolean => {
    for (let e = t instanceof HTMLElement ? t : null; e && e !== track.current; e = e.parentElement) {
      if (e.scrollHeight > e.clientHeight + 2) {
        const oy = getComputedStyle(e).overflowY;
        if (oy === 'auto' || oy === 'scroll') return true;
      }
    }
    return false;
  };
  const flipHandlers = flip ? {
    onTouchStart: (e: React.TouchEvent) => {
      e.stopPropagation();
      const t = e.touches[0];
      touch.current = e.touches.length === 1 && t ? { x: t.clientX, y: t.clientY } : null;
    },
    onTouchMove: (e: React.TouchEvent) => e.stopPropagation(),
    onTouchEnd: (e: React.TouchEvent) => {
      e.stopPropagation();
      const s = touch.current, c = e.changedTouches[0];
      touch.current = null;
      if (!s || !c) return;
      const dx = c.clientX - s.x, dy = c.clientY - s.y;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) go(current + (dx > 0 ? 1 : -1));
      else if (Math.abs(dy) > 55 && Math.abs(dy) > Math.abs(dx) * 1.4 && !scrollsInside(e.target)) go(current + (dy < 0 ? 1 : -1));
    },
  } : {};

  // After a swipe settles, the card nearest the middle becomes the current one.
  const raf = useRef(0);
  const onScroll = () => {
    if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = 0; fx(); });
    const box = track.current;
    if (!box || moving.current || flip) return;
    const mid = box.getBoundingClientRect().left + box.clientWidth / 2;
    let best = current, dist = Infinity;
    Array.from(box.children).forEach((c, i) => {
      const r = (c as HTMLElement).getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - mid);
      if (d < dist) { dist = d; best = i; }
    });
    if (best !== current) {
      fromScroll.current = true;
      go(best);
    }
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // The dots strip: one control (a 48 px tall strip), a tap picks the nearest dot; arrow keys move.
  const dots = dotWindow(n, current);
  const onDots = (e: MouseEvent<HTMLDivElement>) => {
    const ds = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[data-j]'));
    let best = current, dist = Infinity;
    for (const d of ds) {
      const r = d.getBoundingClientRect();
      const k = Math.abs(r.left + r.width / 2 - e.clientX);
      if (k < dist) { dist = k; best = Number(d.dataset['j']); }
    }
    if (best !== current) go(best);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? current + 1
      : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? current - 1
        : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (to == null) return;
    e.preventDefault();
    go(to);
  };

  return (
    <section className={`deck${flip ? ' is-flip' : ''}${turn ? ' is-turning' : ''}`} aria-roledescription="مجموعة بطاقات" aria-label={label}>
      <div className="deck-track" ref={track} onScroll={onScroll} {...flipHandlers}>
        {cards.map((card, i) => (
          <div
            key={i}
            className={`deck-card ${i === current ? 'is-current' : 'is-side'}`}
            role="group"
            aria-roledescription="بطاقة"
            aria-label={`${i + 1} من ${n}`}
            aria-hidden={i === current ? undefined : true}
            inert={i === current ? undefined : true}
          >
            {card}
          </div>
        ))}
      </div>
      {n > 1 && (
        <nav className="deck-nav" aria-label={`التنقّل في ${label}`}>
          <div
            className="deck-dots"
            role="slider"
            tabIndex={0}
            aria-label={`البطاقة ${current + 1} من ${n}`}
            aria-valuemin={1}
            aria-valuemax={n}
            aria-valuenow={current + 1}
            aria-valuetext={`البطاقة ${current + 1} من ${n}`}
            data-testid="deck-dots"
            onClick={onDots}
            onKeyDown={onKey}
          >
            {dots.map(({ j, small }) => (
              <span key={j} data-j={j} className={`deck-dot${j === current ? ' on' : ''}${small ? ' sm' : ''}`}><i /></span>
            ))}
          </div>
          {menuTo != null && current > menuTo && (
            <button type="button" className="deck-menu" aria-label="العودة إلى قائمة المهام" onClick={() => go(menuTo)}>
              <Icon name="menu" size={18} /><span>القائمة</span>
            </button>
          )}
        </nav>
      )}
    </section>
  );
}

/**
 * v23 deckFlip: a copy of the old card tilts back and rises away (0.55 s) while the new card, already in place,
 * rolls in from below; going back runs the other way.
 */
function turn3d(box: HTMLElement, from: number, to: number) {
  const oc = box.children[from] as HTMLElement | undefined;
  const nc = box.children[to] as HTMLElement | undefined;
  if (!oc || !nc) return;
  const { g, ghost, dr } = ghostOf(box, oc);
  // jump to the new card at once
  const nr = nc.getBoundingClientRect();
  box.scrollLeft += nr.left + nr.width / 2 - (dr.left + dr.width / 2);
  nc.style.transform = '';
  nc.style.opacity = '';
  const fw = to > from, E = 'cubic-bezier(0.22,1,0.36,1)', P = 'perspective(1200px) ';
  g.style.transformOrigin = fw ? '50% 0%' : '50% 100%';
  nc.style.transformOrigin = fw ? '50% 100%' : '50% 0%';
  g.animate([
    { transform: `${P}translateY(0) rotateX(0deg) scale(1)`, opacity: 1 },
    { transform: `${P}translateY(${fw ? -100 : 100}%) rotateX(${fw ? 45 : -45}deg) scale(.9)`, opacity: 0 },
  ], { duration: DECK_FLIP_MS, easing: E, fill: 'forwards' });
  const an = nc.animate([
    { transform: `${P}translateY(${fw ? 100 : -100}%) rotateX(${fw ? -45 : 45}deg)`, opacity: 0.3 },
    { transform: `${P}translateY(0) rotateX(0deg)`, opacity: 1 },
  ], { duration: DECK_FLIP_MS, easing: E });
  let done = false;
  const end = () => { if (done) return; done = true; ghost.remove(); nc.style.transformOrigin = ''; };
  an.onfinish = end;
  an.oncancel = end;
  setTimeout(end, DECK_FLIP_MS + 250);
}

/** A copy of the old card in a box over the deck, as v23 `.dflip` (the real old card has already moved away). */
function ghostOf(box: HTMLElement, oc: HTMLElement): { ghost: HTMLElement; g: HTMLElement; dr: DOMRect } {
  const dr = box.getBoundingClientRect(), r = oc.getBoundingClientRect();
  const ghost = document.createElement('div');
  ghost.className = 'deck-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, { left: `${dr.left}px`, top: `${dr.top}px`, width: `${dr.width}px`, height: `${dr.height}px` });
  const g = oc.cloneNode(true) as HTMLElement;
  g.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
  g.removeAttribute('inert');
  Object.assign(g.style, { position: 'absolute', left: `${r.left - dr.left}px`, top: `${r.top - dr.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: '0', transform: 'none', opacity: '1' });
  ghost.appendChild(g);
  document.body.appendChild(ghost);
  return { ghost, g, dr };
}

/**
 * v23 done turn (`deckFlip(d,to,true)`, index.html 2659–2662): the old card swells a little, then turns edge-on
 * and darkens (0.38 s); the new card, already in place, waits edge-on for that half, turns in past flat and
 * settles (0.76 s in all). Both start together.
 */
function turnSide(box: HTMLElement, from: number, to: number) {
  const oc = box.children[from] as HTMLElement | undefined;
  const nc = box.children[to] as HTMLElement | undefined;
  if (!oc || !nc) return;
  const { ghost, g, dr } = ghostOf(box, oc);
  ghost.classList.add('is-turn');
  const nr = nc.getBoundingClientRect();
  box.scrollLeft += nr.left + nr.width / 2 - (dr.left + dr.width / 2);
  nc.style.transform = '';
  nc.style.opacity = '';
  const Q = 'perspective(1300px) ', T = DECK_TURN_MS;
  g.style.transformOrigin = '50% 50%';
  nc.style.transformOrigin = '50% 50%';
  g.style.backfaceVisibility = 'hidden';
  g.animate([
    { transform: `${Q}rotateY(0deg) scale(1)`, filter: 'brightness(1)' },
    { transform: `${Q}rotateY(0deg) scale(1.03)`, filter: 'brightness(1.06)', offset: 0.18 },
    { transform: `${Q}rotateY(-90deg) scale(.95)`, filter: 'brightness(.8)' },
  ], { duration: Math.round(T * 0.5), easing: 'cubic-bezier(.5,0,.75,.3)', fill: 'forwards' });
  const an = nc.animate([
    { transform: `${Q}rotateY(90deg) scale(.95)`, filter: 'brightness(.8)' },
    { transform: `${Q}rotateY(90deg) scale(.95)`, filter: 'brightness(.8)', offset: 0.5 },
    { transform: `${Q}rotateY(-6deg) scale(1.01)`, filter: 'brightness(1.04)', offset: 0.86 },
    { transform: `${Q}rotateY(0deg) scale(1)`, filter: 'brightness(1)' },
  ], { duration: T, easing: 'cubic-bezier(.2,.75,.25,1)' });
  let done = false;
  const end = () => { if (done) return; done = true; ghost.remove(); nc.style.transformOrigin = ''; };
  an.onfinish = end;
  an.oncancel = end;
  setTimeout(end, T + 300);
}

function clamp(i: number, n: number): number {
  return Math.max(0, Math.min(Math.max(n - 1, 0), Math.round(i)));
}
