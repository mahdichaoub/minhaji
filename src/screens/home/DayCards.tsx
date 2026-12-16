// The 5 cards of Home's deck «بطاقات اليوم» (v23 remBox, ppBox, lrQ, lrN, duaBox: reference 558, 1750–1765,
// 2545–2556, 2861–2868). Texts come only from the data files (R19); nothing is retyped here.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { countByPeriod, countTasks } from '../../core/counts';
import { PERIODS, periodIndex, type PeriodId } from '../../core/day';
import type { PrayerTimes } from '../../core/prayer-times';
import { dayKey, formatTime } from '../../core/time';
import { PRAYER_NAMES, type PrayerName } from '../../core/time-words';
import { adhanOn, DEFAULT_ADHAN, type AdhanSetting } from '../../core/adhan';
import { FARD_IDS, MOSQUE_IDS, toCountItems, type DayMarks, type Unit } from '../../core/today';
import { libraryCategories, loadNawawi, periods, type Hadith } from '../../content';
import { hadithOfDay } from '../../core/nawawi';
import { Art, Button, Icon, Sky } from '../../ui';

/** Whole days since 1970 for the worship day, as v23 counts them (`new Date(K+'T12:00:00')/864e5`). */
const dayNumber = (day: Date): number => Math.floor(new Date(`${dayKey(day)}T12:00:00`).getTime() / 864e5);

export function RemainingCard({ units, marks, period, onOpen }: { units: Unit[]; marks: DayMarks; period: PeriodId; onOpen: () => void }) {
  const items = toCountItems(units, marks);
  const all = countTasks(items, period);
  const by = countByPeriod(items, period);
  const ci = periodIndex(period);
  const order = PERIODS.slice(ci).concat(PERIODS.slice(0, ci)).filter((p) => by[p].left > 0);
  return (
    <section className="card day-card" data-testid="card-remaining" aria-labelledby="rem-h">
      <div className="day-head">
        <h2 id="rem-h" className="title">المتبقي اليوم</h2>
        <span className="day-num num" aria-label={`باقي ${all.left} من ${all.total}`}>{all.left}</span>
      </div>
      {all.left === 0 ? (
        <p className="day-done">أتممت كل مهام اليوم، تقبّل الله منك 🤍</p>
      ) : (
        <ul className="rem-list">
          {order.map((p) => (
            <li key={p} className={p === period ? 'is-now' : undefined}>
              <span>
                {periods.find((x) => x.id === p)?.name}
                {p === period ? ' · الآن' : periodIndex(p) < ci ? ' · فات وقته' : ''}
              </span>
              <b className="num">{by[p].left}</b>
            </li>
          ))}
        </ul>
      )}
      {all.left > 0 && <Button kind="primary" onClick={onOpen}>ما لم أنجزه اليوم</Button>}
    </section>
  );
}

const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

