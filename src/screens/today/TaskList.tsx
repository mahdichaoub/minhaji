// The list view of one time (MK3.1, v23 `renderVList` 1737–1750, `actHTML` 2736–2790):
// each act on its own line, a list of adhkar as one line that opens, the act now highlighted (MK5.2).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { groupKey } from '../../core/order';
import { doneCount, unitDone, type DayMarks, type Unit } from '../../core/today';
import { Icon, installHoldReorder } from '../../ui';
import { motionOff } from '../../ui/frame';
import { isWird, wirdLine, type WirdQuran } from './quranWird';

type Row = { kind: 'one'; unit: Unit } | { kind: 'group'; id: string; title: string; units: Unit[] };

/** Units in order, the entries of one list kept together under their list. */
export function rowsOf(units: readonly Unit[]): Row[] {
  const rows: Row[] = [];
  for (const u of units) {
    if (!u.parentId) { rows.push({ kind: 'one', unit: u }); continue; }
    const last = rows[rows.length - 1];
    if (last?.kind === 'group' && last.id === u.parentId) last.units.push(u);
    else rows.push({ kind: 'group', id: u.parentId, title: u.parentTitle ?? u.title, units: [u] });
  }
  return rows;
}

export function TaskList({
  units, marks, quote, doneTitle, missedPrayer, focus, openGroups, onToggleGroup, onTap, onTapGroup, onOpen, hour = null,
  orderKey, onReorder, hint = false, plan = null, quran = null,
}: {
  units: readonly Unit[];
  marks: DayMarks;
  quote?: string;
  doneTitle: string | null;
  missedPrayer: string | null;
  focus: string | null;
  openGroups: ReadonlySet<string>;
  onToggleGroup: (id: string) => void;
  onTap: (u: Unit) => void;
  onTapGroup: (id: string) => void;
  onOpen: (u: Unit) => void;
  /** today's Quran pages, for the Quran wird's line (S25, v23 rowHTML) */
  quran?: WirdQuran | null;
  /** «ذكر هذه الساعة» (S06), shown first while an hour is open */
  hour?: ReactNode;
  /** The key this time's order is saved under (its id); its lists use `g:<list id>`. */
  orderKey?: string;
  /** Hold a row 0.6 s and drag it (S22, v23); called with the list's key and its new order. */
  onReorder?: (key: string, ids: string[]) => void;
  /** v23's one-time hint under the list. */
  hint?: boolean;
  /** «برنامج الوقت» (S30), under the acts. */
  plan?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const live = useRef({ orderKey, onReorder, openGroups, onToggleGroup });
  live.current = { orderKey, onReorder, openGroups, onToggleGroup };
  const canReorder = !!onReorder && !!orderKey;
  useEffect(() => {
    const root = box.current;
    if (!root || !canReorder) return;
    return installHoldReorder(root, {
      rows: '.tk-rows > li[data-row]',
      onLift: (row) => {
        const id = row.dataset['row'];
        const l = live.current;
        if (id && row.classList.contains('tk-group') && l.openGroups.has(id)) flushSync(() => l.onToggleGroup(id));
      },
      onDrop: (list, keys) => {
        const l = live.current;
        const grp = list.closest<HTMLElement>('li.tk-group');
        const key = list.classList.contains('tk-sub-rows') && grp?.dataset['row'] ? groupKey(grp.dataset['row']) : l.orderKey;
        if (key && l.onReorder) flushSync(() => l.onReorder!(key, keys));
      },
    });
  }, [canReorder]);
  useEffect(() => {
    if (!focus) return;
    const el = box.current?.querySelector<HTMLElement>(`[data-row="${focus}"]`);
    if (!el) return;
    if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'center', behavior: motionOff() ? 'auto' : 'smooth' });
    // v23 focusTask (line 1804): the row flashes saffron for 2.4 s.
    el.classList.remove('is-hl');
    void el.offsetWidth;
    el.classList.add('is-hl');
    const t = setTimeout(() => el.classList.remove('is-hl'), 2400);
    return () => clearTimeout(t);
  }, [focus]);

  return (
    <div className="tk-list" ref={box} data-testid="task-list">
      {missedPrayer && <p className="tk-missed" role="note">{`لم تسجّل صلاة ${missedPrayer} بعد. إن صلّيتها فاضغط عليها.`}</p>}
      {doneTitle && <p className="tk-done-all" role="status">{doneTitle}</p>}
      {hour}
      {/* v23 rowIn: a new time draws a new list, so its rows rise in one after another */}
      <ol className="tk-rows" key={orderKey ?? 'rows'}>
        {rowsOf(units).map((r, i) => r.kind === 'one' ? (
          <li key={r.unit.id} data-row={r.unit.id} style={{ '--i': i } as CSSProperties} className={rowClass(unitDone(r.unit, marks), r.unit, focus === r.unit.id)}>
            <ActRow u={r.unit} marks={marks} onTap={onTap} onOpen={onOpen} quran={quran} />
          </li>
        ) : (
          <GroupRow
            key={r.id}
            id={r.id}
            i={i}
            title={r.title}
            units={r.units}
            marks={marks}
            focus={focus === r.id}
            open={openGroups.has(r.id)}
            onToggle={() => onToggleGroup(r.id)}
            onTap={onTap}
            onTapGroup={() => onTapGroup(r.id)}
            onOpen={onOpen}
          />
        ))}
      </ol>
      {hint && canReorder && units.length > 1 && <p className="tk-hint">اضغط مطوّلاً على أي عمل واسحبه لتغيير الترتيب</p>}
      {plan}
      {quote && <p className="tk-quote text">{quote}</p>}
    </div>
  );
}

