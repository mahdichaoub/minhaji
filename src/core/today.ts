/**
 * Today's acts (step S04): the schedule of the day, cut into units that can be marked done.
 * Pure: no storage, no clock. Home and today's wird (S05) both read the day through here,
 * and every number goes through `core/counts` (audit rule R07).
 * Kept from v23 (`reference/v23/index.html` 1573–1587, 2395–2397): an item with a list is one unit
 * per entry (id `<item>.<i>`); a counted item is done when its count reaches its target;
 * marking the whole item done marks every entry.
 */
import { periods, showsOn, type Period, type ScheduleItem } from '../content';
import { countByPeriod, countTasks, type CountItem, type Counts } from './counts';
import { isFastingDay, isFriday, isThursday, PERIODS, type PeriodId } from './day';

/** The day's marks, as in v23: `true` for done, a number for how many times so far. */
export type DayMarks = Record<string, true | number>;

export interface Unit {
  id: string;
  /** The act's title (an entry of a list: its name). */
  title: string;
  /** For an entry of a list, the list's title. */
  parentTitle?: string;
  parentId?: string;
  period: PeriodId;
  /** How many times (1 for a simple act). */
  target: number;
  /** An obligatory prayer. */
  fard: boolean;
  /** Its line under the title (the item's `s`, or the entry's count in words). */
  sub?: string;
  /** The dhikr or act text, exactly as in the data. */
  text?: string;
  /** Its virtue and source, exactly as in the data. */
  virtue?: string;
  source?: string | null;
  /** A link to a Quran page or surah (opens the Quran page). */
  link?: [string, string];
  /** For an entry of a list: its place, from 0, and how many entries the list has. */
  index?: number;
  of?: number;
  /** A row of the minute plan «برنامج الوقت» (v23 `g:1`): counted in the day's numbers, shown under the acts, never in the acts list. */
  plan?: true;
}

/** The 5 obligatory prayers and the matching «in the mosque» acts, in prayer order. */
export const FARD_IDS = ['ff', 'zf', 'af', 'mf', 'if'] as const;
export const MOSQUE_IDS = ['fmj', 'zmj', 'amj', 'mmj', 'imj'] as const;

const countOf = (c: unknown): number =>
  typeof c === 'number' ? c : typeof c === 'string' && /^\d+/.test(c) ? parseInt(c, 10) : 0;

const shortTitle = (s: string): string => {
  const w = s.replace(/\n/g, ' ').split(' ');
  return w.length > 5 ? w.slice(0, 5).join(' ') + '…' : s;
};

/** Drops the keys whose value is undefined (exactOptionalPropertyTypes-friendly objects). */
function defined<T extends Record<string, unknown>>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as Partial<T>;
}

/** The units of one schedule item. `skip`: entries of a list left out (by title); the others keep their ids. */
export function unitsOf(item: ScheduleItem, period: PeriodId, skip: ReadonlySet<string> = new Set()): Unit[] {
  if (!Array.isArray(item.list)) {
    return [{
      id: item.id, title: item.t, period, target: Math.max(1, item.n ?? 1), fard: !!item.fard,
      ...(item.g ? { plan: true as const } : {}),
      ...defined({ sub: item.s, text: item.txt, virtue: item.f, source: item.source, link: item.link }),
    }];
  }
  const list = item.list as { nm?: string; t?: string; c?: unknown; f?: string; source?: string | null; link?: [string, string] }[];
  const shown = list.map((x, i) => ({ x, i, title: x.nm ?? shortTitle(x.t ?? '') })).filter((e) => !skip.has(e.title));
  return shown.map(({ x, i, title }, at) => {
    const n = countOf(x.c);
    return {
      id: `${item.id}.${i}`,
      title,
      parentTitle: item.t,
      parentId: item.id,
      period,
      target: n > 1 ? n : 1,
      fard: false,
      index: at,
      of: shown.length,
      ...defined({ sub: typeof x.c === 'string' ? x.c : undefined, text: x.t, virtue: x.f, source: x.source, link: x.link }),
    };
  });
}

/** The items shown on `day`, period by period (day rules: Friday, Thursday, fasting days). */
export function itemsOn(day: Date, hijriOffset = 0, schedule: readonly Period[] = periods): { period: Period; items: ScheduleItem[] }[] {
  const rule = { friday: isFriday(day), thursday: isThursday(day), fastingDay: isFastingDay(day, hijriOffset) };
  const id = day.toDateString();
  return schedule.map((p) => ({ period: p, items: p.items.filter((it) => showsOn(it, rule) && (!it.on || it.on === id)) }));
}

