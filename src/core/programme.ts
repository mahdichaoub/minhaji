/**
 * «برنامجي» and «المكتبة» (step S10): your programme on top of the fixed schedule. Pure: no storage, no clock.
 * Kept from v23 (reference/v23/index.html 1572–1573 `custItem`/`itemsOf`, 2179–2180 add/unadd, 2222–2226 your own
 * dhikr, 2791–2796 library search, 2882–2888 `myItems`): acts you switch off are hidden, a counted act can get your
 * own count, library adhkar are added to a prayer time, and your own dhikr shows at its time. The obligatory
 * prayers are never switched off. Every page reads the day through `personalSchedule`, so the counts agree (R07).
 */
import { libraryCategories, periods, type Dhikr, type LibraryCategory, type Period, type ScheduleItem } from '../content';
import { PERIODS, type PeriodId } from './day';
import { PRAYER_NAMES } from './time-words';

export type MyWhen = 'after' | 'time' | 'morning' | 'evening' | 'sleep';
export type PrayerKey5 = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export const PRAYER_KEYS: readonly PrayerKey5[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** Your own dhikr (v23 `cfg.my`). */
export interface MyDhikr {
  id: string;
  /** The dhikr, as you chose or wrote it (at most 300 letters). */
  t: string;
  /** How many times (1 to 1000). */
  n: number;
  w: MyWhen;
  /** For «بعد الصلاة»: after which prayers. */
  p: PrayerKey5[];
  /** For «في ساعة محددة»: the hour, «HH:MM». */
  at: string;
  on: boolean;
}

/** A library dhikr added to a prayer time (v23 `S.custom`). */
export interface Added { id: string; lid: string; pid: PeriodId }

export interface Programme {
  /** Acts of the fixed schedule switched off. */
  hidden: string[];
  /** Your own count for a counted act. */
  n: Record<string, number>;
  added: Added[];
  my: MyDhikr[];
  /** «حديث كل يوم» (v23 `cfg.nw`, item 2): today's hadith of the Forty as a task, in the time `pid`. */
  nw: NawawiDaily;
}

/** v23 `cfg.nw`: on, and in which time (default: on, at «العشاء»). */
export interface NawawiDaily { on: boolean; pid: PeriodId }
export const DEFAULT_NAWAWI_DAILY: NawawiDaily = { on: true, pid: 'isha' };
/** v23's id and title for the daily hadith task (reference 2888). */
export const NAWAWI_DAY_ID = 'nw_day';
export const NAWAWI_DAY_TITLE = 'حديث اليوم من الأربعين النووية';

export const EMPTY_PROGRAMME: Programme = { hidden: [], n: {}, added: [], my: [], nw: DEFAULT_NAWAWI_DAILY };

/** v23 `{morning:'fajr',evening:'maghrib',sleep:'nawm'}`. */
const WHEN_PERIOD: Partial<Record<MyWhen, PeriodId>> = { morning: 'fajr', evening: 'maghrib', sleep: 'nawm' };

export type LibraryItem = Dhikr & { id: string; cat: LibraryCategory };
/** Every library dhikr by id, with its category. */
export const LIBRARY: Record<string, LibraryItem> = Object.fromEntries(
  libraryCategories.flatMap((cat) => cat.items.map((x) => [x.id, { ...x, cat }] as const)),
);

export const periodTab = (p: PeriodId): string => periods.find((x) => x.id === p)?.tab ?? '';

/** Can this act be switched off? Never an obligatory prayer. */
export const canHide = (it: ScheduleItem): boolean => !it.fard;

/** Words for when your own dhikr shows (v23 `whenTxt`). */
export function whenWords(m: MyDhikr, words: Record<MyWhen, string>): string {
  if (m.w === 'after') return m.p.length === 5 ? 'بعد كل صلاة' : 'بعد ' + m.p.map((k) => PRAYER_NAMES[k]).join('، ');
  if (m.w === 'time') return 'كل يوم الساعة ' + m.at;
  return words[m.w];
}

/** The act a library dhikr becomes in its prayer time (v23 `custItem`). */
function addedItem(a: Added): ScheduleItem | null {
  const x = LIBRARY[a.lid];
  if (!x) return null;
  const n = typeof x.c === 'number' && x.c > 1 ? x.c : 0;
  return {
    id: a.id, t: x.nm ?? '', s: x.cat.nm,
    ...(x.t ? { txt: x.t } : {}), ...(n ? { n } : {}), ...(x.f ? { f: x.f } : {}),
    ...(x.source !== undefined ? { source: x.source } : {}), ...(x.link ? { link: x.link } : {}),
  };
}

/** The acts your own dhikr adds to period `pid` (v23 `myItems`). `periodOfTime` says in which period an hour falls today. */
function myItems(prog: Programme, pid: PeriodId, periodOfTime: (at: string) => PeriodId, words: Record<MyWhen, string>): ScheduleItem[] {
  const out: ScheduleItem[] = [];
  for (const m of prog.my) {
    if (!m.on) continue;
    let id: string | null = null;
    if (m.w === 'after') { if ((m.p as string[]).includes(pid)) id = `u_${m.id}_${pid}`; }
    else if (m.w === 'time') { if (periodOfTime(m.at) === pid) id = `u_${m.id}`; }
    else if (WHEN_PERIOD[m.w] === pid) id = `u_${m.id}`;
    if (id) out.push({
      id, t: m.t, txt: m.t, ...(m.n > 1 ? { n: m.n } : {}),
      s: m.w === 'time' ? 'الساعة ' + m.at : m.w === 'after' ? 'بعد صلاة ' + PRAYER_NAMES[pid as PrayerKey5] : words[m.w],
    });
  }
  return out;
}

/**
 * The day's schedule with your programme: hidden acts left out (never a fard), your counts, then your own dhikr,
 * then the library adhkar you added, in each period (v23 `itemsOf`).
 */
export function personalSchedule(
  prog: Programme,
  periodOfTime: (at: string) => PeriodId,
  words: Record<MyWhen, string>,
  base: readonly Period[] = periods,
): Period[] {
  return base.map((p) => ({
    ...p,
    items: [
      ...p.items
        .filter((it) => !it.fard ? !prog.hidden.includes(it.id) : true)
        .map((it) => (it.n && prog.n[it.id] ? { ...it, n: prog.n[it.id]! } : it)),
      ...myItems(prog, p.id, periodOfTime, words),
      ...(prog.nw.on && prog.nw.pid === p.id ? [{ id: NAWAWI_DAY_ID, t: NAWAWI_DAY_TITLE }] : []),
      ...prog.added.filter((a) => a.pid === p.id).map(addedItem).filter((x): x is ScheduleItem => x !== null),
    ],
  }));
}

/* ---- changes (each returns a new programme) ---- */

export const addedId = (lid: string, pid: PeriodId): string => `c_${lid}_${pid}`;

export function addToProgramme(prog: Programme, lid: string, pid: PeriodId): Programme {
  const id = addedId(lid, pid);
  if (!LIBRARY[lid] || !PERIODS.includes(pid) || prog.added.some((a) => a.id === id)) return prog;
  return { ...prog, added: [...prog.added, { id, lid, pid }] };
}
export const removeAdded = (prog: Programme, id: string): Programme => ({ ...prog, added: prog.added.filter((a) => a.id !== id) });
export const addedFor = (prog: Programme, lid: string): Added[] => prog.added.filter((a) => a.lid === lid);
export const addedInCategory = (prog: Programme, catId: string): number =>
  prog.added.filter((a) => LIBRARY[a.lid]?.cat.id === catId).length;

export function setShown(prog: Programme, it: ScheduleItem, on: boolean): Programme {
  if (!canHide(it)) return prog;
  const hidden = prog.hidden.filter((x) => x !== it.id);
  return { ...prog, hidden: on ? hidden : [...hidden, it.id] };
}

/** Your count for a counted act, 1 to 1000 (v23 `nval`). */
export function setCount(prog: Programme, it: ScheduleItem, n: number): Programme {
  if (!it.n || !Number.isFinite(n)) return prog;
  const v = Math.max(1, Math.min(1000, Math.round(n)));
  const rest = Object.fromEntries(Object.entries(prog.n).filter(([k]) => k !== it.id));
  return { ...prog, n: v === it.n ? rest : { ...rest, [it.id]: v } };
}
export const countOf = (prog: Programme, it: ScheduleItem): number => prog.n[it.id] ?? it.n ?? 1;

/** Checks a draft of your own dhikr (v23 `mysave`); null when it can be saved. */
export function myError(d: Pick<MyDhikr, 't' | 'w' | 'p' | 'at'>): string | null {
  if (!d.t.trim()) return 'اختر ذكراً أو اكتبه أولاً.';
  if (d.w === 'after' && !d.p.length) return 'اختر صلاة واحدة على الأقل.';
  if (d.w === 'time' && !/^\d\d:\d\d$/.test(d.at)) return 'اختر الساعة.';
  return null;
}

/** Saves your own dhikr (new or edited), cleaned as v23 does. */
export function saveMy(prog: Programme, d: Omit<MyDhikr, 'id'> & { id?: string }, newId: () => string): Programme {
  const m: MyDhikr = {
    id: d.id || newId(),
    t: d.t.trim().slice(0, 300),
    n: Math.max(1, Math.min(1000, Math.round(Number(d.n)) || 1)),
    w: d.w,
    p: d.w === 'after' ? PRAYER_KEYS.filter((k) => d.p.includes(k)) : [],
    at: d.at || '10:00',
    on: d.on !== false,
  };
  const i = prog.my.findIndex((x) => x.id === m.id);
  return { ...prog, my: i >= 0 ? prog.my.map((x, j) => (j === i ? m : x)) : [...prog.my, m] };
}
export const deleteMy = (prog: Programme, id: string): Programme => ({ ...prog, my: prog.my.filter((x) => x.id !== id) });
/** «حديث كل يوم» on or off, or in another time (v23 `nwon`, `nwpid`). */
export const setNawawiDaily = (prog: Programme, nw: Partial<NawawiDaily>): Programme => ({ ...prog, nw: { ...prog.nw, ...nw } });
export const toggleMy = (prog: Programme, id: string): Programme => ({ ...prog, my: prog.my.map((x) => (x.id === id ? { ...x, on: !x.on } : x)) });

/* ---- library search (v23 `renderLib`) ---- */

/** v23's search letters: no tashkeel or tatweel, one alif, ة as ه, ى as ي. */
export const normalise = (s: string): string =>
  String(s || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');

export function searchLibrary(q: string): LibraryItem[] {
  const qq = normalise(q.trim());
  if (!qq) return [];
  return Object.values(LIBRARY).filter((x) => normalise(`${x.nm} ${x.t ?? ''} ${x.f ?? ''} ${x.cat.nm} ${x.cat.goal ?? ''}`).includes(qq));
}

/** How a library dhikr's count reads on its tile (v23 `libTile`). */
export const countWords = (x: Dhikr): string =>
  typeof x.c === 'number' ? (x.c > 1 ? '×' + x.c : 'مرة واحدة') : typeof x.c === 'string' ? x.c : 'عمل';
