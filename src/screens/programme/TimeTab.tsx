// «وقتي» (step S30): the third tab of «برنامجي», v23 `setTime` + `editorHTML` (reference/v23/index.html 1952–1964,
// 3078–3098, buttons 3100–3118, hold and drag 3120–3160, CSS 768–783 and 3404–3442). One flat page that scrolls
// (v23 `vflat`), three sections:
// «يومي»: bedtime, fixed work hours and work days;
// «تقسيم وقتي»: minutes a day for each of the 6 parts, with their own names, against the free time of the day;
// «يومك بالدقيقة»: the plan's pieces zone by zone. Hold a piece 0.6 s (or drag it from ⠿) and drop it in another
// zone; «قسّم» makes it two pieces (the new one flashes green), − / + 5 minutes, type a duration, «✕» removes a piece
// of a part that has more than one; «↺ توزيع تلقائي» goes back to the automatic plan; then the whole day.
// Saved as `plan.v1` (D-S30-1). Today's page shows each piece in its time as «برنامج الوقت».
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { dayAndPeriod } from '../../core/day';
import {
  buildPlan, dropPieces, genPieces, hm, labelOf, movePiece, PLAN_CATS, placePieces, reconcile, resetPieces, setDuration,
  ZONE_NAMES, ZONES, type PieceMove, type PlanBlock, type PlanCatId, type PlanCfg, type PlanZone,
} from '../../core/plan';
import type { CityId, PrayerOffsets } from '../../core/prayer-times';
import { toggle, type DayMarks } from '../../core/today';
import { loadMarks, saveMarks } from '../../storage/day-marks';
import { loadPlan, savePlan } from '../../storage/plan';
import type { Store } from '../../storage/store';
import { buzz, installHoldReorder, motionOff, Sheet } from '../../ui';
import { blockColor, PlanTimeline } from '../today/PlanTimeline';

const DAY_NAMES = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const WORK_DAYS = [1, 2, 3, 4, 5, 6, 0];
/** How long the new piece's green ring lasts (v23 `.plnew`, 1.2 s). */
export const PLNEW_MS = 1200;

function Grip() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <g fill="currentColor">
        <circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" />
        <circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" />
      </g>
    </svg>
  );
}

/** One part of «تقسيم وقتي»: its name (editable), its minutes, and its slider (saved when let go, as v23 `change`). */
function PartRow({ id, label, value, onValue, onLabel }: {
  id: PlanCatId; label: string; value: number; onValue: (v: number) => void; onLabel: (v: string) => void;
}) {
  const [v, setV] = useState(value);
  const [name, setName] = useState(label);
  useEffect(() => setV(value), [value]);
  useEffect(() => setName(label), [label]);
  const range = useRef<HTMLInputElement>(null);
  const live = useRef(onValue);
  live.current = onValue;
  useEffect(() => {
    const el = range.current;
    if (!el) return;
    const f = () => live.current(Number(el.value));
    el.addEventListener('change', f);
    return () => el.removeEventListener('change', f);
  }, []);
  return (
    <div className="cr" data-testid={`tgt-${id}`} style={{ '--c': blockColor(id) } as CSSProperties}>
      <div className="top">
        <span className="sw" aria-hidden="true" />
        <input type="text" value={name} maxLength={40} aria-label="اسم هذا الجانب" onChange={(e) => setName(e.target.value)}
          onBlur={() => { if (name !== label) onLabel(name); }}
          onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
        <span className="v num">{v} د</span>
      </div>
      <input ref={range} type="range" min={0} max={240} step={15} value={v} aria-label={`دقائق ${label}`}
        onChange={(e) => setV(Number(e.target.value))} />
    </div>
  );
}

