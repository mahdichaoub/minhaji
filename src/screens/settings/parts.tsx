// The parts every «الإعدادات» page is built from (D-SET-1): a card with a title, a switch row (the whole row is the
// target), a row of choices, a − / + row, a row that leads to another page, and a fold for what few people need.
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon, IconButton, type IconName } from '../../ui';

/** One part of the page (D-EASY-5): its name, then its cards. The chips jump to it. */
export function Group({ sec, title, children }: { sec: string; title: string; children: ReactNode }) {
  const h = useId();
  return (
    <section className="st-sec" data-sec={sec} data-testid={`st-sec-${sec}`} aria-labelledby={h}>
      <h2 id={h} className="st-group" tabIndex={-1}>{title}</h2>
      {children}
    </section>
  );
}

/** A card; without a title it belongs to its group's name. */
export function Section({ title, note, children, id }: { title?: string; note?: string; children: ReactNode; id?: string }) {
  const h = useId();
  return (
    <section className="card st-card" aria-labelledby={title ? h : undefined} data-testid={id}>
      {title && <h3 id={h} className="title">{title}</h3>}
      {note && <p className="note">{note}</p>}
      {children}
    </section>
  );
}

export function SwitchRow({ name, small, on, onChange, disabled, busy, id }: {
  name: string; small?: ReactNode; on: boolean; onChange: () => void; disabled?: boolean; busy?: boolean; id?: string;
}) {
  const s = useId();
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={name} aria-describedby={small ? s : undefined} aria-busy={busy || undefined}
      className="st-row st-switch" disabled={disabled} onClick={onChange} data-testid={id}>
      <span className="st-text"><b>{name}</b>{small && <small id={s}>{small}</small>}</span>
      <i aria-hidden="true" />
    </button>
  );
}

/** One choice out of a few; a tap saves it at once. */
export function Choices<T extends string | number>({ name, small, items, value, onPick, cols = 3, id }: {
  name: string; small?: string; items: readonly (readonly [T, string])[]; value: T; onPick: (v: T) => void; cols?: 2 | 3; id?: string;
}) {
  const h = useId();
  return (
    <div className="st-choice" role="group" aria-labelledby={h} data-testid={id}>
      <span className="st-text"><b id={h}>{name}</b>{small && <small>{small}</small>}</span>
      <div className={`st-chips is-${cols}`}>
        {items.map(([v, n]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>{n}</button>)}
      </div>
    </div>
  );
}

/** D-EASY-10: holding − or + goes on by itself after this long, one step each `HOLD_EVERY_MS`. */
export const HOLD_AFTER_MS = 450;
export const HOLD_EVERY_MS = 110;

/** A tap is one step; holding repeats until the finger lifts, slides away, or the limit is reached. */
function StepButton({ onStep, disabled, ...rest }: { icon: IconName; label: string; disabled: boolean; onStep: () => void }) {
  const step = useRef(onStep);
  step.current = onStep;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  const stop = () => clearTimeout(timer.current);
  // at the limit the button turns off, and a button that is off never hears the finger lift
  useEffect(() => { if (disabled) clearTimeout(timer.current); }, [disabled]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = () => { held.current = true; step.current(); timer.current = setTimeout(go, HOLD_EVERY_MS); };
  return (
    <IconButton {...rest} disabled={disabled}
      onPointerDown={(e) => { stop(); held.current = false; if (e.button === 0) timer.current = setTimeout(go, HOLD_AFTER_MS); }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
      // the click that ends a hold is not one more step
      onClick={() => { stop(); if (held.current) held.current = false; else step.current(); }} />
  );
}

export function StepRow({ name, small, value, less, more, onStep, min = false, max = false, id }: {
  name: string; small?: ReactNode; value: string; less: string; more: string; onStep: (d: 1 | -1) => void; min?: boolean; max?: boolean; id?: string;
}) {
  return (
    <div className="st-row" role="group" aria-label={name} data-testid={id}>
      <span className="st-text"><b>{name}</b>{small && <small>{small}</small>}</span>
      <span className="st-step">
        <StepButton icon="minus" label={less} disabled={min} onStep={() => onStep(-1)} />
        <b className="num" aria-live="polite">{value}</b>
        <StepButton icon="plus" label={more} disabled={max} onStep={() => onStep(1)} />
      </span>
    </div>
  );
}

/** A row that opens another page: its icon, its name, a short line, the value now, and the arrow. */
export function LinkRow({ icon, name, small, value, warn, onOpen, id }: {
  icon?: IconName; name: string; small?: string; value?: string | undefined; warn?: boolean; onOpen: () => void; id?: string;
}) {
  return (
    <button type="button" className="st-row st-link" onClick={onOpen} data-testid={id}>
      {icon && <span className="st-icon" aria-hidden="true"><Icon name={icon} /></span>}
      <span className="st-text"><b>{name}</b>{small && <small>{small}</small>}</span>
      {value && <span className={`st-value${warn ? ' is-warn' : ''}`}>{value}</span>}
      <span className="st-go" aria-hidden="true"><Icon name="next" size={20} /></span>
    </button>
  );
}

/** What few people change, closed until asked for. */
export function Fold({ title, small, children, id, inner = false }: { title: string; small?: string; children: ReactNode; id?: string; /** inside another card */ inner?: boolean }) {
  return (
    <details className={`st-fold${inner ? ' is-inner' : ' card st-card'}`} data-testid={id}>
      <summary>
        <span className="st-text"><b>{title}</b>{small && <small>{small}</small>}</span>
        <span className="st-go" aria-hidden="true"><Icon name="next" size={20} /></span>
      </summary>
      <div className="st-fold-in">{children}</div>
    </details>
  );
}
