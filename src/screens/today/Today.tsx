// «ورد اليوم» (step S05): the day's acts time by time, as one vertical list (MK3.1) or one card per act,
// guided mode «▶ ابدأ» (MK5.1), auto-advance (MK5.2), the card flip (MK5.3) and «ما لم أنجزه اليوم» (MK8).
// Kept from v23 (reference/v23/index.html 562–568, 1737–1800, 2356–2375, 2652–2680, 2736–2790).
// Every number counts through core/counts (R07); every tap is saved at once (R03).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { dayAndPeriod, PERIODS, type PeriodId } from '../../core/day';
import { countByPeriod } from '../../core/counts';
import { DEFAULT_HIJRI_OFFSET } from '../../core/hijri';
import type { CityId, PrayerOffsets } from '../../core/prayer-times';
import {
  addOne, clearUnit, markDone, minusOne, nextOpen, nextPeriodWithWork, panelUnits, toCountItems, toggle, unitDone, unitsOn,
  type DayMarks, type Unit,
} from '../../core/today';
import { adhkarLists, periods, type Period } from '../../content';

const NO_OFFSETS: PrayerOffsets = {};
import { addHour, HOUR_TARGET, hourCount, hourDhikrOf, hourSlot, type TasbihDay } from '../../core/tasbih';
import { placeOfLink } from '../../core/quran';
import { loadTasbihDay, saveTasbihDay } from '../../storage/tasbih';
import { loadMarks, saveMarks } from '../../storage/day-marks';
import type { Store } from '../../storage/store';
import { loadTodayOptions, saveTodayOptions, type TodayOptions } from '../../storage/today-options';
import { Button, IconButton, PageShell, prefersReducedMotion, Sheet, useBackLayer, useDeckSwap, useCelebrate } from '../../ui';
import { TaskCards } from './TaskCards';
import { TaskList } from './TaskList';
import { orderUnits, withOrder, type Order } from '../../core/order';
import { loadOrder, markOrderHintSeen, orderHintSeen, saveOrder } from '../../storage/order';
import { LeftTodayView } from './LeftToday';
import { HourCard } from './HourCard';
import { sparkle } from '../../ui/sparkle';
import { buzz } from '../../ui/frame';
import { MOTION } from '../../ui/tokens';
import { PlanTimeline } from './PlanTimeline';
import { planRowsOf, type Plan, type PlanBlock } from '../../core/plan';
import { TaskSheetBody } from './TaskSheet';
import { wirdQuran } from './quranWird';
import './today.css';

/** Where the page opens: a time and an act (from Home), the «ما لم أنجزه» list, or guided mode. */
export interface TodayStart {
  period?: PeriodId;
  unitId?: string;
  left?: boolean;
  /** «▶ ابدأ» on Home's first card (S27, v23 `gstart`): open straight in guided mode. */
  guide?: boolean;
}

/** The whole done turn, both cards at once, soft and overlapping (DECK_TURN_MS, Mahdi 17 Dec: smooth). */
export const FLIP_IN_MS = MOTION.doneTurn;
/** The done card fades away in about the first part of the turn. */
export const FLIP_MS = Math.round(MOTION.doneTurn * 0.62);
/** A done card stays gold with «تمّ بحمد الله» this long before it turns (Mahdi 17 Dec: about 1.2 s). */
export const GLOW_MS = MOTION.doneHold;
/** The wait before moving to the next time (v23 1100–1300 ms). */
export const NEXT_TIME_MS = 1100;
/** v23 aaPeriod (1771): the wait before the next time when not guided. */
export const NEXT_TIME_AUTO_MS = 1300;
/** v23: «تمّ بحمد الله» closes the sheet 450 ms after the tap (line 2160). */
export const SHEET_CLOSE_MS = 450;
/** v23 autoAdvL (line 1780): the next act is shown 520 ms after a tap in the sheet… */
export const SHEET_NEXT_MS = 520;
/** …and its own sheet opens 450 ms after that. */
export const SHEET_OPEN_MS = 450;
export const TOAST_MS = 3500;

