/**
 * «وقتي»: the day plan, minute by minute (step S30). Pure: no storage, no clock (the day and its prayer times come in).
 * Kept from v23 (`reference/v23/index.html`):
 * - 1536–1568 the first `buildPlan` (here `autoPlan`): the 5 prayers as fixed blocks (Fajr 40, Dhuhr 30 or 60 on
 *   Friday «صلاة الجمعة», Asr 20, Maghrib 25, Isha 30 minutes), work cut around them on work days, then each part
 *   placed in the free gaps of its preferred zones, in steps of 5 minutes and never under 10, up to bedtime;
 * - 3020–3076 the final plan with movable pieces: `frame`, `placePieces`, `genPcs`, `syncTgt`, `reconcile`, and the
 *   final `buildPlan` (pieces once you have moved, split or changed one; the automatic plan before that);
 * - 3105–3118 and 3141–3145 the editor's moves: − / + 5 minutes, «قسّم», «✕», type a duration, drop in another zone.
 * Rows of the plan become acts of their prayer time in «اليوم» (v23 `planItems`, 1569).
 */
import { planWords, type Period, type PlanCatId, type PlanZone, type ScheduleItem } from '../content';
import { NIGHT_AFTER_ISHA_MIN, type PeriodId } from './day';
import type { PrayerTimes } from './prayer-times';
import { PRAYER_NAMES } from './time-words';
import { hmToMinutes, minutesToHM, toMinutes } from './time';

export type { PlanCatId, PlanZone };
export const PLAN_CATS = planWords.cats;
export const ZONES: readonly PlanZone[] = planWords.zones;
export const ZONE_NAMES = planWords.zone_names;
const PDUR = planWords.pdur;

/** A movable piece of a part (v23 `cfg.pcs` entry): `d` minutes of part `cat`, placed from zone `z`. */
export interface Piece { id: string; cat: PlanCatId; d: number; z: PlanZone }

/** The plan settings (v23 `cfg.sleep`, `cfg.work`, `cfg.tgt`, `cfg.lbl`, `cfg.pcs`). */
export interface PlanCfg {
  sleep: string;
  work: { on: boolean; from: string; to: string; days: number[] };
  /** Minutes a day for each part. */
  tgt: Record<PlanCatId, number>;
  /** Your own names for the parts (and `work`). */
  lbl: Partial<Record<PlanCatId | 'work', string>>;
  /** The pieces, once you have moved, split or changed one; absent = the automatic plan. */
  pcs?: Piece[];
}

/** v23 `DEFCFG`. */
export const DEFAULT_PLAN: PlanCfg = {
  sleep: '22:30',
  work: { on: true, from: '09:00', to: '17:00', days: [1, 2, 3, 4, 5] },
  tgt: { din: 60, ahl: 90, sport: 45, read: 30, nafs: 30, proj: 90 },
  lbl: {},
};

export type BlockCat = PlanCatId | 'salat' | 'work' | 'free' | 'sleep';
export interface PlanBlock {
  /** Start and end, minutes from midnight (may pass 1440 after midnight). */
  s: number;
  e: number;
  cat: BlockCat;
  t: string;
  sub: string;
  /** The zone it was placed in (parts only). */
  z?: PlanZone;
  /** The piece it comes from (final plan only). */
  pc?: string;
  /** Its prayer time in «اليوم». */
  pid: PeriodId;
  /** Its id as an act: `pl_<cat>_<start>`. */
  id: string;
  f?: string;
  source?: string | null;
}

export interface Plan {
  blocks: PlanBlock[];
  /** Free minutes of the day (between prayers, work and bedtime). */
  free: number;
  F: number;
  SL: number;
  /** Minutes of a piece that do not fit in the day. */
  over: Record<string, number>;
  /** Free minutes in each zone. */
  zfree: Partial<Record<PlanZone, number>>;
  /** When each zone starts. */
  zt: Record<PlanZone, number>;
}

