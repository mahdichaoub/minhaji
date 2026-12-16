// A sheet that rises from the bottom (the virtue of a dhikr, a setting). Back or the dimmed area closes it (R14).
// Motion as v23 `openSheet` / `closeSheet` (reference/v23/index.html 649–652, 1853–1862): it slides up in 0.38 s while
// the dim fades in over 0.3 s; closing slides it down and it leaves 320 ms later; pulled down by the finger from its
// top more than 90 px, it closes, otherwise it springs back. With reduced motion it simply shows and goes.
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { IconButton } from './Button';
import { useBackLayer } from './back';
import { motionOff } from './frame';
import { MOTION } from './tokens';

/** v23 closeSheet: the sheet stays 320 ms after closing, sliding down. */
export const SHEET_LEAVE_MS = MOTION.panel;
/** v23: a pull down past this closes the sheet. */
export const SHEET_PULL_PX = 90;

export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const box = useRef<HTMLDivElement>(null);
  useBackLayer(open, onClose);
  // While it slides away it keeps what it showed (the page may already have cleared it).
  const last = useRef<{ title: string; children: ReactNode }>({ title, children });
  if (open) last.current = { title, children };
  const [mounted, setMounted] = useState(open);
  const [on, setOn] = useState(() => open && motionOff());
  useLayoutEffect(() => {
    if (open) { setMounted(true); return; }
    setOn(false);
    if (!mounted) return;
    const t = setTimeout(() => setMounted(false), SHEET_LEAVE_MS);
    return () => clearTimeout(t);
  }, [open]);
  useLayoutEffect(() => {
    if (!open || !mounted) return;
    box.current?.focus();
    if (box.current) { box.current.style.transform = ''; box.current.scrollTop = 0; }
    if (motionOff()) { setOn(true); return; }
    // v23: two frames after showing, so the slide runs from below
    let b = 0;
    const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setOn(true)); });
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [open, mounted]);

  // v23: pull down from the top to close
  const pull = useRef<{ y0: number; dy: number } | null>(null);
  const live = useRef(onClose);
  live.current = onClose;
  useEffect(() => {
    const s = box.current;
    if (!s || !mounted) return;
    const start = (e: TouchEvent) => {
      if (s.scrollTop > 0) return;
      pull.current = { y0: e.touches[0]?.clientY ?? 0, dy: 0 };
      s.style.transition = 'none';
    };
    const move = (e: TouchEvent) => {
      const p = pull.current;
      if (!p) return;
      p.dy = Math.max(0, (e.touches[0]?.clientY ?? p.y0) - p.y0);
      s.style.transform = `translateY(${p.dy}px)`;
    };
    const end = () => {
      const p = pull.current;
      if (!p) return;
      pull.current = null;
      s.style.transition = '';
      if (p.dy > SHEET_PULL_PX) live.current();
      else s.style.transform = '';
    };
    s.addEventListener('touchstart', start, { passive: true });
    s.addEventListener('touchmove', move, { passive: true });
    s.addEventListener('touchend', end);
    s.addEventListener('touchcancel', end);
    return () => {
      s.removeEventListener('touchstart', start);
      s.removeEventListener('touchmove', move);
      s.removeEventListener('touchend', end);
      s.removeEventListener('touchcancel', end);
    };
  }, [mounted]);
  // closing: back to its place below (a pull may have left it part way)
  useEffect(() => { if (!open && box.current) box.current.style.transform = ''; }, [open]);

  if (!open && !mounted) return null;
  const shown = open ? { title, children } : last.current;
  return (
    <div className={`sheet-layer${on ? ' is-on' : ''}${open ? '' : ' is-leaving'}`} data-testid="sheet" {...(open ? {} : { inert: true })}>
      <div className="scrim" onClick={onClose} aria-hidden="true" />
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} ref={box}>
        <div className="grab" aria-hidden="true" />
        <div className="sheet-head">
          <h2 id={titleId}>{shown.title}</h2>
          <IconButton icon="close" label="إغلاق" onClick={onClose} />
        </div>
        <div className="sheet-body">{shown.children}</div>
      </div>
    </div>
  );
}