export function PrayersCard({
  marks, now, period, times, rem = DEFAULT_ADHAN, onToggle, onBell, onCalendar,
}: {
  marks: DayMarks; now: Date; period: PeriodId; times: PrayerTimes;
  /** The adhan bells (S24); without onBell the bells do not show. */
  rem?: AdhanSetting;
  onToggle: (id: string) => void;
  onBell?: (k: PrayerName) => void;
  onCalendar?: () => void;
}) {
  const done = FARD_IDS.filter((f) => marks[f]).length;
  const mosque = MOSQUE_IDS.filter((m) => marks[m]).length;
  const nx = PRAYER_KEYS.find((k) => times[k] > now) ?? null;
  return (
    <section className="card day-card pp-card" data-testid="card-prayers" aria-labelledby="pp-h">
      <div className="pph">
        <h2 id="pp-h">أوقات الصلاة</h2>
        <span className="num">{done}/5 · المسجد {mosque}/5</span>
        {onCalendar && <button type="button" className="ppall" onClick={onCalendar}>التقويم ‹</button>}
      </div>
      <div className="prs">
        {PRAYER_KEYS.map((k, i) => {
          const f = FARD_IDS[i]!;
          const ok = !!marks[f], mj = !!marks[MOSQUE_IDS[i]!];
          const cur = period === k, past = period === 'nawm' || now >= times[k];
          const cls = ok ? 'ok' : cur ? 'cur' : past ? 'miss' : k === nx ? 'nx' : 'up';
          const m = Math.max(0, Math.round((times[k].getTime() - now.getTime()) / 60000));
          const lab = ok ? (mj ? 'صُلّيت في المسجد' : 'صُلّيت') : cur ? 'الوقت الآن' : past ? 'لم تُسجَّل'
            : k === nx ? `بعد ${Math.floor(m / 60) ? Math.floor(m / 60) + ' س ' : ''}${m % 60} د` : '';
          const on = adhanOn(rem, k);
          return (
            <div key={k} className={`pr ${cls}`} data-testid={`pr-${k}`}>
              <span className="pi"><Sky prayer={k} /></span>
              <button type="button" className="pnm" onClick={onCalendar}>
                <b>{PRAYER_NAMES[k]}</b>{lab && <small>{lab}</small>}
              </button>
              <em className="ptm2 num">{formatTime(times[k])}</em>
              <button type="button" className="pk" aria-pressed={ok} aria-label={`صلاة ${PRAYER_NAMES[k]}${ok ? '، تمّت' : '، اضغط إذا صلّيتها'}`} onClick={() => onToggle(f)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              </button>
              {onBell && (
                <button type="button" className={`pb${on ? ' on' : ''}`} aria-pressed={on} aria-label={`تنبيه أذان ${PRAYER_NAMES[k]}`} onClick={() => onBell(k)}>
                  <Icon name={on ? 'bell' : 'bellx'} size={19} />
                </button>
              )}
            </div>
          );
        })}
      </div>
      <p className="ppf">الشروق <span className="num">{formatTime(times.sunrise)}</span> · اضغط ✓ بعد أن تصلّي، و🔔 لتنبيه الأذان</p>
    </section>
  );
}

/** v23 `lrQ` (reference 2862): the last reading, the khatma percent and today's pages of the target (S07). */
export function QuranCard({
  last,
  percent = 0,
  today = 0,
  target = 0,
  onOpen,
}: {
  last?: { pg: number; s: number; a: number; n: string } | null;
  percent?: number;
  today?: number;
  target?: number;
  onOpen: () => void;
}) {
  return (
    <section className="card day-card" data-testid="card-quran" aria-labelledby="q-h">
      <p className="mute small">{last ? 'آخر قراءة' : 'المصحف'}</p>
      <h2 id="q-h" className="big-title">{last ? (last.n ? `سورة ${last.n}` : `صفحة ${last.pg}`) : 'ابدأ ختمتك'}</h2>
      <p className="note">
        {last ? `${last.a > 1 ? `الآية ${last.a} · ` : ''}صفحة ${last.pg} · ` : ''}الختمة {percent}% · اليوم {today} من {target} صفحة
      </p>
      <Art name="book" className="day-art" />
      <Button kind="primary" onClick={onOpen}>{last ? 'أكمل القراءة ←' : 'افتح المصحف ←'}</Button>
    </section>
  );
}

/** v23 `nwToday` (S08: kept in `src/core/nawawi.ts`). */
export { hadithOfDay } from '../../core/nawawi';

/**
 * v23 `lrN` (reference 2865): today's hadith from the Forty, «قرأت حديث اليوم ✓» once it is read today,
 * and «تابع: الحديث n» when the last hadith opened is another one (S08).
 */
export function HadithCard({
  day,
  read = [],
  readToday = null,
  last = null,
  onOpen,
}: {
  day: Date;
  read?: number[];
  readToday?: number | null;
  last?: number | null;
  onOpen: (n: number) => void;
}) {
  const [list, setList] = useState<Hadith[] | null>(null);
  useEffect(() => {
    let live = true;
    loadNawawi().then((l) => live && setList(l)).catch(() => live && setList([]));
    return () => { live = false; };
  }, []);
  const count = list?.length || 42;
  const n = hadithOfDay(read, day, count, readToday);
  const h = list?.find((x) => x.n === n);
  return (
    <section className="card day-card" data-testid="card-hadith" aria-labelledby="h-h" aria-busy={list === null}>
      <p className="mute small">{readToday ? 'قرأت حديث اليوم ✓' : 'حديث اليوم · الأربعون النووية'}</p>
      <h2 id="h-h" className="big-title">{h ? h.ti : '…'}</h2>
      <p className="note num">الحديث {n} من {count} · قرأت {read.length}</p>
      <Art name="lamp" className="day-art" />
      <div className="day-btns">
        <Button kind="primary" onClick={() => onOpen(n)}>اقرأ الحديث ←</Button>
        {last && last !== n && <Button onClick={() => onOpen(last)}>تابع: الحديث {last}</Button>}
      </div>
    </section>
  );
}

/** Like v23 `fitCard`: makes the long text smaller (22 px down to 16 px) until the card needs no scrolling. */
export function fitText(card: HTMLElement | null, selector: string, max = 22, min = 16): void {
  const el = card?.querySelector<HTMLElement>(selector);
  if (!card || !el) return;
  let size = max;
  el.style.fontSize = size + 'px';
  while (size > min && card.scrollHeight > card.clientHeight + 1) {
    size -= 1;
    el.style.fontSize = size + 'px';
  }
}

/** v23 `duaHTML`: one short dhikr from the library, chosen by the date. */
export function duaOfDay(day: Date) {
  const all = libraryCategories.flatMap((c) => c.items.filter((x) => x.t && !('w' in x && x.w) && x.t.length < 260).map((x) => ({ ...x, cat: c })));
  return all[dayNumber(day) % all.length]!;
}

export function DuaCard({ day, onTasbih, onLibrary }: { day: Date; onTasbih: () => void; onLibrary: () => void }) {
  const x = duaOfDay(day);
  const box = useRef<HTMLElement>(null);
  useLayoutEffect(() => fitText(box.current, '.dua-text'), [x.id]);
  return (
    <section className="card day-card" data-testid="card-dua" aria-labelledby="d-h" ref={box}>
      <div className="day-head">
        <h2 id="d-h" className="title">ذكر اليوم</h2>
        <span className="mute small">{x.cat.nm}</span>
      </div>
      <p className="dua-text">{x.t}</p>
      {x.f && (
        <p className="dua-fadl">
          <b>الفضل:</b> {x.f}
          {typeof x.c === 'number' && x.c > 1 && <> · <b className="num">×{x.c}</b></>}
        </p>
      )}
      {x.source && <p className="note">المصدر: {x.source}</p>}
      <div className="day-actions">
        <Button onClick={onTasbih}>عدّاد التسبيح</Button>
        <Button onClick={onLibrary}>أذكار {x.cat.nm}</Button>
      </div>
    </section>
  );
}