const isPart = (c: BlockCat): c is PlanCatId => PLAN_CATS.some((x) => x.id === c);
export const catOf = (id: PlanCatId) => PLAN_CATS.find((x) => x.id === id)!;
/** The name of a part: yours, or v23's (v23 `lblOf`). */
export const labelOf = (cfg: PlanCfg, id: PlanCatId): string => cfg.lbl[id] || catOf(id).nm;
export const hm = minutesToHM;

interface Gap { s: number; e: number; z: PlanZone; cur: number }
interface Frame { fixed: PlanBlock[]; gaps: Gap[]; F: number; SL: number; Z: number; A: number; M: number; I: number; zt: Record<PlanZone, number> }
type Raw = Omit<PlanBlock, 'pid' | 'id'>;

/** The day's frame: prayers, work, the free gaps cut at each zone (v23 `frame`, 3021). */
function frame(day: Date, t: PrayerTimes, cfg: PlanCfg): Frame {
  const fri = day.getDay() === 5;
  const F = toMinutes(t.fajr), SR = toMinutes(t.sunrise), Z = toMinutes(t.dhuhr), A = toMinutes(t.asr);
  const M = toMinutes(t.maghrib), I = toMinutes(t.isha);
  let SL = hmToMinutes(cfg.sleep);
  if (SL < F) SL += 1440;
  const fixed: Raw[] = [];
  for (const [k, s] of [['fajr', F], ['dhuhr', Z], ['asr', A], ['maghrib', M], ['isha', I]] as const) {
    const juma = k === 'dhuhr' && fri;
    fixed.push({ s, e: s + (juma ? 60 : PDUR[k]), cat: 'salat', t: juma ? 'صلاة الجمعة' : 'صلاة ' + PRAYER_NAMES[k], sub: 'الفريضة وسنتها وأذكارها' });
  }
  const occ: [number, number][] = fixed.map((b) => [b.s, b.e]);
  if (cfg.work.on && cfg.work.days.includes(day.getDay())) {
    const ws = hmToMinutes(cfg.work.from);
    let we = hmToMinutes(cfg.work.to);
    if (we <= ws) we += 1440;
    let segs: [number, number][] = [[ws, we]];
    for (const [a, b] of occ) {
      const n: [number, number][] = [];
      for (const [x, y] of segs) {
        if (b <= x || a >= y) n.push([x, y]);
        else { if (a > x) n.push([x, a]); if (b < y) n.push([b, y]); }
      }
      segs = n;
    }
    for (const [x, y] of segs) if (y - x >= 10) { fixed.push({ s: x, e: y, cat: 'work', t: cfg.lbl.work || 'العمل', sub: '' }); occ.push([x, y]); }
  }
  occ.sort((a, b) => a[0] - b[0]);
  const gaps: { s: number; e: number }[] = [];
  let c = F;
  for (const [a, b] of occ) { if (a - c >= 10 && c < SL) gaps.push({ s: c, e: Math.min(a, SL) }); c = Math.max(c, b); }
  if (SL - c >= 10) gaps.push({ s: c, e: SL });
  const zone = (m: number): PlanZone => m < SR + 20 ? 'fajr' : m < Z ? 'morning' : m < A ? 'dhuhr' : m < M ? 'asr' : m < I ? 'maghrib' : 'isha';
  const cuts = [SR + 20, Z, A, M, I];
  const sg: Gap[] = [];
  for (const g of gaps) {
    let s = g.s;
    for (const c2 of cuts) if (c2 > s && c2 < g.e) { if (c2 - s >= 10) sg.push({ s, e: c2, z: zone(s), cur: s }); s = c2; }
    if (g.e - s >= 10) sg.push({ s, e: g.e, z: zone(s), cur: s });
  }
  return { fixed: fixed as PlanBlock[], gaps: sg, F, SL, Z, A, M, I, zt: { fajr: F, morning: SR + 20, dhuhr: Z, asr: A, maghrib: M, isha: I } };
}