export function TimeTab({
  store, city, offsets, now, onSaveFailed,
}: {
  store: Store;
  city: CityId;
  offsets: PrayerOffsets;
  now: Date;
  onSaveFailed: (failed: boolean) => void;
}) {
  const [cfg, setCfg] = useState<PlanCfg>(() => loadPlan(store));
  const { day, times } = dayAndPeriod(now, city, offsets);
  const dayKey = day.toDateString();
  const commit = (c: PlanCfg) => {
    setCfg(c);
    onSaveFailed(!savePlan(store, c).ok);
  };
  const pcs = useMemo(() => cfg.pcs ?? genPieces(day, times, cfg), [cfg, dayKey, times.fajr.getTime()]);
  const pl = useMemo(() => (cfg.pcs ? buildPlan(day, times, cfg) : placePieces(day, times, cfg, pcs)), [cfg, pcs]);
  const live = useRef({ cfg, pcs });
  live.current = { cfg, pcs };

  // the day's ticks, for «اليوم كاملاً»
  const [marks, setMarks] = useState<DayMarks>(() => loadMarks(store, day));
  const tick = (b: PlanBlock) => {
    const next = toggle(marks, b.id);
    setMarks(next);
    onSaveFailed(!saveMarks(store, day, next).ok);
  };
  const [fadl, setFadl] = useState<PlanBlock | null>(null);

  /* ---- «يومك بالدقيقة» ---- */
  const [flash, setFlash] = useState<string | null>(null);
  const zones = useRef<HTMLDivElement>(null);
  const move = (id: string, m: PieceMove) => {
    const r = movePiece(cfg, pcs, id, m);
    if (!r) return;
    buzz(12);
    commit(r.cfg);
    if (r.added) setFlash(r.added);
  };
  useLayoutEffect(() => {
    if (!flash) return;
    const row = zones.current?.querySelector<HTMLElement>(`.plr[data-row="${flash}"]`);
    if (row && typeof row.scrollIntoView === 'function') row.scrollIntoView({ block: 'nearest', behavior: motionOff() ? 'auto' : 'smooth' });
    const t = setTimeout(() => setFlash(null), PLNEW_MS);
    return () => clearTimeout(t);
  }, [flash]);
  useEffect(() => {
    const root = zones.current;
    if (!root) return;
    return installHoldReorder(root, {
      rows: '.plz > .plr',
      grip: '.plg',
      canPass: (sib, down, list) => !sib.classList.contains('pls') && (down || sib !== list.firstElementChild),
      onDrop: (_list, _keys, children) => {
        let z: PlanZone = ZONES[0]!;
        const order: [string, PlanZone][] = [];
        for (const ch of children) {
          if (!(ch instanceof HTMLElement)) continue;
          if (ch.classList.contains('plh')) z = ch.dataset['z'] as PlanZone;
          else if (ch.classList.contains('plr') && ch.dataset['row']) order.push([ch.dataset['row'], z]);
        }
        const l = live.current;
        flushSync(() => commit(dropPieces(l.cfg, l.pcs, order)));
      },
    });
  }, []);

  const used: Partial<Record<PlanZone, number>> = {};
  for (const b of pl.blocks) if (b.pc && b.z) used[b.z] = (used[b.z] ?? 0) + b.e - b.s;
  const cnt: Partial<Record<PlanCatId, number>> = {};
  for (const p of pcs) cnt[p.cat] = (cnt[p.cat] ?? 0) + 1;
  const totPcs = pcs.reduce((s, p) => s + p.d, 0);
  const totTgt = PLAN_CATS.reduce((s, x) => s + (cfg.tgt[x.id] || 0), 0);

  const zoneRows = ZONES.flatMap((z) => {
    const ps = pcs.filter((p) => p.z === z);
    const fr = pl.zfree[z] ?? 0;
    const out = [
      <div key={`h-${z}`} className="plh" data-z={z}>
        <b>{ZONE_NAMES[z]} <span>{hm(pl.zt[z])}</span></b>
        <small>{fr ? `متاح ${fr} د${used[z] ? ` · مشغول ${used[z]}` : ''}` : 'لا وقت حرّ هنا'}</small>
      </div>,
    ];
    if (!ps.length) out.push(<div key={`e-${z}`} className="plempty">اسحب جزءاً إلى هنا</div>);
    for (const p of ps) {
      const bs = pl.blocks.filter((b) => b.pc === p.id);
      const ov = pl.over[p.id];
      const name = labelOf(cfg, p.cat);
      out.push(
        <div key={p.id} className={`plr${flash === p.id ? ' plnew' : ''}`} data-row={p.id} style={{ '--c': blockColor(p.cat) } as CSSProperties}>
          <span className="plg" aria-hidden="true"><Grip /></span>
          <div className="pli">
            <b>{name}</b>
            <small>{bs.length ? bs.map((b, i) => (
              <span key={b.id}>{i ? ' · ' : ''}<bdi dir="ltr">{hm(b.s)} – {hm(b.e)}</bdi></span>
            )) : '—'}</small>
            {ov ? <em>لا يتّسع الوقت: ينقص {ov} د</em> : null}
          </div>
          <div className="plc">
            <button type="button" className="mini" aria-label="أنقص 5 دقائق" onClick={() => move(p.id, 'minus')}>−</button>
            <input key={`${p.id}-${p.d}`} type="number" inputMode="numeric" min={5} max={720} step={5} defaultValue={p.d}
              aria-label={`مدة ${name} بالدقائق`}
              onBlur={(e) => { const c = setDuration(cfg, pcs, p.id, Number(e.target.value)); if (c) commit(c); else e.target.value = String(p.d); }}
              onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
            <label>د</label>
            <button type="button" className="mini" aria-label="زد 5 دقائق" onClick={() => move(p.id, 'plus')}>+</button>
            <button type="button" className="plsp" disabled={p.d < 10} aria-label={`قسّم ${name} إلى جزأين`} onClick={() => move(p.id, 'split')}>✂ قسّم</button>
            {(cnt[p.cat] ?? 0) > 1 && <button type="button" className="plx" aria-label="احذف هذا الجزء" onClick={() => move(p.id, 'remove')}>✕</button>}
          </div>
        </div>,
      );
    }
    return out;
  });

  return (
    <div className="pg-flat" data-testid="pg-time">
      <section className="card pg-card pg-fs" data-testid="pg-day" aria-labelledby="pg-day-h">
        <h2 id="pg-day-h" className="title">يومي</h2>
        <p className="note">يبدأ يومك مع أذان الفجر. حدّد وقت نومك وأوقات عملك.</p>
        <label className="pg-field">
          <span>وقت النوم</span>
          <input type="time" value={cfg.sleep} onChange={(e) => { if (e.target.value) commit({ ...cfg, sleep: e.target.value }); }} />
        </label>
        <div className="pg-row">
          <span className="pg-name"><b>عندي عمل بأوقات ثابتة</b></span>
          <button type="button" role="switch" aria-checked={cfg.work.on} aria-label="عمل بأوقات ثابتة" className="pg-switch"
            onClick={() => commit({ ...cfg, work: { ...cfg.work, on: !cfg.work.on } })}>
            <i aria-hidden="true" />
          </button>
        </div>
        {cfg.work.on && (
          <>
            <label className="pg-field">
              <span>يبدأ العمل</span>
              <input type="time" value={cfg.work.from} onChange={(e) => { if (e.target.value) commit({ ...cfg, work: { ...cfg.work, from: e.target.value } }); }} />
            </label>
            <label className="pg-field">
              <span>ينتهي العمل</span>
              <input type="time" value={cfg.work.to} onChange={(e) => { if (e.target.value) commit({ ...cfg, work: { ...cfg.work, to: e.target.value } }); }} />
            </label>
            <div className="pg-field pg-wdays">
              <span>أيام العمل</span>
              <div className="days" role="group" aria-label="أيام العمل">
                {WORK_DAYS.map((d) => {
                  const on = cfg.work.days.includes(d);
                  return (
                    <button key={d} type="button" aria-pressed={on}
                      onClick={() => commit({ ...cfg, work: { ...cfg.work, days: on ? cfg.work.days.filter((x) => x !== d) : [...new Set([...cfg.work.days, d])] } })}>
                      {DAY_NAMES[d]}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </section>

      <section className="card pg-card pg-fs" data-testid="pg-parts" aria-labelledby="pg-parts-h">
        <h2 id="pg-parts-h" className="title">تقسيم وقتي</h2>
        <p className="note">كم دقيقة تريد كل يوم لكل جانب؟ يوزّعها التطبيق حول الصلوات في أنسب الأوقات.</p>
        <div>
          {PLAN_CATS.map((x) => (
            <PartRow key={x.id} id={x.id} label={labelOf(cfg, x.id)} value={cfg.tgt[x.id] || 0}
              onValue={(v) => { const c = live.current.cfg; commit(reconcile({ ...c, tgt: { ...c.tgt, [x.id]: v } })); }}
              onLabel={(v) => {
                const c = live.current.cfg;
                const t = v.trim().slice(0, 40);
                const lbl = { ...c.lbl };
                if (t) lbl[x.id] = t; else delete lbl[x.id];
                commit({ ...c, lbl });
              }} />
          ))}
        </div>
        <div className={`tot${totTgt > pl.free ? ' over' : ''}`} data-testid="pg-tot">
          <span>المجموع: <b className="num">{totTgt}</b> د</span>
          <span>الوقت المتاح اليوم: <b className="num">{pl.free}</b> د</span>
        </div>
      </section>

      <section className="card pg-card pg-fs pled" data-testid="pg-plan" aria-labelledby="pg-plan-h">
        <h2 id="pg-plan-h" className="title">يومك بالدقيقة</h2>
        <p className="note">اضغط مطوّلاً على أي جزء (أو اسحبه من ⠿) ثم ضعه حيث تريد. الزر الأخضر «قسّم» يجعله جزأين تضع كل واحد في وقت، و− / + لتغيير المدة.</p>
        <div className="plz" id="plz" ref={zones}>
          {zoneRows}
          <div className="pls">النوم<span>{hm(pl.SL)}</span></div>
        </div>
        <div className="plft">
          <span>المجموع <b className="num">{totPcs}</b> د من <b className="num">{pl.free}</b> د متاحة</span>
          {cfg.pcs && <button type="button" className="edb" onClick={() => { buzz(12); commit(resetPieces(cfg)); }}>↺ توزيع تلقائي</button>}
        </div>
        <details className="plfull">
          <summary>اليوم كاملاً مع الصلوات والعمل</summary>
          <PlanTimeline blocks={pl.blocks} marks={marks} onTick={tick} onFadl={setFadl} />
        </details>
      </section>

      <Sheet open={!!fadl} title={fadl?.t ?? ''} onClose={() => setFadl(null)}>
        {fadl?.f && <p className="tk-fadl-full"><b>الفضل:</b> {fadl.f}{fadl.source ? <small> ({fadl.source})</small> : null}</p>}
      </Sheet>
    </div>
  );
}
