// «وقتي» (S30): the minute plan gives exactly v23's plan. v23's own code runs here (reference/v23/index.html:
// 1456–1462 CATS, 1519–1522 helpers, 1537–1568 the first buildPlan, 3005–3010 zones, 3021–3073 the final plan).
import { describe, expect, it } from 'vitest';
import { autoPlan, buildPlan, DEFAULT_PLAN, dropPieces, genPieces, movePiece, placePieces, reconcile, setDuration, syncTargets, type PlanCfg } from '../../src/core/plan';
import { prayerTimes } from '../../src/core/prayer-times';
import { dayKey } from '../../src/core/time';
import { cleanPlan } from '../../src/storage/plan';
import { v23Eval, v23Lines } from './reference';

interface V23Block { s: number; e: number; cat: string; t: string; sub: string; pid: string; id: string; f?: string; src?: string; z?: string; pc?: string }
interface V23Plan { blocks: V23Block[]; free: number; over?: Record<string, number>; zfree?: Record<string, number> }

function v23(day: Date, cfg: PlanCfg) {
  const S = { cfg: JSON.parse(JSON.stringify(cfg)) as Record<string, unknown> };
  const code = [
    'let PLAN=null,planKey="";',
    v23Lines(1456, 1462), v23Lines(1519, 1522), v23Lines(1537, 1568), v23Lines(3005, 3010), v23Lines(3021, 3073),
  ].join('\n');
  const r = v23Eval<{ buildPlan: () => V23Plan; placePieces: (p: unknown) => V23Plan; genPcs: () => unknown[]; _autoPlan: () => V23Plan; reconcile: () => void }>(
    code, { S, D: day, K: dayKey(day), PT: (d: Date) => prayerTimes(d, 'marrakech'), store: () => {} },
    ['buildPlan', 'placePieces', 'genPcs', '_autoPlan', 'reconcile'],
  );
  return { ...r, S };
}
const strip = (bs: readonly { s: number; e: number; cat: string; t: string; sub: string; pid: string; id: string; f?: string }[]) =>
  bs.map((b) => ({ s: b.s, e: b.e, cat: b.cat, t: b.t, sub: b.sub, pid: b.pid, id: b.id, f: b.f ?? null }));

const DAYS = [new Date(2026, 11, 16, 9), new Date(2026, 11, 18, 9), new Date(2026, 11, 19, 9), new Date(2027, 5, 21, 9)]; // Wed, Fri, Sat, a June Monday
const CFGS: [string, PlanCfg][] = [
  ['defaults', DEFAULT_PLAN],
  ['no work, late bedtime, own names', { ...DEFAULT_PLAN, sleep: '00:30', work: { ...DEFAULT_PLAN.work, on: false }, lbl: { din: 'ديني', work: 'الوظيفة' } }],
  ['night work, big targets', { ...DEFAULT_PLAN, work: { on: true, from: '20:00', to: '02:00', days: [0, 3, 5, 6] }, tgt: { din: 240, ahl: 180, sport: 120, read: 90, nafs: 60, proj: 240 } }],
];

describe('v23 automatic plan (first buildPlan)', () => {
  for (const day of DAYS) for (const [name, cfg] of CFGS) it(`${day.toDateString()}, ${name}`, () => {
    const t = prayerTimes(day, 'marrakech');
    const mine = autoPlan(day, t, cfg);
    const ref = v23(day, cfg)._autoPlan();
    expect(strip(mine.blocks)).toEqual(strip(ref.blocks));
    expect(mine.free).toBe(ref.free);
  });
});

