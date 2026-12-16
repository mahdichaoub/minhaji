// One mushaf page (S07): its header, surah banners, the basmala, the ayat with their medallions and «الله» in red,
// and the page number. The text size fits the page; when it cannot, the page scrolls down (v23 `fitPg`).
// A 2-second hold on an ayah sets the bookmark (MK9.1); a sideways swipe turns the page.
import { useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { allahWords, type QuranData } from '../../content';
import { HOLD_MS, juzOfPage, mushafDigits, pageBlocks, redWords, SIZE_MIN, surahOfPage, type Place } from '../../core/quran';

const SWIPE_PX = 60;

export function QuranPage({
  q,
  page,
  size,
  red,
  mark,
  marked = false,
  flash,
  turn,
  onHold,
  onSwipe,
  onPlace,
}: {
  q: QuranData;
  page: number;
  size: number;
  red: boolean;
  /** the bookmarked ayah, shown with a band */
  mark: Place | null;
  /** this page holds the bookmark: v23 hangs a saffron ribbon on it */
  marked?: boolean;
  /** an ayah to bring into view (the bookmark, the last place, a link) */
  flash: Place | null;
  /** which way the page came in, for the page-turn (none with reduced motion) */
  turn: 'next' | 'prev' | null;
  onHold: (p: Place) => void;
  /** +1 next page, −1 previous */
  onSwipe: (d: 1 | -1) => void;
  /** the first ayah in view changed (the exact place to come back to) */
  onPlace: (p: Place) => void;
}) {
  const blocks = pageBlocks(q, page);
  const body = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLElement>(null);
  const [holding, setHolding] = useState<string | null>(null);
  const hold = useRef<{ t: ReturnType<typeof setTimeout>; x: number; y: number; key: string } | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const lastPlace = useRef('');
  // A scroll the page made itself (to bring an asked ayah into view) is not reading: the place stays that ayah
  // until the reader's own finger, wheel or key moves the page.
  const byHand = useRef(true);
  const hand = () => { byHand.current = true; };

  // Fit the text to the page: the chosen size, down to 4 px smaller; past that the page scrolls (v23 `fitPg`).
  useLayoutEffect(() => {
    const el = body.current, b = box.current;
    if (!el || !b) return;
    const fits = (f: number) => { b.style.setProperty('--qfs', `${f}px`); return el.scrollHeight <= el.clientHeight + 1; };
    el.classList.remove('is-scroll');
    if (fits(size)) return;
    const min = Math.max(SIZE_MIN, size - 4);
    if (!fits(min)) { fits(size); el.classList.add('is-scroll'); return; }
    let lo = min, hi = size;
    for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; }
    fits(Number(lo.toFixed(2)));
  }, [page, size, red]);

  // Bring the asked ayah into view.
  useLayoutEffect(() => {
    byHand.current = true;
    if (!flash) return;
    const el = body.current?.querySelector(`[data-s="${flash.s}"][data-a="${flash.a}"]`) as HTMLElement | null;
    if (el && typeof el.scrollIntoView === 'function') {
      byHand.current = false;
      lastPlace.current = `${flash.s}:${flash.a}`;
      el.scrollIntoView({ block: 'center' });
    }
  }, [page, flash]);

  const stopHold = () => {
    if (hold.current) clearTimeout(hold.current.t);
    hold.current = null;
    setHolding(null);
  };

  const onDown = (e: RPointerEvent) => {
    if (e.button > 0) return;
    swipe.current = { x: e.clientX, y: e.clientY };
    const ay = (e.target as Element).closest?.('[data-s]') as HTMLElement | null;
    if (!ay) return;
    const p = { s: Number(ay.dataset.s), a: Number(ay.dataset.a) };
    const key = `${p.s}:${p.a}`;
    stopHold();
    setHolding(key);
    hold.current = { key, x: e.clientX, y: e.clientY, t: setTimeout(() => { hold.current = null; setHolding(null); onHold(p); }, HOLD_MS) };
  };
  const onMove = (e: RPointerEvent) => {
    const h = hold.current;
    if (h && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 10) stopHold();
  };
  const onUp = (e: RPointerEvent) => {
    stopHold();
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    // Right to left: the next page is on the left, so a finger moving right brings it.
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) onSwipe(dx > 0 ? 1 : -1);
  };

  // The first ayah in view is the exact place to come back to (must-keep gap).
  const onScroll = () => {
    const el = body.current;
    if (!el || !byHand.current) return;
    const top = el.getBoundingClientRect().top;
    for (const ay of el.querySelectorAll<HTMLElement>('[data-s]')) {
      if (ay.getBoundingClientRect().bottom > top + 4) {
        const k = `${ay.dataset.s}:${ay.dataset.a}`;
        if (k !== lastPlace.current) { lastPlace.current = k; onPlace({ s: Number(ay.dataset.s), a: Number(ay.dataset.a) }); }
        return;
      }
    }
  };

  const sName = q.s[surahOfPage(q, page) - 1]!.n;
  return (
    <article
      ref={box}
      className={`qp ${turn ? `turn-${turn}` : ''}${marked ? ' is-mk' : ''}`}
      data-testid="quran-page"
      data-page={page}
      data-marked={marked || undefined}
      aria-label={`صفحة ${page}`}
      style={{ ['--qfs' as string]: `${size}px` }}
    >
      <header className="qp-head">
        <span>سورة {sName}</span>
        <span>الجزء {mushafDigits(juzOfPage(q, page))}</span>
      </header>
      <div
        ref={body}
        className="qp-body"
        onPointerDown={(e) => { hand(); onDown(e); }}
        onWheel={hand}
        onTouchStart={hand}
        onKeyDown={hand}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => { stopHold(); swipe.current = null; }}
        onContextMenu={(e) => { if ((e.target as Element).closest?.('[data-s]')) e.preventDefault(); }}
        onScroll={onScroll}
      >
        {blocks.map((b, i) =>
          b.kind === 'surah' ? (
            <div key={`s${b.s}`} className="qp-surah">
              <span>ترتيبها<b>{mushafDigits(b.s)}</b></span>
              <h2>سورة {b.name}</h2>
              <span>آياتها<b>{mushafDigits(b.count)}</b></span>
            </div>
          ) : b.kind === 'basmala' ? (
            <p key={`b${i}`} className="qp-basmala">{b.text}</p>
          ) : (
            <p key={`t${i}`} className="qp-text">
              {b.ayat.map((a) => {
                const k = `${a.s}:${a.a}`;
                const marked = mark && mark.s === a.s && mark.a === a.a;
                const flashed = flash && flash.s === a.s && flash.a === a.a;
                return (
                  <span
                    key={k}
                    className={`qp-ay${marked ? ' is-mark' : ''}${flashed ? ' is-flash' : ''}${holding === k ? ' is-hold' : ''}`}
                    data-s={a.s}
                    data-a={a.a}
                  >
                    {red
                      ? redWords(a.text, allahWords).map((w, j) => (
                          <span key={j}>{j > 0 && ' '}{w.red ? <span className="qp-red">{w.w}</span> : w.w}</span>
                        ))
                      : a.text}
                    <span className="qp-num" aria-label={`الآية ${a.a}`}>{mushafDigits(a.a)}</span>{' '}
                  </span>
                );
              })}
            </p>
          ),
        )}
      </div>
      <footer className="qp-foot">{mushafDigits(page)}</footer>
      {holding && (
        <div className="qp-holding" role="status">
          <span>استمرّ بالضغط لحفظ موضعك هنا</span>
          <i aria-hidden="true" />
        </div>
      )}
    </article>
  );
}
