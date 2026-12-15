// How one page gives way to the next (S21), copied from v23 with its own timings:
//  - between the five main pages (Home, my tasks, library, progress, programme): the 3D wheel, 0.6 s
//    (reference goView, line 2111): the page rolls up and tilts back, the next rolls in from below; reversed going back.
//  - the full-screen pages (Quran, the Forty, tasbih) open from the tapped box, 0.44 s, and close back into it,
//    0.32 s (ovIn / ovOut, lines 2626 and 2632); with no tapped box they slide up from the bottom (.qv, line 999).
//  - the calendar grows out of the tapped box as a rounded window, 0.5 s, and shrinks back into it, 0.48 s
//    (openPT / closePT, line 2421; .ptv line 964).
// Nothing moves with reduced motion: the next page simply shows.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { canAnimate, tappedBox, type Box } from './frame';

/** v23's five main pages, in the wheel's order (VORD, line 2105). */
export const MAIN_PAGES = ['home', 'today', 'library', 'progress', 'programme'];

const baseOf = (page: string) => page.split(':')[0] ?? page;
const isMain = (page: string) => MAIN_PAGES.includes(baseOf(page));

type Kind = 'wheel' | 'open' | 'close';
interface Leaving { page: string; kind: Kind; fwd: boolean }

const WHEEL = 'cubic-bezier(0.22,1,0.36,1)';
const OPEN = 'cubic-bezier(.2,.85,.25,1)';
const SHUT = 'cubic-bezier(.4,0,.6,1)';
const OUT = 'cubic-bezier(.22,1,.36,1)';

const vw = () => (typeof window === 'undefined' ? 360 : window.innerWidth);
const vh = () => (typeof window === 'undefined' ? 640 : window.innerHeight);
const scaleOf = (r: Box) => Math.max(0.14, Math.min(0.9, Math.max(r.width / vw(), r.height / vh())));
const insetOf = (r: Box) =>
  `inset(${Math.max(0, r.top)}px ${Math.max(0, vw() - r.right)}px ${Math.max(0, vh() - r.bottom)}px ${Math.max(0, r.left)}px round 24px)`;

/** The page's own parts (header and body) rise in after it opens (v23 ovIn, children 0.36 s after 0.14 s). */
function riseChildren(page: Element | null, delay: number, duration: number) {
  const p = page?.querySelector(':scope > .page');
  if (!p) return;
  for (const c of Array.from(p.children)) {
    if (c instanceof HTMLElement && typeof c.animate === 'function' && !c.matches('.menu-layer, .menu-tab, .edge-swipe')) {
      c.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], {
        duration,
        delay,
        easing: 'cubic-bezier(.16,1,.3,1)',
        fill: 'backwards',
      });
    }
  }
}

export function Stage({ page, render }: { page: string; render: (page: string) => ReactNode }) {
  const [shown, setShown] = useState(page);
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  const origin = useRef(new Map<string, Box>());
  const slots = useRef(new Map<string, HTMLDivElement>());

  if (page !== shown) {
    // the page changed: keep the old one on screen while it gives way (set during render, React's own pattern)
    const from = shown;
    const kind: Kind = isMain(from) && isMain(page) ? 'wheel' : !isMain(page) ? 'open' : 'close';
    const fwd = MAIN_PAGES.indexOf(baseOf(page)) > MAIN_PAGES.indexOf(baseOf(from));
    setLeaving(baseOf(from) === baseOf(page) ? null : { page: from, kind, fwd });
    setShown(page);
  }

  useLayoutEffect(() => {
    if (!leaving) return;
    const a = slots.current.get(leaving.page) ?? null;
    const b = slots.current.get(shown) ?? null;
    const done = () => setLeaving((l) => (l === leaving ? null : l));
    if (!canAnimate(a) || !canAnimate(b)) {
      if (leaving.kind === 'open') {
        const box = tappedBox();
        if (box) origin.current.set(baseOf(shown), box);
      }
      done();
      return;
    }
    let last: Animation;
    if (leaving.kind === 'wheel') {
      const dy = leaving.fwd ? 1 : -1;
      a.style.transformOrigin = leaving.fwd ? '50% 0%' : '50% 100%';
      b.style.transformOrigin = leaving.fwd ? '50% 100%' : '50% 0%';
      a.animate(
        [
          { transform: 'translateY(0%) rotateX(0deg) scale(1)', opacity: 1 },
          { transform: `translateY(${-100 * dy}%) rotateX(${45 * dy}deg) scale(.9)`, opacity: 0 },
        ],
        { duration: 600, easing: WHEEL, fill: 'forwards' },
      );
      last = b.animate(
        [{ transform: `translateY(${100 * dy}%) rotateX(${-45 * dy}deg) scale(.9)` }, { transform: 'translateY(0%) rotateX(0deg) scale(1)' }],
        { duration: 600, easing: WHEEL },
      );
    } else if (leaving.kind === 'open') {
      const box = tappedBox();
      const calendar = baseOf(shown) === 'calendar';
      if (box) origin.current.set(baseOf(shown), box);
      if (box && calendar) {
        last = b.animate([{ clipPath: insetOf(box) }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: 500, easing: OUT });
        riseChildren(b, 100, 450);
      } else if (box) {
        b.style.transformOrigin = `${box.left + box.width / 2}px ${box.top + box.height / 2}px`;
        last = b.animate([{ transform: `scale(${scaleOf(box)})`, opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 440, easing: OPEN });
        riseChildren(b, 140, 360);
      } else {
        last = b.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 450, easing: OUT });
      }
    } else {
      const key = baseOf(leaving.page);
      const box = origin.current.get(key);
      origin.current.delete(key);
      if (box && key === 'calendar') {
        last = a.animate([{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: insetOf(box) }], { duration: 480, easing: OUT, fill: 'forwards' });
      } else if (box) {
        a.style.transformOrigin = `${box.left + box.width / 2}px ${box.top + box.height / 2}px`;
        last = a.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${scaleOf(box)})`, opacity: 0 }], { duration: 320, easing: SHUT, fill: 'forwards' });
      } else {
        last = a.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 450, easing: OUT, fill: 'forwards' });
      }
    }
    last.onfinish = done;
    last.oncancel = done;
    return () => {
      a.style.transformOrigin = '';
      b.style.transformOrigin = '';
    };
  }, [leaving, shown]);

  const ref = (p: string) => (el: HTMLDivElement | null) => {
    if (el) slots.current.set(p, el);
    else slots.current.delete(p);
  };
  const list = leaving ? [leaving.page, shown] : [shown];
  return (
    <div className={`stage${leaving ? ` is-moving is-${leaving.kind}` : ''}`}>
      {list.map((p) => (
        <div
          key={p}
          ref={ref(p)}
          className={`pg-slot${leaving && p === leaving.page ? ' is-leaving' : ''}`}
          aria-hidden={leaving && p === leaving.page ? true : undefined}
          inert={leaving && p === leaving.page ? true : undefined}
        >
          {render(p)}
        </div>
      ))}
    </div>
  );
}
