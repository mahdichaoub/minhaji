// How one page gives way to the next. Every page change turns like the Home cards (Mahdi, 16 Dec 2026:
// "Card flip everywhere", chosen over v23's mix): the old page swells a little and turns edge-on, the new one
// turns in a little past flat and settles, 0.76 s in all (v23's done turn, `deckFlip`, lines 2659–2662).
// Going on (a later main page, or opening a full-screen page) turns one way; going back turns the other way.
// v23 itself rolled the main pages on a 3D wheel (goView, line 2111), opened full-screen pages from the tapped box
// (ovIn / ovOut) and grew the calendar as a window (openPT); those moves are replaced here by his pick.
// Nothing moves with reduced motion: the next page simply shows.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { canAnimate } from './frame';
import { flipFaces } from './flip';

/** v23's five main pages, in their order (VORD, line 2105). */
export const MAIN_PAGES = ['home', 'today', 'library', 'progress', 'programme'];

const baseOf = (page: string) => page.split(':')[0] ?? page;
const isMain = (page: string) => MAIN_PAGES.includes(baseOf(page));

interface Leaving { page: string; back: boolean }

/** Going back: an earlier main page, or from a full-screen page back to a main page. */
function isBack(from: string, to: string): boolean {
  if (isMain(from) && isMain(to)) return MAIN_PAGES.indexOf(baseOf(to)) < MAIN_PAGES.indexOf(baseOf(from));
  return !isMain(from) && isMain(to);
}

export function Stage({ page, render }: { page: string; render: (page: string) => ReactNode }) {
  const [shown, setShown] = useState(page);
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  const slots = useRef(new Map<string, HTMLDivElement>());

  if (page !== shown) {
    // the page changed: keep the old one on screen while it turns away (set during render, React's own pattern)
    const from = shown;
    setLeaving(baseOf(from) === baseOf(page) ? null : { page: from, back: isBack(from, page) });
    setShown(page);
  }

  useLayoutEffect(() => {
    if (!leaving) return;
    const a = slots.current.get(leaving.page) ?? null;
    const b = slots.current.get(shown) ?? null;
    const done = () => setLeaving((l) => (l === leaving ? null : l));
    if (!canAnimate(a) || !canAnimate(b)) {
      done();
      return;
    }
    const last = flipFaces(a, b, leaving.back);
    last.onfinish = done;
    last.oncancel = done;
    return () => {
      for (const el of [a, b]) {
        el.style.transformOrigin = '';
        el.style.backfaceVisibility = '';
      }
    };
  }, [leaving, shown]);

  const ref = (p: string) => (el: HTMLDivElement | null) => {
    if (el) slots.current.set(p, el);
    else slots.current.delete(p);
  };
  const list = leaving ? [leaving.page, shown] : [shown];
  return (
    <div className={`stage${leaving ? ` is-moving is-flip ${leaving.back ? 'is-back' : 'is-fwd'}` : ''}`}>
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