/** Free time, bedtime, sorting, prayer time, id and virtue of each block (shared end of both plans). */
function finish(fr: Frame, out: Raw[]): PlanBlock[] {
  for (const g of fr.gaps) if (g.e - g.cur >= 15) out.push({ s: g.cur, e: g.e, cat: 'free', t: 'وقت حرّ', sub: 'لما يستجدّ، أو ذكر وراحة' });
  out.push({ s: fr.SL, e: fr.SL, cat: 'sleep', t: 'النوم', sub: 'على وضوء وبعد أذكار النوم' });
  out.sort((a, b) => a.s - b.s);
  const { Z, A, M, I } = fr;
  const pidOf = (m: number): PeriodId => m < Z ? 'fajr' : m < A ? 'dhuhr' : m < M ? 'asr' : m < I ? 'maghrib' : m < I + NIGHT_AFTER_ISHA_MIN ? 'isha' : 'nawm';
  return out.map((b) => {
    const v = b.cat === 'din' && b.z === 'fajr' ? planWords.virtues.din_fajr : b.cat === 'ahl' ? planWords.virtues.ahl : null;
    return { ...b, pid: pidOf(b.s), id: `pl_${b.cat}_${b.s}`, ...(v ? { f: v.f, source: v.source } : {}) };
  });
}

/** The automatic plan (v23's first `buildPlan`, 1538): each part in the free gaps of its preferred zones. */
export function autoPlan(day: Date, t: PrayerTimes, cfg: PlanCfg): Plan {
  const fr = frame(day, t, cfg);
  const out: Raw[] = fr.fixed.slice();
  for (const ct of PLAN_CATS) {
    let rem = cfg.tgt[ct.id] || 0;
    for (const z of ct.pref) {
      if (rem < 10) break;
      for (const g of fr.gaps) {
        if (rem < 10) break;
        if (g.z !== z) continue;
        const free = g.e - g.cur;
        if (free < 10) continue;
        let take = Math.min(rem, free);
        take -= take % 5;
        if (take < 10) continue;
        out.push({ s: g.cur, e: g.cur + take, cat: ct.id, t: labelOf(cfg, ct.id), sub: '', z: g.z });
        g.cur += take;
        rem -= take;
      }
    }
  }
  const zfree: Partial<Record<PlanZone, number>> = {};
  for (const g of fr.gaps) zfree[g.z] = (zfree[g.z] ?? 0) + g.e - g.s;
  return { blocks: finish(fr, out), free: fr.gaps.reduce((s, g) => s + g.e - g.s, 0), F: fr.F, SL: fr.SL, over: {}, zfree, zt: fr.zt };
}

/** The pieces of the automatic plan: neighbouring rows of one part in one zone become one piece (v23 `genPcs`, 3058). */
export function genPieces(day: Date, t: PrayerTimes, cfg: PlanCfg): Piece[] {
  const arr: (Piece & { _e: number })[] = [];
  for (const b of autoPlan(day, t, cfg).blocks) {
    if (!isPart(b.cat)) continue;
    const z = b.z ?? 'morning';
    const l = arr[arr.length - 1];
    if (l && l.cat === b.cat && l.z === z && l._e === b.s) { l.d += b.e - b.s; l._e = b.e; }
    else arr.push({ id: 'a' + arr.length, cat: b.cat, d: b.e - b.s, z, _e: b.e });
  }
  return arr.map(({ _e, ...p }) => p);
}

/** Each part's minutes from its pieces (v23 `syncTgt`, 3062). */
export function syncTargets(cfg: PlanCfg, pcs: Piece[]): PlanCfg {
  const tgt = { ...cfg.tgt };
  for (const x of PLAN_CATS) tgt[x.id] = pcs.filter((p) => p.cat === x.id).reduce((s, p) => s + p.d, 0);
  return { ...cfg, tgt, pcs };
}

