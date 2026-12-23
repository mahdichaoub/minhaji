// v23's mushaf pager (`qPager`, reference/v23/index.html 2483–2493, CSS 1043–1046): all 604 pages side by side in a
// track that snaps one page at a time, so the page follows the finger and lands on the next one. Only the page on
// show and its two neighbours are filled (v23 `qFill`). The page counted as "on show" is the one 60 % in view.
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { motionOff } from '../../ui';

/** The pages run from right to left: page n starts (n - 1) widths to the left of page 1. */
const rtl = (box: HTMLElement) => getComputedStyle(box).direction === 'rtl';
/** The track's scroll position that shows page `n`. */
export function slotLeft(box: HTMLElement, n: number): number {
  const x = (n - 1) * box.clientWidth;
  return rtl(box) ? -x : x;
}
/** The page that fills most of the track now (60 % or more in view), from the scroll position; 0 if none does. */
export function slotAt(box: HTMLElement): number {
  const w = box.clientWidth;
  if (!w) return 0;
  const f = Math.abs(box.scrollLeft) / w;
  const n = Math.round(f);
  return Math.abs(f - n) <= 0.4 ? n + 1 : 0;
}

/** No scroll for this long: the slide is over. */
const REST_MS = 150;

export function QuranPager({
  page,
  pages,
  onPage,
  children,
}: {
  page: number;
  pages: number;
  /** the reader's finger brought another page into view */
  onPage: (n: number) => void;
  /** draws one page; `current` is the page on show */
  children: (n: number, current: boolean) => ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  /** the page the track is showing now */
  const at = useRef(0);
  /** the page a slide of ours is on its way to; 0 when the track rests (D-PAGE-ORDER-1) */
  const going = useRef(0);
  const live = useRef(onPage);
  live.current = onPage;

  // Another page asked for (a button, the index, a link): bring its slot into view. The next or previous page
  // slides (v23 `qStep`, smooth); a jump is instant (v23 `qPager`). The place is set from the page's width, not
  // with scrollIntoView: while the screen turns in (a 3D turn), the browser measured the slots turned and landed
  // on page 1 or 2 instead (D-PAGER-1: «سورة الملك» from the tasks opened Al-Baqara).
  useLayoutEffect(() => {
    const box = track.current;
    const el = box?.querySelector<HTMLElement>(`[data-slot="${page}"]`);
    if (!box || !el || at.current === page) return;
    const near = at.current > 0 && Math.abs(at.current - page) === 1 && !motionOff();
    at.current = page;
    going.current = near ? page : 0;
    el.scrollTop = 0;
    const left = slotLeft(box, page);
    if (typeof box.scrollTo === 'function') box.scrollTo({ left, behavior: near ? 'smooth' : 'auto' });
    else box.scrollLeft = left;
  }, [page]);

  useEffect(() => {
    const box = track.current;
    if (!box || typeof IntersectionObserver !== 'function') return;
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        const n = Number((e.target as HTMLElement).dataset['slot']);
        // Only a page the track has really scrolled to: during the screen's 3D turn the observer can see a
        // turned slot «in view» that is not (D-PAGER-1).
        // A page our own slide only passes over does not count: quick turns fell back a page (D-PAGE-ORDER-1).
        if (n && !going.current && n !== at.current && n === slotAt(box)) { at.current = n; live.current(n); }
      }
    }, { root: box, threshold: 0.6 });
    box.querySelectorAll('.qp-slot').forEach((x) => io.observe(x));
    // The track has come to rest: the page it rests on is the page on show, whoever moved it.
    let rest: ReturnType<typeof setTimeout> | undefined;
    const settle = () => {
      going.current = 0;
      const n = slotAt(box);
      if (n && n !== at.current) { at.current = n; live.current(n); }
    };
    const onScroll = () => { if (!going.current) return; clearTimeout(rest); rest = setTimeout(settle, REST_MS); };
    box.addEventListener('scroll', onScroll, { passive: true });
    return () => { io.disconnect(); clearTimeout(rest); box.removeEventListener('scroll', onScroll); };
  }, [pages]);

  const slots: ReactNode[] = [];
  for (let i = 1; i <= pages; i++) {
    slots.push(
      <section key={i} className="qp-slot" data-slot={i}>
        {Math.abs(i - page) <= 1 ? children(i, i === page) : null}
      </section>,
    );
  }
  return (
    <div className="qp-track" ref={track} aria-label="صفحات المصحف، اسحب يميناً أو يساراً">
      {slots}
    </div>
  );
}
