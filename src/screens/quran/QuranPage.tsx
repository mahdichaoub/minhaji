// One mushaf page (S07): its header, surah banners, the basmala, the ayat with their medallions and «الله» in red,
// and the page number. The text size fits the page; when it cannot, the page scrolls down (v23 `fitPg`).
// A 2-second hold on an ayah sets the bookmark (MK9.1); a sideways swipe turns the page; a short tap on an ayah opens
// its tafsir (D-TAFSIR-1), except while the automatic reading runs, when a tap pauses it.
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { allahWords, type QuranData } from '../../content';
import { canAnimate, prefersReducedMotion } from '../../ui';
import { HOLD_MS, juzOfPage, mushafDigits, pageBlocks, redWords, SIZE_MIN, surahOfPage, type Place } from '../../core/quran';

const SWIPE_PX = 60;
/** A press shorter than this that does not move is a tap that pauses the automatic reading. */
const TAP_MS = 400;
/** A still press on an ayah let go before this opens its tafsir; later it is a hold let go early (D-TAFSIR-1). */
const TAFSIR_PRESS_MS = 1000;
/** A press that starts this soon after the page or the pager moved is the finger stopping a scroll, not a tap. */
const SCROLL_QUIET_MS = 150;
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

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
  current = true,
  reading = null,
  onTap,
  onAyahTap,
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
  /** the page on show (its neighbours wait beside it in the pager) */
  current?: boolean;
  /** +1 next page, −1 previous */
  onSwipe: (d: 1 | -1) => void;
  /** the first ayah in view changed (the exact place to come back to) */
  onPlace: (p: Place) => void;
  /** the ayah the automatic reading is on: lit softly and kept in view */
  reading?: Place | null;
  /** a short tap on the page (only while the automatic reading runs) */
  onTap?: () => void;
  /** a short tap on an ayah when `onTap` is not given: opens its tafsir (D-TAFSIR-1) */
  onAyahTap?: (p: Place) => void;
}) {
  const blocks = pageBlocks(q, page);
  const body = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLElement>(null);
  const [holding, setHolding] = useState<string | null>(null);
  // v23's hold ring (2085–2096): a dark round 58 px above the finger fills with gold over the 2 seconds; when the
  // place is saved it swells and fades in 0.7 s.
  const [ring, setRing] = useState<{ x: number; y: number; ok: boolean } | null>(null);
  /** more ayat below what is on the screen: said at the foot of the page (D-PAGE-ORDER-1) */
  const [more, setMore] = useState(false);
  const seeMore = () => { const el = body.current; if (el) setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 8); };
  const okT = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (okT.current) clearTimeout(okT.current); if (hold.current) clearTimeout(hold.current.t); }, []);
  const hold = useRef<{ t: ReturnType<typeof setTimeout>; x: number; y: number; key: string } | null>(null);
  const swipe = useRef<{ x: number; y: number; t: number; pt: number; at: Place | null; held?: boolean; stopper?: boolean } | null>(null);
  /** when the page or the pager last scrolled (performance clock) */
  const lastScroll = useRef(-Infinity);
  /** a tap on this ayah just ended: its click opens the tafsir (D-TAFSIR-1) */
  const tapAt = useRef<Place | null>(null);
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

  // A page turned to starts at its first ayah: it waited beside the page on show and may still be scrolled to where
  // it was left, which made the ayat look out of order (D-PAGE-ORDER-1). An asked ayah is brought into view below.
  useLayoutEffect(() => {
    if (current && !flash && body.current) body.current.scrollTop = 0;
  }, [current]); // eslint-disable-line react-hooks/exhaustive-deps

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
  useLayoutEffect(seeMore, [page, size, red, flash, current]);

  // The automatic reading keeps its ayah in view: on a page that scrolls, the page glides to it (no glide with
  // reduced motion). A scroll made here is not the reader's own, so it does not move the saved place.
  useEffect(() => {
    const el = body.current;
    if (!reading || !el || !el.classList.contains('is-scroll')) return;
    const ay = el.querySelector(`[data-s="${reading.s}"][data-a="${reading.a}"]`) as HTMLElement | null;
    if (!ay || typeof ay.scrollIntoView !== 'function') return;
    byHand.current = false;
    ay.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [reading?.s, reading?.a]); // eslint-disable-line react-hooks/exhaustive-deps

  const stopHold = () => {
    if (hold.current) clearTimeout(hold.current.t);
    hold.current = null;
    setHolding(null);
    setRing((r) => (r?.ok ? r : null));
  };

  const onDown = (e: RPointerEvent) => {
    if (e.button > 0) return;
    const ay = (e.target as Element).closest?.('[data-s]') as HTMLElement | null;
    const p = ay ? { s: Number(ay.dataset.s), a: Number(ay.dataset.a) } : null;
    const pt = clock();
    swipe.current = { x: e.clientX, y: e.clientY, t: Date.now(), pt, at: p, stopper: pt - lastScroll.current < SCROLL_QUIET_MS };
    tapAt.current = null;
    if (!ay || !p) return;
    const key = `${p.s}:${p.a}`;
    stopHold();
    setHolding(key);
    if (okT.current) clearTimeout(okT.current);
    setRing({ x: e.clientX, y: e.clientY, ok: false });
    hold.current = {
      key, x: e.clientX, y: e.clientY,
      t: setTimeout(() => {
        hold.current = null;
        // a finished hold is never also a tap (with a stopped clock the press could look short)
        if (swipe.current) swipe.current.held = true;
        setHolding(null);
        setRing((r) => r && { ...r, ok: true });
        okT.current = setTimeout(() => setRing(null), 700);
        if (canAnimate(ay)) ay.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
        onHold(p);
      }, HOLD_MS),
    };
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
    else if (!s.held && Math.hypot(dx, dy) < 10) {
      // A short tap pauses the automatic reading. Without it, a still press on an ayah of up to 1 s opens the tafsir
      // (a phone press is often longer than a quick tap), unless the finger came down to stop a scroll.
      if (onTap) { if (Date.now() - s.t < TAP_MS) onTap(); }
      else if (onAyahTap && s.at && !s.stopper && lastScroll.current < s.pt && clock() - s.pt < TAFSIR_PRESS_MS) tapAt.current = s.at;
    }
  };
  // The tafsir opens when the finger lifts (touchend) and the phone's own click that would follow is cancelled, so it
  // cannot land on the new sheet's dimmed area and close it; after a long press Android sends no click at all
  // (Mahdi, 19 Dec 10:22: "tafssir with tap won't work"). A mouse has no touchend: its click opens it.
  const openTap = () => { const p = tapAt.current; tapAt.current = null; if (p && onAyahTap) onAyahTap(p); };
  const onTouchEnd = (e: { preventDefault: () => void }) => {
    if (!tapAt.current) return;
    e.preventDefault();
    openTap();
  };

  // The pager's own scroll (a page sliding into place) counts too: a finger that stops it is not a tap.
  useEffect(() => {
    const track = box.current?.closest('.qp-track');
    if (!track) return;
    const moved = () => { lastScroll.current = clock(); };
    track.addEventListener('scroll', moved, { passive: true });
    return () => track.removeEventListener('scroll', moved);
  }, []);

  // The first ayah in view is the exact place to come back to (must-keep gap).
  const onScroll = () => {
    lastScroll.current = clock();
    seeMore();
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
      data-testid={current ? 'quran-page' : undefined}
      data-page={page}
      data-marked={marked || undefined}
      data-more={more || undefined}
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
        onPointerCancel={() => { stopHold(); swipe.current = null; tapAt.current = null; }}
        onTouchEnd={onTouchEnd}
        onClick={openTap}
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
                const lit = reading && reading.s === a.s && reading.a === a.a;
                return (
                  <span
                    key={k}
                    className={`qp-ay${marked ? ' is-mark' : ''}${flashed ? ' is-flash' : ''}${holding === k ? ' is-hold' : ''}${lit ? ' is-reading' : ''}`}
                    data-s={a.s}
                    data-a={a.a}
                    aria-current={lit ? 'true' : undefined}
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
      <footer className="qp-foot">
        <span>{mushafDigits(page)}</span>
        {more && <span className="qp-more" data-testid="quran-more">بقية الصفحة <i aria-hidden="true">↓</i></span>}
      </footer>
      {ring && typeof document !== 'undefined' && createPortal(
        <div className={`lpr${ring.ok ? ' ok' : ''}`} role="status" aria-label="استمرّ بالضغط لحفظ موضعك هنا"
          style={{ left: ring.x, top: ring.y - 58 }} data-testid="hold-ring">
          <svg viewBox="0 0 44 44" aria-hidden="true">
            <circle cx="22" cy="22" r="18" />
            <circle className="f" cx="22" cy="22" r="18" pathLength="100" />
          </svg>
          <b aria-hidden="true">🔖</b>
        </div>,
        document.body,
      )}
    </article>
  );
}