const TAB = Object.fromEntries(periods.map((p) => [p.id, p.tab])) as Record<PeriodId, string>;
const NAME = Object.fromEntries(periods.map((p) => [p.id, p.name])) as Record<PeriodId, string>;
const FARD_OF: Partial<Record<PeriodId, string>> = { fajr: 'ff', dhuhr: 'zf', asr: 'af', maghrib: 'mf', isha: 'if' };

const stillMotion = () =>
  prefersReducedMotion() || (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduce');

/** The clock, once a minute (one timer, none while hidden: R18). */
function useMinute(fixed?: Date): Date {
  const [now, setNow] = useState(() => fixed ?? new Date());
  useEffect(() => {
    if (fixed) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const arm = () => {
      clearTimeout(t);
      if (document.hidden) return;
      const d = new Date();
      t = setTimeout(() => { setNow(new Date()); arm(); }, 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50);
    };
    const onShow = () => { if (!document.hidden) setNow(new Date()); arm(); };
    arm();
    document.addEventListener('visibilitychange', onShow);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', onShow); };
  }, [fixed]);
  return fixed ?? now;
}

export function Today({
  store,
  onNavigate,
  onBack,
  start,
  city = 'marrakech',
  hijriOffset = DEFAULT_HIJRI_OFFSET,
  offsets = NO_OFFSETS,
  schedule = periods,
  plan,
  now: fixedNow,
}: {
  store: Store;
  onNavigate: (page: string) => void;
  /** back to Home */
  onBack: () => void;
  start?: TodayStart;
  city?: CityId;
  hijriOffset?: number;
  /** Minutes added to each prayer time («الصلاة والتنبيهات», S10). */
  offsets?: PrayerOffsets;
  /** The day's schedule with «برنامجي» (S10). */
  schedule?: readonly Period[];
  /** Today's minute plan «وقتي» (S30): its rows show under each time's acts as «برنامج الوقت». */
  plan?: Plan;
  /** For tests; otherwise the minute clock. */
  now?: Date;
}) {
  useBackLayer(true, onBack);
  const now = useMinute(fixedNow);
  const { day, period: current, starts, times } = dayAndPeriod(now, city, offsets);
  const dayId = day.toDateString();
  const [ord, setOrd] = useState<Order>(() => loadOrder(store));
  const [hintSeen, setHintSeen] = useState(() => orderHintSeen(store));
  const units = useMemo(() => orderUnits(unitsOn(day, hijriOffset, schedule), ord), [dayId, hijriOffset, schedule, ord]);
  const reorder = (key: string, ids: string[]) => {
    const next = withOrder(ord, key, ids);
    setOrd(next);
    if (!saveOrder(store, next).ok) setSaveFailed(true);
    if (!hintSeen) { setHintSeen(true); markOrderHintSeen(store); }
  };
  const [marks, setMarks] = useState<DayMarks>(() => loadMarks(store, day));
  const marksRef = useRef(marks);
  marksRef.current = marks;
  useEffect(() => setMarks(loadMarks(store, day)), [dayId, store]);
  const [saveFailed, setSaveFailed] = useState(false);
  // S25: today's Quran pages and the last page read, for the Quran wird (v23 qpg, qkTarget, qlast)
  const quran = useMemo(() => wirdQuran(store, day), [store, dayId]);
  const openQuranLink = (href: string) => { const p = placeOfLink(href); onNavigate(p ? `quran:${p.s}:${p.a}` : 'quran'); };
  const openQuranPage = (pg: number) => onNavigate(`quran:page:${pg}`);
  const [opts, setOpts] = useState<TodayOptions>(() => loadTodayOptions(store));
  // The hour dhikr (S06): kept in the tasbih day record, so the counter page shows the same count.
  const slot = hourSlot(now, times);
  const hourDhikr = slot == null ? undefined : hourDhikrOf(slot, adhkarLists.hour_dhikr);
  const [hz, setHz] = useState<TasbihDay>(() => loadTasbihDay(store, day));
  const hzRef = useRef(hz);
  hzRef.current = hz;
  useEffect(() => { const d = loadTasbihDay(store, day); hzRef.current = d; setHz(d); }, [dayId, store]);
  const hourN = hourCount(hz, slot);

  const startUnit = start?.unitId ? units.find((u) => u.id === start.unitId) : undefined;
  const [sel, setSel] = useState<PeriodId>(start?.period ?? startUnit?.period ?? current);
  const [guided, setGuided] = useState(false);
  const view = guided ? 'cards' : opts.view;
  const here = useMemo(() => panelUnits(units, sel), [units, sel]);
  const cardOf = useCallback((id: string | undefined, list: readonly Unit[] = here) => {
    const i = id ? list.findIndex((u) => u.id === id) : -1;
    return i < 0 ? 0 : i + 1; // card 0 is the overview
  }, [here]);
  const [index, setIndex] = useState(() => cardOf(startUnit?.id));
  const [instant, setInstant] = useState(false);
  const [turning, setTurning] = useState(false);
  const [glow, setGlow] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(startUnit ? (startUnit.parentId ?? startUnit.id) : null);
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set(startUnit?.parentId ? [startUnit.parentId] : []));
  const [sheet, setSheet] = useState<Unit | null>(null);
  const [settings, setSettings] = useState(false);
  const [left, setLeft] = useState(!!start?.left);
  const leftFromHome = useRef(!!start?.left);
  // v23 has one message bar for the whole app (`celebrate`): it slides up, buzzes and goes after 3.5 s
  const [note, say] = useCelebrate();

  // One pending step at a time (glow → flip → next time); cleared when the page closes (R18).
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const later = (ms: number, fn: () => void) => { clearTimeout(timer.current); timer.current = setTimeout(fn, ms); };
  useEffect(() => () => { clearTimeout(timer.current); }, []);

  const save = (next: DayMarks) => {
    marksRef.current = next;
    setMarks(next);
    setSaveFailed(!saveMarks(store, day, next).ok);
  };
  const tapHour = () => {
    if (slot == null) return;
    const r = addHour(hzRef.current, slot);
    hzRef.current = r.day;
    setHz(r.day);
    setSaveFailed(!saveTasbihDay(store, day, r.day).ok);
    // v23 hz (2168): a buzz on each tap, a longer one when the hour's count is reached
    buzz(r.reached ? [60, 80, 60] : 12);
    if (r.reached) say(`أتممت ${HOUR_TARGET} من ذكر هذه الساعة، تقبّل الله منك`);
  };
  const setOption = (o: Partial<TodayOptions>) => {
    const next = { ...opts, ...o };
    setOpts(next);
    setSaveFailed(!saveTodayOptions(store, next).ok);
  };

  /** Turn the deck to card `to`: the current card turns away, the next turns in (MK5.3). */
  const flipTo = (to: number, from = index) => {
    if (to === from) return;
    if (stillMotion()) { setInstant(true); setIndex(to); return; }
    // v23 runs both halves at once: the old card turns away in 0.38 s while the new one waits edge-on, 0.76 s in all.
    setInstant(false);
    setTurning(true);
    setIndex(to);
    later(FLIP_IN_MS, () => setTurning(false));
  };
  const goCard = (to: number) => { setInstant(false); setIndex(to); };

  /** Show an act: its card (cards view) or its row, highlighted (list view). */
  const showAct = (p: PeriodId, u: Unit | null, how: 'flip' | 'jump' = 'jump') => {
    const list = panelUnits(units, p);
    if (view === 'cards') {
      const to = cardOf(u?.id, list);
      if (how === 'flip' && p === sel) flipTo(to);
      else { setInstant(true); setIndex(to); }
    } else if (u) {
      if (u.parentId) setOpenGroups((s) => new Set(s).add(u.parentId!));
      setFocus(u.parentId ?? u.id);
    }
  };

  const endGuide = (msg?: string) => {
    setGuided(false);
    clearTimeout(timer.current);
    setTurning(false);
    if (msg) say(msg);
  };

  /** The time is done: go to the next time with open acts (v23 `aaPeriod`, guided `gUpdate`). */
  const timeDone = (m: DayMarks, inGuide: boolean) => {
    const nx = nextPeriodWithWork(units, m, sel);
    // v23 afterAct (2128): a finished time says so at once; aaPeriod (1771) names the next time 1.3 s later.
    if (!inGuide) say(`أتممت مهام ${NAME[sel]} كاملاً، تقبّل الله منك 🤍`);
    if (!nx) {
      if (inGuide) endGuide('أتممت كل مهام اليوم، تقبّل الله منك');
      return;
    }
    if (inGuide) say(`أتممت ${NAME[sel]}، ننتقل إلى ${NAME[nx]}`);
    later(inGuide ? NEXT_TIME_MS : NEXT_TIME_AUTO_MS, () => {
      if (!inGuide) say(`ننتقل إلى مهام ${NAME[nx]}`);
      setSel(nx);
      setTurning(false);
      const first = nextOpen(units, nx, marksRef.current);
      if (view === 'cards') { setInstant(true); setIndex(cardOf(first?.id, panelUnits(units, nx))); }
      else if (first) { if (first.parentId) setOpenGroups((s) => new Set(s).add(first.parentId!)); setFocus(first.parentId ?? first.id); }
    });
  };

  /** After an act is done: glow, then the next open act (MK5.2), or the next time. */
  const afterDone = (u: Unit, m: DayMarks, fromCard: boolean, fromSheet = false) => {
    const move = guided || opts.autoAdvance;
    if (!move) return;
    if (view === 'list') {
      if (u.parentId && !here.filter((x) => x.parentId === u.parentId).every((x) => unitDone(x, m))) return;
      const nx = nextOpen(units, sel, m, u.parentId ?? u.id);
      if (!nx) timeDone(m, false);
      else if (!fromSheet) showAct(sel, nx);
      else {
        // v23 autoAdvL with wasSheet (line 1780): 520 ms later the next act flashes in the list, and 450 ms after
        // that its own sheet opens, unless it sits in a list of adhkar (that list opens in the list instead).
        // The same timing with reduced motion: v23 keeps these waits (only its scroll stops gliding).
        later(SHEET_NEXT_MS, () => {
          clearTimeout(closeTimer.current);
          setSheet(null);
          showAct(sel, nx);
          if (!nx.parentId) later(SHEET_OPEN_MS, () => setSheet(nx));
        });
      }
      return;
    }
    if (!fromCard) return;
    const card = cardOf(u.id);
    if (card !== index) return;
    if (!stillMotion()) setGlow(u.id);
    later(stillMotion() ? 0 : GLOW_MS, () => {
      setGlow(null);
      const nx = nextOpen(units, sel, m, u.id);
      if (nx) flipTo(cardOf(nx.id), card);
      else timeDone(m, guided);
    });
  };

  // v23 renderList(true) → deckSwap: a new time's cards, or the switch to cards, rise in (0.38 s)
  useDeckSwap(() => document.querySelector('[data-testid="task-cards"]'), `${view}:${sel}`, view === 'cards');
  /** The done button (or counter) of card `i`, not the leaving copy of a turn. */
  const doneButton = (i: number): Element | null =>
    [...document.querySelectorAll(`[data-testid="task-cards"] .tc-face[data-i="${i}"] .tc-do button`)].find((b) => !b.closest('.deck-ghost')) ?? null;
  const tap = (u: Unit, fromCard = false, fromSheet = false) => {
    const m = marksRef.current;
    const was = unitDone(u, m);
    const next = u.target > 1 ? addOne(m, u) : was ? clearUnit(m, u, units) : markDone(m, u);
    save(next);
    // v23 tick and inc (2160–2161): 25 ms when an act becomes done, 30-40-30 when a counter finishes, else 10 ms
    const done = unitDone(u, next);
    // the sheet's «تمّ بحمد الله» gives its own buzz (S25), so only one buzz per tap
    if (!fromSheet) buzz(u.target > 1 ? (!was && done ? [30, 40, 30] : 10) : done ? 25 : 10);
    if (!was && done) {
      // v23 patchToday: sparks burst from the card's done button (green ones too) when an act becomes done.
      if (fromCard) sparkle(doneButton(cardOf(u.id)), true);
      afterDone(u, next, fromCard, fromSheet);
    } else if (fromCard && u.target > 1 && !stillMotion()) {
      // v23 patchToday: a counted tap that does not finish gives the big counter a small press (0.24 s)
      const orb = doneButton(cardOf(u.id));
      if (orb && typeof (orb as HTMLElement).animate === 'function') {
        (orb as HTMLElement).animate(
          [{ transform: 'scale(1)' }, { transform: 'scale(.92)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }],
          { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' },
        );
      }
    }
  };
  /** v23 `data-close` (line 2160): the sheet closes 450 ms after «تمّ بحمد الله» marked its act. */
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const closeSheetSoon = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setSheet(null), SHEET_CLOSE_MS);
  };
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  const minus = (u: Unit) => save(minusOne(marksRef.current, u, units));
  const reset = (u: Unit) => save(clearUnit(marksRef.current, u, units));
  /** The check of a whole list (adhkar after the prayer…): all its entries done, or none. */
  const tapGroup = (parentId: string) => {
    const m = marksRef.current;
    const entries = here.filter((x) => x.parentId === parentId);
    const all = entries.every((x) => unitDone(x, m));
    let next: DayMarks = { ...m };
    if (all) { delete next[parentId]; for (const x of entries) delete next[x.id]; }
    else next = { ...next, [parentId]: true };
    save(next);
    if (!all) afterDone(entries[entries.length - 1]!, next, false);
  };
  /** «تخطَّ»: on to the next open act, this one stays open (v23 gap). */
  const skip = (u: Unit) => {
    const m = marksRef.current;
    const nx = nextOpen(units, sel, m, u.id);
    if (nx && nx.id !== u.id) { flipTo(cardOf(nx.id)); return; }
    const after = PERIODS[(PERIODS.indexOf(sel) + 1) % PERIODS.length]!;
    const p = nextPeriodWithWork(units, m, after);
    if (!p || p === sel) { say('لا عمل آخر باقٍ في هذا الوقت'); return; }
    say(`ننتقل إلى مهام ${NAME[p]}`);
    setSel(p);
    setInstant(true);
    setIndex(cardOf(nextOpen(units, p, m)?.id, panelUnits(units, p)));
  };

  const startGuide = () => {
    const p = nextPeriodWithWork(units, marksRef.current, current);
    if (!p) { say('أتممت كل مهام اليوم، تقبّل الله منك'); return; }
    setLeft(false);
    leftFromHome.current = false;
    setGuided(true);
    setSel(p);
    setInstant(true);
    setIndex(cardOf(nextOpen(units, p, marksRef.current)?.id, panelUnits(units, p)));
  };
  // S27: Home's «▶ ابدأ» opens the page in guided mode, as v23's `startGuide` does from the first card.
  const guideFromHome = useRef(start?.guide === true);
  useEffect(() => {
    if (!guideFromHome.current) return;
    guideFromHome.current = false;
    startGuide();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pickTime = (p: PeriodId) => {
    if (p === sel) return;
    clearTimeout(timer.current);
    setTurning(false);
    setSel(p);
    setFocus(null);
    setInstant(true);
    setIndex(0);
  };

  const openFromLeft = (p: PeriodId, unitId: string) => {
    setLeft(false);
    leftFromHome.current = false;
    const u = units.find((x) => x.id === unitId) ?? null;
    setSel(p);
    const list = panelUnits(units, p);
    if (view === 'cards') { setInstant(true); setIndex(cardOf(u?.id, list)); }
    else if (u) { if (u.parentId) setOpenGroups((s) => new Set(s).add(u.parentId!)); setFocus(u.parentId ?? u.id); }
  };

  /** A tick on «برنامج الوقت» (v23 `ck` on a plan block): done or not, nothing moves on. */
  const tickPlan = (b: PlanBlock) => save(toggle(marksRef.current, b.id));
  const fadlOf = (b: PlanBlock) => { const u = units.find((x) => x.id === b.id); if (u) setSheet(u); };
  const planRows = plan ? planRowsOf(plan, sel) : [];
  const planNode = planRows.length ? (
    <section className="pl-box" data-testid="plan-box">
      <h3 className="pl-sub">برنامج الوقت
        <button type="button" className="pledit" onClick={() => onNavigate('programme:time')}>رتّب البرنامج</button>
      </h3>
      <PlanTimeline blocks={planRows} marks={marks} onTick={tickPlan} onFadl={fadlOf} />
    </section>
  ) : null;

  const per = countByPeriod(toCountItems(units, marks), current);
  const all = Object.values(per).reduce((a, c) => a + c.left, 0);
  const c = per[sel];
  const fard = FARD_OF[sel];
  const missedPrayer = !!fard && !marks[fard] && now.getTime() - starts[sel].getTime() > 45 * 60000;
  const quote = periods.find((p) => p.id === sel)?.hd;

  return (
    <PageShell
      title="ورد اليوم"
      page="today"
      onNavigate={onNavigate}
      actions={guided ? undefined : (
        <>
          <Button kind="gold" onClick={startGuide} aria-label="ابدأ الإرشاد خطوة بخطوة">▶ ابدأ</Button>
          <IconButton icon="settings" label="إعدادات الورد" onClick={() => setSettings(true)} />
        </>
      )}
    >
      <div className={`today ${guided ? 'is-guided' : ''}`} data-testid="today" data-view={view}>
        {saveFailed && <p className="today-warn" role="alert">لم يُحفظ آخر تغيير. تأكّد من مساحة الهاتف.</p>}
        {guided ? (
          <div className="guide-bar" data-testid="guide-bar">
            <IconButton icon="close" label="إنهاء الإرشاد" onClick={() => endGuide()} />
            <div className="guide-mid">
              <b>{`${NAME[sel]} · ${Math.min(c.done + 1, c.total)} من ${c.total}`}</b>
              <i className="bar"><i style={{ width: `${c.percent}%` }} /></i>
            </div>
          </div>
        ) : (
          <>
            <nav className="time-tabs" role="tablist" aria-label="أوقات اليوم">
              {PERIODS.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  aria-selected={p === sel}
                  aria-label={`${TAB[p]}، ${per[p].left ? 'باقي ' + per[p].left : 'تمّ'}${p === current ? '، الآن' : ''}`}
                  className={per[p].left ? '' : 'is-done'}
                  onClick={() => pickTime(p)}
                >
                  {p === current && <i className="now-dot" aria-hidden="true" />}
                  <b>{TAB[p]}</b>
                  <span>{per[p].left || '✓'}</span>
                </button>
              ))}
            </nav>
            <div className="today-status">
              <div className="today-prog">
                <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={c.total} aria-valuenow={c.done} aria-label={`تقدّم مهام ${NAME[sel]}`}>
                  <i style={{ width: `${c.percent}%` }} />
                </div>
                <span className="today-left">{c.left ? <>باقي <b>{c.left}</b> من {c.total}</> : <>تمّ <b>{c.total}</b> من {c.total}</>}</span>
              </div>
              <div className="today-tools">
                {all > 0 && (
                  <button type="button" className="left-btn" onClick={() => setLeft(true)} aria-label={`ما لم أنجزه اليوم: ${all}`}>
                    <span>ما لم أنجزه</span><b>{all}</b>
                  </button>
                )}
                <div className="view-switch" role="group" aria-label="طريقة العرض">
                  <button type="button" aria-label="عرض القائمة" aria-pressed={view === 'list'} onClick={() => setOption({ view: 'list' })}>القائمة</button>
                  <button type="button" aria-label="عرض البطاقات" aria-pressed={view === 'cards'} onClick={() => setOption({ view: 'cards' })}>البطاقات</button>
                </div>
              </div>
            </div>
          </>
        )}

        {view === 'list' ? (
          <TaskList
            units={here}
            marks={marks}
            quote={quote}
            doneTitle={c.left ? null : `بارك الله فيك، أتممت مهام ${NAME[sel]} كاملاً.`}
            missedPrayer={missedPrayer ? TAB[sel] : null}
            focus={focus}
            openGroups={openGroups}
            onToggleGroup={(id) => setOpenGroups((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; })}
            onTap={(u) => tap(u)}
            onTapGroup={tapGroup}
            onOpen={setSheet}
            quran={quran}
            orderKey={sel}
            onReorder={reorder}
            hint={!hintSeen}
            hour={hourDhikr ? <HourCard dhikr={hourDhikr} count={hourN} onTap={tapHour} onTasbih={() => onNavigate('tasbih:hour')} /> : null}
            plan={planNode}
          />
        ) : (
          <TaskCards
            units={here}
            marks={marks}
            periodName={NAME[sel]}
            quote={quote}
            missedPrayer={missedPrayer ? TAB[sel] : null}
            index={index}
            instant={instant}
            onIndex={goCard}
            turn={turning}
            glow={glow}
            onTap={(u) => tap(u, true)}
            onMinus={minus}
            onReset={reset}
            onSkip={skip}
            onOpen={setSheet}
            onQuran={openQuranLink}
            plan={planNode}
            quran={quran}
            onQuranPage={openQuranPage}
          />
        )}
        {note}
      </div>

      <Sheet open={!!sheet} title={sheet?.title ?? ''} onClose={() => setSheet(null)}>
        {sheet && (
          <TaskSheetBody
            u={sheet}
            marks={marks}
            quran={quran}
            onTap={(u, fromSheet) => tap(u, false, fromSheet)}
            onMinus={minus}
            onReset={reset}
            onDone={closeSheetSoon}
            onQuran={openQuranLink}
            onQuranPage={openQuranPage}
          />
        )}
      </Sheet>

      <Sheet open={settings} title="إعدادات الورد" onClose={() => setSettings(false)}>
        <button
          type="button"
          role="switch"
          aria-checked={opts.autoAdvance}
          className="tk-switch"
          onClick={() => setOption({ autoAdvance: !opts.autoAdvance })}
        >
          <span>الانتقال التلقائي إلى العمل التالي</span>
          <i aria-hidden="true" />
        </button>
        <p className="note">عند إتمام عمل ينتقل الورد إلى العمل التالي، ثم إلى الوقت التالي. في الإرشاد «▶ ابدأ» يبقى الانتقال دائماً.</p>
        <Button icon="settings" onClick={() => { setSettings(false); onNavigate('settings:wird'); }}>كل إعدادات الورد</Button>
      </Sheet>

      <LeftTodayView
        open={left}
        units={units}
        marks={marks}
        current={current}
        onClose={() => { setLeft(false); if (leftFromHome.current) onBack(); }}
        onNavigate={onNavigate}
        onOpenAct={openFromLeft}
        onGuide={startGuide}
        hour={hourDhikr && hourN < HOUR_TARGET ? { count: hourN, onOpen: () => onNavigate('tasbih:hour') } : null}
      />
    </PageShell>
  );
}
