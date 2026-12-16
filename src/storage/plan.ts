/**
 * «وقتي» record (step S30), saved with a version number (R03): `plan.v1` = v23's `cfg.sleep`, `cfg.work`, `cfg.tgt`,
 * `cfg.lbl` and `cfg.pcs`, checked as v23's `normCfg` checks them (reference/v23/index.html 1478–1495). Before the
 * first save, a v23 backup's values kept by the import (S15, `v23.rest`) are used. Missing or unreadable = v23's
 * defaults; each part is checked on its own, so one bad entry never loses the rest.
 */
import { DEFAULT_PLAN, PLAN_CATS, ZONES, type Piece, type PlanCatId, type PlanCfg, type PlanZone } from '../core/plan';
import { V23_REST_KEY } from './backup';
import type { SaveResult, Store } from './store';

export const PLAN_KEY = 'plan.v1';
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const HM = /^\d\d:\d\d$/;

export function cleanPlan(c: unknown): PlanCfg {
  const d: PlanCfg = { ...DEFAULT_PLAN, work: { ...DEFAULT_PLAN.work, days: [...DEFAULT_PLAN.work.days] }, tgt: { ...DEFAULT_PLAN.tgt }, lbl: {} };
  if (!isObj(c)) return d;
  if (typeof c.sleep === 'string' && HM.test(c.sleep)) d.sleep = c.sleep;
  if (isObj(c.work)) {
    const w = c.work;
    d.work.on = !!w.on;
    if (typeof w.from === 'string' && HM.test(w.from)) d.work.from = w.from;
    if (typeof w.to === 'string' && HM.test(w.to)) d.work.to = w.to;
    if (Array.isArray(w.days)) d.work.days = [...new Set(w.days.map(Number).filter((x) => Number.isInteger(x) && x >= 0 && x < 7))];
  }
  if (isObj(c.tgt)) for (const x of PLAN_CATS) { const v = c.tgt[x.id]; if (v != null) d.tgt[x.id] = Math.max(0, Math.min(300, Number(v) || 0)); }
  if (isObj(c.lbl)) for (const [k, v] of Object.entries(c.lbl))
    if (typeof v === 'string' && v.trim() && (k === 'work' || PLAN_CATS.some((x) => x.id === k))) d.lbl[k as PlanCatId | 'work'] = v.slice(0, 40);
  if (Array.isArray(c.pcs)) {
    const ids = PLAN_CATS.map((x) => x.id as string);
    const pcs: Piece[] = c.pcs.filter((q): q is Record<string, unknown> => isObj(q) && ids.includes(String(q.cat)) && ZONES.includes(q.z as PlanZone))
      .slice(0, 80)
      .map((q) => ({
        id: String(q.id ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 20) || 'pc' + Math.random().toString(36).slice(2, 8),
        cat: q.cat as PlanCatId,
        d: Math.max(5, Math.min(720, Math.round(Number(q.d)) || 30)),
        z: q.z as PlanZone,
      }));
    d.pcs = pcs;
    for (const x of PLAN_CATS) d.tgt[x.id] = pcs.filter((q) => q.cat === x.id).reduce((t, q) => t + q.d, 0);
  }
  return d;
}

export function loadPlan(store: Store): PlanCfg {
  const v = store.get<unknown>(PLAN_KEY);
  if (v !== undefined && v !== null) return cleanPlan(v);
  const rest = store.get<unknown>(V23_REST_KEY);
  if (!isObj(rest)) return cleanPlan(null);
  const c: Record<string, unknown> = {};
  for (const k of ['sleep', 'work', 'tgt', 'lbl', 'pcs']) if (rest[`cfg.${k}`] !== undefined) c[k] = rest[`cfg.${k}`];
  return cleanPlan(c);
}

export const savePlan = (store: Store, p: PlanCfg): SaveResult => store.set(PLAN_KEY, p);
