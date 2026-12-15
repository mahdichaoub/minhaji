// «التقويم وأوقات الصلاة» (step S09): the hijri and Gregorian date, a 7-day strip moved week by week,
// the special days, the next prayer and the prayer times of today or of another day.
// Kept from v23 (reference/v23/index.html 1148–1152, 2407–2420, 2569–2594). The special-day lines come only from
// src/content/special-days.json. Every count goes through core/counts (R07). Nothing is saved here.
import { useCallback, useMemo, useState } from 'react';
import { chooseDay, dayAt, hasDot, moveWeek, nextPrayer, rowState, specialRules, stripOffsets, TODAY, type CalendarPlace, type RowState } from '../../core/calendar';
import { countByPeriod } from '../../core/counts';
import { dayAndPeriod, type PeriodId } from '../../core/day';
import { DEFAULT_HIJRI_OFFSET, hijriDate, hijriLabel } from '../../core/hijri';
import { CITIES, prayerTimes, type CityId, type PrayerKey, type PrayerOffsets } from '../../core/prayer-times';
import { formatTime } from '../../core/time';
import { PRAYER_NAMES } from '../../core/time-words';
import { FARD_IDS, toCountItems, unitsOn } from '../../core/today';
import { periods, specialDays, type Period } from '../../content';
import { loadMarks } from '../../storage/day-marks';
import type { Store } from '../../storage/store';
import { Button, Deck, IconButton, PageShell, Sky, useBackLayer, useMinuteClock } from '../../ui';
import './calendar.css';

/** v23 `WDN`: the short weekday names of the strip. */
const NO_OFFSETS: PrayerOffsets = {};
const WEEKDAYS = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
const STATE_WORDS: Record<RowState, string> = { ok: 'صُلّيت', now: 'حان الآن', missed: 'لم تُسجَّل', later: '' };
const FARD: Partial<Record<PeriodId, string>> = { fajr: FARD_IDS[0], dhuhr: FARD_IDS[1], asr: FARD_IDS[2], maghrib: FARD_IDS[3], isha: FARD_IDS[4] };

const longDate = (d: Date) =>
  d.toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn' });
const dayLabel = (d: Date) => d.toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'long', numberingSystem: 'latn' });

/** Where the last finger or click came down: v23 openPT grows the page out of the box that was tapped. */
let lastTap: { x: number; y: number } | null = null;
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => { lastTap = { x: e.clientX, y: e.clientY }; }, { capture: true, passive: true });
}

/**
 * v23 openPT (reference 2421, CSS 964–967): the calendar opens as a growing shape from the tapped point (0.5 s),
 * and its content rises in (0.45 s). The reduced-motion setting stops both (ui.css).
 */
function useReveal() {
  return useCallback((el: HTMLElement | null) => {
    const page = el?.closest<HTMLElement>('.page');
    if (!page) return;
    const at = lastTap ?? { x: innerWidth / 2, y: 0 };
    page.style.setProperty('--cx', `${Math.round(at.x)}px`);
    page.style.setProperty('--cy', `${Math.round(at.y)}px`);
    page.setAttribute('data-reveal', '');
    const done = (e: AnimationEvent) => {
      if (e.target !== page) return;
      page.removeAttribute('data-reveal');
      page.removeEventListener('animationend', done);
    };
    page.addEventListener('animationend', done);
  }, []);
}

type Row = { key: PrayerKey | 'nawm'; name: string; time: Date | null; sub?: string; state?: RowState; period?: PeriodId };