/**
 * D-ADHKAR-ONCE-1 (Mahdi, 21 Dec 2026: no dhikr twice): at Fajr and Maghrib the after-prayer adhkar leave out
 * the entries the morning or evening adhkar of the same time already have (Ayat al-Kursi, the 3 Quls), so each is
 * read once, with the morning or evening adhkar. The other prayers keep all their after-prayer adhkar.
 */
const ONCE: Partial<Record<PeriodId, { after: string; adhkar: string }>> = {
  fajr: { after: 'ba_fajr', adhkar: 'adhk_m' },
  maghrib: { after: 'ba_maghrib', adhkar: 'adhk_e' },
};

/** All units of the day, in schedule order. */
export function unitsOn(day: Date, hijriOffset = 0, schedule: readonly Period[] = periods): Unit[] {
  return itemsOn(day, hijriOffset, schedule).flatMap(({ period, items }) => {
    const once = ONCE[period.id];
    const adhkar = once && items.find((it) => it.id === once.adhkar);
    const skip = new Set(adhkar ? unitsOf(adhkar, period.id).map((u) => u.title) : []);
    return items.flatMap((it) => unitsOf(it, period.id, it.id === once?.after ? skip : undefined));
  });
}

/** How many times a unit was done today. */
export function doneCount(u: Unit, marks: DayMarks): number {
  if (u.parentId && marks[u.parentId] === true) return u.target;
  const m = marks[u.id];
  return m === true ? u.target : Math.min(u.target, Number(m) || 0);
}

export const unitDone = (u: Unit, marks: DayMarks): boolean => doneCount(u, marks) >= u.target;

/** The units as counting items, for `core/counts`. */
export const toCountItems = (units: readonly Unit[], marks: DayMarks): CountItem[] =>
  units.map((u) => ({ id: u.id, period: u.period, target: u.target, done: doneCount(u, marks) }));

export interface NowTask {
  /** The first unit not done yet in the period (obligatory prayer first), or null when all are done. */
  first: Unit | null;
  counts: Counts;
}

/** What to do now in `period` (v23 `nowTask`). */
export function nowTask(units: readonly Unit[], period: PeriodId, marks: DayMarks): NowTask {
  const here = panelUnits(units, period);
  const ordered = here.filter((u) => u.fard).concat(here.filter((u) => !u.fard));
  return { first: ordered.find((u) => !unitDone(u, marks)) ?? null, counts: countTasks(toCountItems(here, marks)) };
}

/** Marks with one unit set done (a simple act) or one more time counted. */
export function markDone(marks: DayMarks, u: Unit): DayMarks {
  return { ...marks, [u.id]: u.target > 1 ? u.target : true };
}

/** Toggles a simple act (a prayer circle). */
export function toggle(marks: DayMarks, id: string): DayMarks {
  const next = { ...marks };
  if (next[id]) delete next[id];
  else next[id] = true;
  return next;
}

/** One more time counted (a counted act), never past its target. A simple act is set done. */
export function addOne(marks: DayMarks, u: Unit): DayMarks {
  if (u.target <= 1) return { ...marks, [u.id]: true };
  return { ...marks, [u.id]: Math.min(u.target, doneCount(u, marks) + 1) };
}

/** One time less (a counted act). */
export function minusOne(marks: DayMarks, u: Unit, all: readonly Unit[] = []): DayMarks {
  const n = doneCount(u, marks) - 1;
  const next = clearUnit(marks, u, all);
  if (n > 0) next[u.id] = n;
  return next;
}

/**
 * Clears a unit (undo «تمّ», or count again). When its whole list was marked done (v23 `expandLegacy`),
 * the list mark becomes one mark per entry, so the other entries stay done.
 */
export function clearUnit(marks: DayMarks, u: Unit, all: readonly Unit[] = []): DayMarks {
  const next = { ...marks };
  delete next[u.id];
  if (u.parentId && next[u.parentId] === true) {
    delete next[u.parentId];
    for (const x of all) if (x.parentId === u.parentId && x.id !== u.id) next[x.id] = x.target > 1 ? x.target : true;
  }
  return next;
}

