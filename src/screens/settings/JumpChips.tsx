// The chips on top of «الإعدادات» (D-EASY-5): a tap brings its section under them, and while the page scrolls the chip
// of the section on show is lit. They stay on top; when they do not all fit, the row itself moves sideways.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { motionOff } from '../../ui';

export interface Jump<T extends string> { id: T; name: string; /** Something here needs the person: a dot, and words for a screen reader. */ warn?: boolean }
/** A section counts as on show once its top is this close to the chips. */
const NEAR_PX = 24;

/**
 * The section on show in `box` (each section has `data-sec`), and the way to bring one up. Until a finger touches the
 * page, the section asked for stays the one on show, also when `loaded` changes the heights above it.
 */
export function useJump<T extends string>(box: RefObject<HTMLElement | null>, ids: readonly T[], start: T | undefined, loaded: unknown) {
  const [at, setAt] = useState<T>(start ?? ids[0]!);
  const asked = useRef<T | null>(start ?? null);
  const bar = () => box.current?.querySelector<HTMLElement>('.st-jump') ?? null;
  const sec = (id: T) => box.current?.querySelector<HTMLElement>(`[data-sec="${id}"]`) ?? null;
  const bring = useCallback((id: T, smooth: boolean) => {
    const b = box.current, s = sec(id);
    if (!b || !s) return;
    const top = b.scrollTop + s.getBoundingClientRect().top - b.getBoundingClientRect().top - (bar()?.offsetHeight ?? 0);
    b.scrollTo?.({ top: id === ids[0] ? 0 : top, behavior: smooth && !motionOff() ? 'smooth' : 'auto' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => { if (asked.current) bring(asked.current, false); }, [loaded, bring]);
  useEffect(() => {
    const b = box.current;
    if (!b) return;
    const free = () => { asked.current = null; };
    const look = () => {
      if (asked.current) return;
      const line = b.getBoundingClientRect().top + (bar()?.offsetHeight ?? 0) + NEAR_PX;
      const end = b.scrollTop + b.clientHeight >= b.scrollHeight - 2;
      setAt(end ? ids[ids.length - 1]! : ids.filter((id) => (sec(id)?.getBoundingClientRect().top ?? Infinity) <= line).pop() ?? ids[0]!);
    };
    b.addEventListener('scroll', look, { passive: true });
    for (const e of ['touchstart', 'wheel', 'keydown'] as const) b.addEventListener(e, free, { passive: true });
    return () => {
      b.removeEventListener('scroll', look);
      for (const e of ['touchstart', 'wheel', 'keydown'] as const) b.removeEventListener(e, free);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const jump = (id: T) => {
    asked.current = id;
    setAt(id);
    bring(id, true);
    sec(id)?.querySelector<HTMLElement>('.st-group')?.focus({ preventScroll: true });
  };
  return [at, jump] as const;
}

export function JumpChips<T extends string>({ items, at, onJump }: { items: readonly Jump<T>[]; at: T; onJump: (id: T) => void }) {
  const row = useRef<HTMLDivElement>(null);
  // the lit chip stays in view in its own row
  useEffect(() => {
    const r = row.current, c = r?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!r || !c) return;
    const a = r.getBoundingClientRect(), b = c.getBoundingClientRect();
    r.scrollBy?.({ left: b.left + b.width / 2 - a.left - a.width / 2, behavior: motionOff() ? 'auto' : 'smooth' });
  }, [at]);
  return (
    <nav className="st-jump" aria-label="أقسام الإعدادات">
      <div className="st-jump-row" ref={row}>
        {items.map((x) => (
          <button key={x.id} type="button" aria-current={x.id === at ? 'true' : undefined} aria-label={x.warn ? `${x.name}، يحتاج انتباهك` : undefined}
            onClick={() => onJump(x.id)} data-testid={`st-go-${x.id}`}>{x.name}{x.warn && <i aria-hidden="true" />}</button>
        ))}
      </div>
    </nav>
  );
}