describe('v23 pieces (genPcs, placePieces, the final buildPlan)', () => {
  for (const day of DAYS) for (const [name, cfg] of CFGS) it(`${day.toDateString()}, ${name}`, () => {
    const t = prayerTimes(day, 'marrakech');
    const ref = v23(day, cfg);
    const pcs = genPieces(day, t, cfg);
    expect(pcs).toEqual(ref.genPcs());
    const mine = placePieces(day, t, cfg, pcs);
    const theirs = ref.placePieces(pcs);
    expect(strip(mine.blocks)).toEqual(strip(theirs.blocks));
    expect(mine.over).toEqual(theirs.over);
    expect(mine.zfree).toEqual(theirs.zfree);
  });

  it('after moves: split, longer, a piece dropped in another zone, a slider changed', () => {
    const day = DAYS[0]!, t = prayerTimes(day, 'marrakech');
    let cfg: PlanCfg = { ...DEFAULT_PLAN, pcs: genPieces(day, t, DEFAULT_PLAN) };
    let n = 0;
    const id = () => `pcx${n++}`;
    const first = cfg.pcs![0]!;
    const sp = movePiece(cfg, cfg.pcs!, first.id, 'split', id)!;
    expect(sp.added).toBe('pcx0');
    cfg = sp.cfg;
    cfg = movePiece(cfg, cfg.pcs!, 'pcx0', 'plus', id)!.cfg;
    cfg = setDuration(cfg, cfg.pcs!, cfg.pcs![1]!.id, 47)!;
    cfg = dropPieces(cfg, cfg.pcs!, cfg.pcs!.map((p, i) => [p.id, i === 0 ? 'isha' : p.z] as const).reverse());
    cfg = { ...cfg, tgt: { ...cfg.tgt, sport: 15, read: 120 } };
    const ref = v23(day, cfg);
    const theirs = ref.buildPlan();
    const mine = buildPlan(day, t, cfg);
    expect(strip(mine.blocks)).toEqual(strip(theirs.blocks));
    expect(mine.over).toEqual(theirs.over);
    // v23's reconcile changed its pieces the same way.
    expect(reconcile(cfg, () => 'new').pcs!.map(({ cat, d, z }) => ({ cat, d, z }))).toEqual(
      (ref.S.cfg.pcs as { cat: string; d: number; z: string }[]).map(({ cat, d, z }) => ({ cat, d, z })));
  });

  it('the two virtues show on their rows, with their source', () => {
    const day = DAYS[0]!;
    const plan = buildPlan(day, prayerTimes(day, 'marrakech'), DEFAULT_PLAN);
    expect(plan.blocks.find((b) => b.cat === 'ahl')?.source).toBe('الترمذي');
    expect(plan.blocks.find((b) => b.cat === 'din' && b.z === 'fajr')?.f).toMatch(/^«من صلّى الغداة/);
  });
});

describe('v23 split and duration rules', () => {
  const day = DAYS[0]!, t = prayerTimes(day, 'marrakech');
  const cfg: PlanCfg = { ...DEFAULT_PLAN, pcs: [{ id: 'p1', cat: 'din', d: 35, z: 'fajr' }, { id: 'p2', cat: 'din', d: 5, z: 'isha' }] };
  it('«قسّم» 35 → 20 + 15 (v23: half rounded to 5)', () => {
    const r = movePiece(cfg, cfg.pcs!, 'p1', 'split', () => 'n')!;
    expect(r.cfg.pcs!.map((p) => p.d)).toEqual([20, 15, 5]);
    expect(r.cfg.tgt.din).toBe(40);
  });
  it('a 5-minute piece cannot be split; − never goes under 5; + never over 720', () => {
    expect(movePiece(cfg, cfg.pcs!, 'p2', 'split')).toBeNull();
    expect(movePiece(cfg, cfg.pcs!, 'p2', 'minus')!.cfg.pcs![1]!.d).toBe(5);
    expect(setDuration(cfg, cfg.pcs!, 'p1', 9999)!.pcs![0]!.d).toBe(720);
    expect(setDuration(cfg, cfg.pcs!, 'p1', 3)).toBeNull();
  });
  it('the stored copy reads back with each part’s minutes from its pieces (v23 normCfg)', () => {
    const back = cleanPlan(JSON.parse(JSON.stringify(cfg)));
    expect(back).toEqual(syncTargets(cfg, cfg.pcs!));
    expect(buildPlan(day, t, back)).toEqual(buildPlan(day, t, syncTargets(cfg, cfg.pcs!)));
  });
});
