// v23's mushaf pager (`qPager`, reference/v23/index.html 2483–2493, CSS 1043–1046): all 604 pages side by side in a
// track that snaps one page at a time, so the page follows the finger and lands on the next one. Only the page on
// show and its two neighbours are filled (v23 `qFill`). The page counted as "on show" is the one 60 % in view.
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { motionOff } from '../../ui';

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
  const live = useRef(onPage);
  live.current = onPage;

  // Another page asked for (a button, the index, a link): bring its slot into view. The next or previous page
  // slides (v23 `qStep`, smooth); a jump is instant (v23 `qPager`).
  useLayoutEffect(() => {
    const box = track.current;
    const el = box?.querySelector<HTMLElement>(`[data-slot="${page}"]`);
    if (!box || !el || at.current === page) return;
    const near = at.current > 0 && Math.abs(at.current - page) === 1 && !motionOff();
    at.current = page;
    el.scrollTop = 0;
    if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ inline: 'start', block: 'nearest', behavior: near ? 'smooth' : 'instant' });
  }, [page]);

  useEffect(() => {
    const box = track.current;
    if (!box || typeof IntersectionObserver !== 'function') return;
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        const n = Number((e.target as HTMLElement).dataset['slot']);
        if (n && n !== at.current) { at.current = n; live.current(n); }
      }
    }, { root: box, threshold: 0.6 });
    box.querySelectorAll('.qp-slot').forEach((x) => io.observe(x));
    return () => io.disconnect();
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