/**
 * When a part's minutes were changed with its slider, its pieces follow (v23 `reconcile`, 3063): more minutes go to
 * its last piece (or a new piece in its first zone), fewer come off its last pieces (a piece under 5 minutes goes).
 */
export function reconcile(cfg: PlanCfg, newId: () => string = randomId): PlanCfg {
  if (!cfg.pcs) return cfg;
  const pcs = cfg.pcs.map((p) => ({ ...p }));
  let ch = false;
  for (const x of PLAN_CATS) {
    const want = Math.max(0, Number(cfg.tgt[x.id]) || 0);
    const mine = pcs.filter((p) => p.cat === x.id);
    const have = mine.reduce((s, p) => s + p.d, 0);
    if (want === have) continue;
    ch = true;
    if (want > have) {
      const l = mine[mine.length - 1];
      if (l) l.d += want - have;
      else pcs.push({ id: newId(), cat: x.id, d: want - have, z: x.pref[0]! });
    } else {
      let need = have - want;
      for (let i = mine.length - 1; i >= 0 && need > 0; i--) {
        const p = mine[i]!, cut = Math.min(need, p.d);
        p.d -= cut;
        need -= cut;
        if (p.d < 5) pcs.splice(pcs.indexOf(p), 1);
      }
    }
  }
  return ch ? syncTargets(cfg, pcs) : cfg;
}

/** The plan from the pieces, zone after zone; a piece that does not fit in its zone runs on into the next (v23 `placePieces`, 3040). */
export function placePieces(day: Date, t: PrayerTimes, cfg: PlanCfg, pcs: readonly Piece[]): Plan {
  const fr = frame(day, t, cfg);
  const out: Raw[] = fr.fixed.slice();
  const over: Record<string, number> = {};
  const zfree: Partial<Record<PlanZone, number>> = {};
  for (const g of fr.gaps) zfree[g.z] = (zfree[g.z] ?? 0) + g.e - g.s;
  for (const z of ZONES) {
    const zi = ZONES.indexOf(z);
    for (const pc of pcs.filter((p) => p.z === z)) {
      let rem = pc.d;
      for (const g of fr.gaps) {
        if (rem <= 0) break;
        if (ZONES.indexOf(g.z) < zi) continue;
        const free = g.e - g.cur;
        if (free < 5) continue;
        const take = Math.min(rem, free);
        out.push({ s: g.cur, e: g.cur + take, cat: pc.cat, t: labelOf(cfg, pc.cat), sub: '', z: g.z, pc: pc.id });
        g.cur += take;
        rem -= take;
      }
      if (rem > 0) over[pc.id] = rem;
    }
  }
  return { blocks: finish(fr, out), free: fr.gaps.reduce((s, g) => s + g.e - g.s, 0), F: fr.F, SL: fr.SL, over, zfree, zt: fr.zt };
}

/** Today's plan (v23's final `buildPlan`, 3068): the pieces if you have any (after the sliders are applied), else the automatic plan. */
export function buildPlan(day: Date, t: PrayerTimes, cfg: PlanCfg): Plan {
  if (!cfg.pcs) return autoPlan(day, t, cfg);
  return placePieces(day, t, cfg, reconcile(cfg).pcs ?? []);
}

/** Blocks with a tick (not prayers, bedtime or free time). */
export const canTick = (b: PlanBlock): boolean => isPart(b.cat) || b.cat === 'work';

/** The plan's rows that are acts of prayer time `pid` (v23 `planItems`): every block but prayers and bedtime. */
export const planActs = (plan: Plan, pid: PeriodId): PlanBlock[] =>
  plan.blocks.filter((b) => b.pid === pid && b.cat !== 'salat' && b.cat !== 'sleep');

/** The rows «برنامج الوقت» shows under a prayer time's acts: every block of that time but its prayer (v23 1747). */
export const planRowsOf = (plan: Plan, pid: PeriodId): PlanBlock[] => plan.blocks.filter((b) => b.pid === pid && b.cat !== 'salat');

