// The round counter for adhkar and tasbih: every tap counts, however fast (v23 gap), with a ring that fills.
// And CountUp: numbers that count from 0 up to their value each time their card shows, never below 0 (R08).
// No timer runs once the number has arrived (R18); with reduced motion the number shows at once (R17).
import { useEffect, useRef, useState } from 'react';
import { IconButton } from './Button';
import { prefersReducedMotion } from './motion';
import { motionOff } from './frame';

export function Counter({
  value,
  target,
  label,
  doneText = 'تمّ',
  onTap,
  onMinus,
  onReset,
  size = 'big',
}: {
  value: number;
  target: number;
  /** what is counted, e.g. «سبحان الله» — said with the count */
  label: string;
  doneText?: string;
  onTap: () => void;
  onMinus?: () => void;
  onReset?: () => void;
  size?: 'big' | 'small';
}) {
  const v = Math.max(0, value);
  const done = target > 0 && v >= target;
  const pct = target > 0 ? Math.min(100, (v / target) * 100) : 0;
  return (
    <div className={`counter counter-${size}`}>
      {onMinus && <IconButton icon="minus" label="إنقاص واحد" onClick={onMinus} disabled={v === 0} />}
      <button
        type="button"
        className={`counter-orb ${done ? 'is-done' : ''}`}
        style={{ ['--p' as string]: pct.toFixed(1) }}
        aria-label={`${label}: ${v} من ${target}، اضغط للعدّ`}
        onClick={onTap}
      >
        <span className="counter-face">
          <b>{v}</b>
          <small>{done ? doneText : `من ${target}`}</small>
        </span>
      </button>
      {onReset && <IconButton icon="reset" label="ابدأ العدّ من جديد" onClick={onReset} disabled={v === 0} />}
    </div>
  );
}

/** Counts from 0 up to `to` (1.1 s, easing out). Starts again when `replayKey` changes (a card shows again). */
export function CountUp({ to, ms = 1100, replayKey }: { to: number; ms?: number; replayKey?: unknown }) {
  const end = Math.max(0, Math.round(to));
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? end : 0));
  // v23 `countUp` (1894) ends with `.cnum.pop` (271): the number swells to 118 % with a saffron glow in 0.5 s.
  const [pop, setPop] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    if (prefersReducedMotion() || typeof requestAnimationFrame !== 'function' || end === 0) {
      setShown(end);
      return;
    }
    const t0 = performance.now();
    setShown(0);
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setShown(Math.max(0, Math.round(end * (1 - (1 - k) ** 3))));
      if (k < 1) raf.current = requestAnimationFrame(step);
      else setPop((n) => n + 1);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [end, ms, replayKey]);
  return <span key={pop} className={`count-up${pop ? ' is-pop' : ''}`}>{shown}</span>;
}

/**
 * v23 `animCard` (2685–2690): each time a card comes on show its bars, columns and rings start empty and grow to
 * their value. False while the card is away (or just came back), true two frames later.
 */
export function useGrown(replayKey: unknown, on = true): boolean {
  const [grown, setGrown] = useState(() => motionOff());
  useEffect(() => {
    if (motionOff() || typeof requestAnimationFrame !== 'function') { setGrown(true); return; }
    setGrown(false);
    if (!on) return;
    let b = 0;
    const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setGrown(true)); });
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [replayKey, on]);
  return grown;
}