export function Calendar({
  store,
  onNavigate,
  onBack,
  city = 'marrakech',
  hijriOffset = DEFAULT_HIJRI_OFFSET,
  offsets = NO_OFFSETS,
  schedule = periods,
  now: fixedNow,
}: {
  store: Store;
  onNavigate: (page: string) => void;
  onBack: () => void;
  city?: CityId;
  hijriOffset?: number;
  /** Minutes added to each prayer time («الصلاة والتنبيهات», S10). */
  offsets?: PrayerOffsets;
  /** The day's schedule with «برنامجي» (S10). */
  schedule?: readonly Period[];
  /** For tests; otherwise the minute clock. */
  now?: Date;
}) {
  useBackLayer(true, onBack);
  const reveal = useReveal();
  const clock = useMinuteClock();
  const now = fixedNow ?? clock;
  const { day, period, times } = dayAndPeriod(now, city, offsets);
  const [place, setPlace] = useState<CalendarPlace>(TODAY);
  const sel = dayAt(day, place.sel);
  const isToday = place.sel === 0;
  const special = specialRules(sel, hijriOffset);

  // Today's rows: each prayer's mark and what is left of its tasks, counted as «ورد اليوم» counts them (R07).
  const dayId = day.toDateString();
  const counts = useMemo(() => {
    const units = unitsOn(day, hijriOffset, schedule);
    const marks = loadMarks(store, day);
    return { marks, by: countByPeriod(toCountItems(units, marks), period) };
  }, [store, dayId, hijriOffset, period, schedule]);

  const tab = (p: PeriodId) => periods.find((x) => x.id === p)?.tab ?? '';
  const todayRows = (): Row[] => {
    const make = (p: PeriodId, time: Date | null): Row => {
      const c = counts.by[p];
      const f = FARD[p];
      return {
        key: p, name: tab(p), time, period: p,
        sub: c.left ? `باقي ${c.left} من ${c.total} في المهام` : 'تمّت كل المهام',
        ...(f ? { state: rowState(!!counts.marks[f], period === p, time, now) } : {}),
      };
    };
    return [
      make('fajr', times.fajr),
      { key: 'sunrise', name: 'الشروق', time: times.sunrise, sub: 'نهاية وقت الفجر' },
      make('dhuhr', times.dhuhr), make('asr', times.asr), make('maghrib', times.maghrib), make('isha', times.isha),
      make('nawm', null),
    ];
  };
  const otherRows = (): Row[] => {
    const t = prayerTimes(sel, city, offsets);
    return [
      { key: 'fajr', name: PRAYER_NAMES.fajr, time: t.fajr },
      { key: 'sunrise', name: 'الشروق', time: t.sunrise },
      { key: 'dhuhr', name: sel.getDay() === 5 ? 'الجمعة' : PRAYER_NAMES.dhuhr, time: t.dhuhr },
      { key: 'asr', name: PRAYER_NAMES.asr, time: t.asr },
      { key: 'maghrib', name: PRAYER_NAMES.maghrib, time: t.maghrib },
      { key: 'isha', name: PRAYER_NAMES.isha, time: t.isha },
    ];
  };
  const rows = isToday ? todayRows() : otherRows();

  const rowView = (r: Row) => {
    const words = r.state ? STATE_WORDS[r.state] : '';
    const inner = (
      <>
        <Sky prayer={r.key} className="cal-sky" />
        <span className="cal-rname">
          <b>{r.name}{words && <span className={`cal-st cal-st-${r.state}`}>{words}</span>}</b>
          {r.sub && <small>{r.sub}</small>}
        </span>
        <em className="cal-time num">{r.time ? formatTime(r.time) : '—'}</em>
      </>
    );
    return r.period ? (
      <button key={r.key} type="button" className={`cal-row${r.state === 'now' ? ' is-now' : ''}`} data-testid={`cal-row-${r.key}`}
        onClick={() => onNavigate(`today:${r.period}`)}>
        {inner}
      </button>
    ) : (
      <div key={r.key} className={`cal-row${r.key === 'sunrise' && isToday ? ' is-sunrise' : ''}`} data-testid={`cal-row-${r.key}`}>{inner}</div>
    );
  };

  const specialList = special.length > 0 && (
    <ul className="cal-special" aria-label="مناسبات اليوم" data-testid="cal-special">
      {special.map((s) => {
        const line = specialDays[s];
        return line ? <li key={s} className={`cal-sp cal-sp-${line.kind}`}>{line.t}</li> : null;
      })}
    </ul>
  );

  const next = nextPrayer(now, city, offsets);
  // v23 ptToday: whole minutes left, shown as «N س M د».
  const mins = Math.max(0, Math.round((next.at.getTime() - now.getTime()) / 60000));
  const hours = Math.floor(mins / 60);
  const first = isToday ? (
    <section className="card cal-card" data-testid="cal-next" aria-labelledby="cal-next-k">
      <div className="cal-next">
        <p id="cal-next-k" className="cal-next-k">الصلاة القادمة: {PRAYER_NAMES[next.prayer]} · بعد</p>
        <p className="cal-next-left num" data-testid="cal-left">{hours ? `${hours} س ` : ''}{mins % 60} د</p>
        <p className="cal-next-at num">الأذان {formatTime(next.at)}</p>
      </div>
      <div className="cal-meta"><span data-testid="cal-city">{CITIES[city][0]}</span></div>
      {specialList}
      <p className="note">الأوقات محسوبة لمدينة {CITIES[city][0]} وتقريبية. اضبطها على أذان مسجدك من زرّ الضبط في الأعلى.</p>
    </section>
  ) : (
    <section className="card cal-card" data-testid="cal-day" aria-labelledby="cal-day-h">
      <h2 id="cal-day-h" className="title">{dayLabel(sel)}</h2>
      {specialList || <p className="mute">لا مناسبة خاصة في هذا اليوم</p>}
      <p className="note">التاريخ الهجري محسوب وقد يختلف بيوم عن رؤية الهلال في المغرب؛ اضبطه من «الصلاة والتنبيهات».</p>
      <Button kind="primary" className="cal-back" onClick={() => setPlace(TODAY)}>العودة إلى اليوم</Button>
    </section>
  );
  const firstHalf = rows.slice(0, 3), secondHalf = rows.slice(3);
  const timesCard = (part: Row[], sub: string, id: string) => (
    <section className="card cal-card" data-testid={id} aria-labelledby={`${id}-h`}>
      <div className="cal-times-h">
        <h2 id={`${id}-h`} className="title">أوقات الصلاة</h2>
        <span className="mute small">{sub}</span>
      </div>
      <div className="cal-rows">{part.map(rowView)}</div>
    </section>
  );
  const cards = [
    first,
    timesCard(firstHalf, isToday ? 'اليوم' : dayLabel(sel), 'cal-times-1'),
    timesCard(secondHalf, isToday ? 'اليوم' : dayLabel(sel), 'cal-times-2'),
  ];

  const h = hijriDate(sel, hijriOffset);
  return (
    <PageShell
      title="التقويم وأوقات الصلاة"
      page="calendar"
      onNavigate={onNavigate}
      actions={<IconButton icon="settings" label="ضبط الأوقات" onClick={() => onNavigate('programme:salat')} />}
    >
      <div className="cal" data-testid="calendar" ref={reveal}>
        <div className="cal-top">
          <div className="cal-head">
            <IconButton icon="prev" label="الأسبوع السابق" onClick={() => setPlace(moveWeek(place, -1))} />
            <div className="cal-date" aria-live="polite">
              <b data-testid="cal-hijri">{hijriLabel(sel, hijriOffset)}</b>
              <small data-testid="cal-greg">{longDate(sel)}</small>
            </div>
            <IconButton icon="next" label="الأسبوع التالي" onClick={() => setPlace(moveWeek(place, 1))} />
          </div>
          <div className="cal-strip" role="group" aria-label="أيام الأسبوع">
            {stripOffsets(place).map((off) => {
              const d = dayAt(day, off), x = hijriDate(d, hijriOffset);
              const on = off === place.sel;
              return (
                <button key={off} type="button" className={`cal-d${on ? ' is-on' : ''}${off === 0 ? ' is-today' : ''}`}
                  aria-pressed={on} aria-label={`${dayLabel(d)}${off === 0 ? '، اليوم' : ''}`} onClick={() => setPlace(chooseDay(off))}>
                  <small>{WEEKDAYS[d.getDay()]}</small>
                  <b className="num">{d.getDate()}</b>
                  <em className="num">{x ? x.d : ''}</em>
                  {hasDot(d, hijriOffset) && <i className="cal-dot" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          {h === null && <p className="note">لا يعرض هذا الهاتف التاريخ الهجري.</p>}
        </div>
        <Deck key={place.sel} label="التقويم وأوقات الصلاة" cards={cards} />
      </div>
    </PageShell>
  );
}