const rowClass = (done: boolean, u: Unit | null, focus: boolean) =>
  `tk-row ${done ? 'is-done' : ''} ${u?.fard ? 'is-fard' : ''} ${focus ? 'is-focus' : ''}`.replace(/\s+/g, ' ').trim();

function ActRow({ u, marks, onTap, onOpen, quran = null }: { u: Unit; marks: DayMarks; onTap: (u: Unit) => void; onOpen: (u: Unit) => void; quran?: WirdQuran | null }) {
  const done = unitDone(u, marks);
  const sub = quran && isWird(u) && !done ? wirdLine(quran) : u.sub;
  const c = doneCount(u, marks);
  return (
    <>
      {u.target > 1 ? (
        <button type="button" className={`tk-count ${done ? 'is-done' : ''}`} onClick={() => onTap(u)} aria-label={`${u.title}: اضغط مع كل ذكر، ${c} من ${u.target}`}>
          {done ? <Icon name="check" size={22} /> : <b className="num">{c}<small>/{u.target}</small></b>}
        </button>
      ) : (
        <button type="button" className={`tk-check ${done ? 'is-done' : ''}`} role="checkbox" aria-checked={done} aria-label={u.title} onClick={() => onTap(u)}>
          <Icon name="check" size={22} />
        </button>
      )}
      <button type="button" className="tk-body" onClick={() => onOpen(u)} aria-label={`${u.title}: الذكر والفضل`}>
        <b className="tk-title">{u.title}</b>
        {sub && <span className="tk-sub">{sub}</span>}
      </button>
    </>
  );
}

function GroupRow({
  id, i, title, units, marks, focus, open, onToggle, onTap, onTapGroup, onOpen,
}: {
  id: string; i: number; title: string; units: Unit[]; marks: DayMarks; focus: boolean; open: boolean;
  onToggle: () => void; onTap: (u: Unit) => void; onTapGroup: () => void; onOpen: (u: Unit) => void;
}) {
  const done = units.filter((u) => unitDone(u, marks)).length;
  const all = done === units.length;
  return (
    <li data-row={id} style={{ '--i': i } as CSSProperties} className={`${rowClass(all, null, focus)} tk-group ${open ? 'is-open' : ''}`}>
      <div className="tk-group-head">
        <button type="button" className={`tk-check ${all ? 'is-done' : ''}`} role="checkbox" aria-checked={all ? true : done ? 'mixed' : false} aria-label={title} onClick={onTapGroup}>
          <Icon name="check" size={22} />
        </button>
        <button type="button" className="tk-body" aria-expanded={open} onClick={onToggle}>
          <b className="tk-title">{title}</b>
          <span className="tk-sub">{`${done} من ${units.length}`}</span>
        </button>
        <span className="tk-chev" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
      </div>
      <Subs open={open}>
        <ol className="tk-rows tk-sub-rows" aria-label={title}>
          {units.map((u) => (
            <li key={u.id} data-row={u.id} className={rowClass(unitDone(u, marks), u, false)}>
              <ActRow u={u} marks={marks} onTap={onTap} onOpen={onOpen} />
            </li>
          ))}
        </ol>
      </Subs>
    </li>
  );
}

/** v23 group open/close (.subs, reference lines 640–642): the entries grow open from nothing in 0.35 s and fold
 * shut the same way; the chevron turns over in 0.3 s. Closed, the entries leave the page (after the fold). */
export const SUBS_MS = 350;
function Subs({ open, children }: { open: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(open);
  const [on, setOn] = useState(open);
  useLayoutEffect(() => {
    if (open) {
      if (on) return; // shown open from the start
      setShown(true);
      if (motionOff()) { setOn(true); return; }
      let b = 0;
      const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setOn(true)); });
      return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
    }
    if (!shown) return; // closed from the start
    setOn(false);
    // a held group (lifted to move) folds at once, so the rows below can be measured
    if (motionOff() || box.current?.closest('.is-holding')) { setShown(false); return; }
    const t = setTimeout(() => setShown(false), SUBS_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  if (!shown) return null;
  return <div ref={box} className={`tk-subs${on ? ' is-on' : ''}`} inert={!open || undefined}><div>{children}</div></div>;
}