export function randomId(): string {
  return 'pc' + Math.random().toString(36).slice(2, 8);
}

// ---- the editor's moves (v23 3105–3118, 3141–3145) ----

export type PieceMove = 'minus' | 'plus' | 'split' | 'remove';

/** The pieces to edit: yours, or the automatic plan's (v23 `ensurePcs`). */
export const piecesOf = (day: Date, t: PrayerTimes, cfg: PlanCfg): Piece[] => cfg.pcs ? reconcile(cfg).pcs ?? [] : genPieces(day, t, cfg);

/** One move on piece `id`. Returns the new settings and, for «قسّم», the new piece's id (it flashes). */
export function movePiece(cfg: PlanCfg, pcs: readonly Piece[], id: string, move: PieceMove, newId: () => string = randomId): { cfg: PlanCfg; added?: string } | null {
  const arr = pcs.map((p) => ({ ...p }));
  const i = arr.findIndex((p) => p.id === id);
  if (i < 0) return null;
  const p = arr[i]!;
  let added: string | undefined;
  if (move === 'minus') p.d = Math.max(5, p.d - 5);
  else if (move === 'plus') p.d = Math.min(720, p.d + 5);
  else if (move === 'split') {
    if (p.d < 10) return null;
    let h = Math.round(p.d / 10) * 5;
    if (h < 5 || p.d - h < 5) h = Math.floor(p.d / 2);
    const n: Piece = { id: newId(), cat: p.cat, d: p.d - h, z: p.z };
    p.d = h;
    arr.splice(i + 1, 0, n);
    added = n.id;
  } else arr.splice(i, 1);
  return { cfg: syncTargets(cfg, arr), ...(added ? { added } : {}) };
}

/** A typed duration (v23 `dv`): 5 minutes or more, at most 720. Null when the value is not a duration. */
export function setDuration(cfg: PlanCfg, pcs: readonly Piece[], id: string, value: number): PlanCfg | null {
  const v = Math.round(value);
  if (!(v >= 5)) return null;
  const arr = pcs.map((p) => (p.id === id ? { ...p, d: Math.min(720, v) } : { ...p }));
  return syncTargets(cfg, arr);
}

/** The pieces after a drop: each in the zone of the header above it, in the new order (v23 `drop`, kind plan). */
export function dropPieces(cfg: PlanCfg, pcs: readonly Piece[], order: readonly (readonly [string, PlanZone])[]): PlanCfg {
  const m = new Map(pcs.map((p) => [p.id, p]));
  const nw: Piece[] = [];
  for (const [id, z] of order) { const p = m.get(id); if (p) { nw.push({ ...p, z }); m.delete(id); } }
  for (const p of m.values()) nw.push({ ...p });
  return syncTargets(cfg, nw);
}

/** Back to the automatic plan (v23 «↺ توزيع تلقائي»). */
export function resetPieces(cfg: PlanCfg): PlanCfg {
  const { pcs: _pcs, ...rest } = cfg;
  return rest;
}

/**
 * The day's schedule with the minute plan's rows added to each prayer time, after your own acts (v23 `itemsOf`
 * ends with `planItems`, 1569): every block but prayers and bedtime, as an act with its times as its line.
 * They carry `g: 1` (left out of the acts list, counted in the numbers) and `on`, so they count on this day only.
 */
export function planSchedule(base: readonly Period[], plan: Plan, day: Date): Period[] {
  const on = day.toDateString();
  return base.map((p) => ({
    ...p,
    items: [
      ...p.items,
      ...planActs(plan, p.id).map((b): ScheduleItem => ({
        id: b.id, t: b.t, s: `${hm(b.s)} – ${hm(b.e)}`, g: 1, on,
        ...(b.f ? { f: b.f, source: b.source ?? null } : {}),
      })),
    ],
  }));
}