/** The units of one period, in schedule order. */
export const unitsIn = (units: readonly Unit[], period: PeriodId): Unit[] => units.filter((u) => u.period === period);

/** The acts of one period as its list shows them: the minute plan's rows left out (v23 `itemsOf(p).filter(i=>!i.g)`). */
export const panelUnits = (units: readonly Unit[], period: PeriodId): Unit[] => units.filter((u) => u.period === period && !u.plan);

/**
 * The next open act in `period` after `afterId` (v23 `nextUnit`): later acts first, then from the start again.
 * With no `afterId`, the first open act. Null when every act of the period is done.
 */
export function nextOpen(units: readonly Unit[], period: PeriodId, marks: DayMarks, afterId?: string | null): Unit | null {
  const here = panelUnits(units, period);
  const i = afterId == null ? -1 : here.findIndex((u) => u.id === afterId || u.parentId === afterId);
  let last = i;
  if (i >= 0 && afterId != null) for (let j = i; j < here.length; j++) if (here[j]!.id === afterId || here[j]!.parentId === afterId) last = j;
  const order = last < 0 ? here : here.slice(last + 1).concat(here.slice(0, last + 1));
  return order.find((u) => !unitDone(u, marks)) ?? null;
}

/** The first time with open acts, starting at `from` and going round the day (v23 `gNext`). */
export function nextPeriodWithWork(units: readonly Unit[], marks: DayMarks, from: PeriodId): PeriodId | null {
  const start = Math.max(0, PERIODS.indexOf(from));
  const order = PERIODS.slice(start).concat(PERIODS.slice(0, start));
  return order.find((p) => unitsIn(units, p).some((u) => !unitDone(u, marks))) ?? null;
}

export interface LeftRow {
  /** The schedule item (a list counts as one row). */
  itemId: string;
  title: string;
  /** What is left of it, in words, e.g. «باقي 3 من 9» or «12 من 33». */
  sub?: string;
  /** Percent of it done, 0–100. */
  percent: number;
  fard: boolean;
  /** The first open unit: a tap opens it. */
  unitId: string;
}

export interface LeftSection {
  period: PeriodId;
  state: 'past' | 'now' | 'next';
  counts: Counts;
  rows: LeftRow[];
}

export interface LeftToday {
  counts: Counts;
  sections: LeftSection[];
}

/** «ما لم أنجزه اليوم» (v23 `mlHTML`): what is left, time by time, past times first, then now, then coming. */
export function leftToday(units: readonly Unit[], marks: DayMarks, now: PeriodId): LeftToday {
  const counts = countTasks(toCountItems(units, marks), now);
  const per = countByPeriod(toCountItems(units, marks), now);
  const ci = PERIODS.indexOf(now);
  const sections: LeftSection[] = [];
  for (const p of PERIODS) {
    const here = panelUnits(units, p);
    const rows: LeftRow[] = [];
    const seen = new Set<string>();
    for (const u of here) {
      const key = u.parentId ?? u.id;
      if (seen.has(key)) continue;
      seen.add(key);
      const group = u.parentId ? here.filter((x) => x.parentId === u.parentId) : [u];
      const open = group.filter((x) => !unitDone(x, marks));
      if (!open.length) continue;
      let sub: string | undefined;
      let percent = 0;
      if (u.parentId) {
        sub = `باقي ${open.length} من ${group.length}: ${open.slice(0, 2).map((x) => x.title).join('، ')}${open.length > 2 ? '…' : ''}`;
        percent = Math.round(((group.length - open.length) / group.length) * 100);
      } else if (u.target > 1) {
        const c = doneCount(u, marks);
        sub = `${c} من ${u.target}`;
        percent = Math.round((c / u.target) * 100);
      } else if (u.sub) sub = u.sub;
      rows.push({ itemId: key, title: u.parentTitle ?? u.title, ...(sub ? { sub } : {}), percent, fard: u.fard, unitId: open[0]!.id });
    }
    if (!rows.length) continue;
    const i = PERIODS.indexOf(p);
    sections.push({ period: p, state: i < ci ? 'past' : i === ci ? 'now' : 'next', counts: per[p], rows });
  }
  const order = { past: 0, now: 1, next: 2 };
  sections.sort((a, b) => order[a.state] - order[b.state] || PERIODS.indexOf(a.period) - PERIODS.indexOf(b.period));
  return { counts, sections };
}
