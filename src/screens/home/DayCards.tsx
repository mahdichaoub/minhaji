// The 5 cards of Home's deck «بطاقات اليوم» (v23 remBox, ppBox, lrQ, lrN, duaBox: reference 558, 1750–1765,
// 2545–2556, 2861–2868). Texts come only from the data files (R19); nothing is retyped here.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { countByPeriod, countTasks } from '../../core/counts';
import { PERIODS, periodIndex, type PeriodId } from '../../core/day';
import type { PrayerTimes } from '../../core/prayer-times';
import { dayKey, formatTime } from '../../core/time';
import { PRAYER_NAMES, type PrayerName } from '../../core/time-words';
import { adhanOn, DEFAULT_ADHAN, type AdhanSetting } from '../../core/adhan';
import { doneCount, FARD_IDS, MOSQUE_IDS, toCountItems, unitDone, type DayMarks, type Unit } from '../../core/today';
import { needsYou, type Alert } from '../../core/alerts';
import { libraryCategories, loadNawawi, periods, type Hadith } from '../../content';
import { hadithOfDay } from '../../core/nawawi';
import { Art, Icon, Sheet, Sky } from '../../ui';

/** Whole days since 1970 for the worship day, as v23 counts them (`new Date(K+'T12:00:00')/864e5`). */
const TAB = Object.fromEntries(periods.map((p) => [p.id, p.tab])) as Record<PeriodId, string>;
const NAME = Object.fromEntries(periods.map((p) => [p.id, p.name])) as Record<PeriodId, string>;

const dayNumber = (day: Date): number => Math.floor(new Date(`${dayKey(day)}T12:00:00`).getTime() / 864e5);

/** One act on «المتبقي اليوم»: a whole act, or a list with the entries still open (v23 renderRem rows). */
export interface RemRow {
  /** The act's id, or the list's id. */
  id: string;
  /** The first open entry: Home opens the act there. */
  openId: string;
  title: string;
  fard: boolean;
  /** v23's small label: «باقي n من m» for a list, «done/n» for a counted dhikr, nothing for a simple act. */
  label: string;
}

/** v23 renderRem (reference 1751–1764): for one time, its open acts in order, each list once. */
export function remRows(units: readonly Unit[], marks: DayMarks, p: PeriodId): RemRow[] {
  const rows: RemRow[] = [];
  const seen = new Map<string, { row: RemRow; all: number; left: number }>();
  for (const u of units) {
    if (u.period !== p) continue;
    const key = u.parentId ?? u.id;
    const open = !unitDone(u, marks);
    let g = seen.get(key);
    if (!g) {
      g = { row: { id: key, openId: u.id, title: u.parentTitle ?? u.title, fard: u.fard, label: '' }, all: 0, left: 0 };
      seen.set(key, g);
    }
    g.all += 1;
    if (open) {
      if (g.left === 0) g.row.openId = u.id;
      g.left += 1;
    }
    if (!u.parentId && u.target > 1) g.row.label = `${Math.min(doneCount(u, marks), u.target)}/${u.target}`;
  }
  for (const g of seen.values()) {
    if (!g.left) continue;
    if (g.row.id !== g.row.openId || g.all > 1) g.row.label = g.all > 1 ? `باقي ${g.left} من ${g.all}` : g.row.label;
    rows.push(g.row);
  }
  return rows;
}

/** v23 shows 4 acts of each time, then «و n أخرى ‹». */
export const REM_ROWS = 4;

/**
 * v23 `remBox` (reference 1751–1764 and CSS 3352–3369, 3400, 3523): the alerts on top, then «المتبقي اليوم» with
 * «القائمة», «▶ ابدأ» and the count; then each time with open acts, from now, with its first 4 acts.
 * One change from v23, Mahdi's choice (15 Dec 2026, 22:38, «Keep both rules»): v23's card scrolls inside itself;
 * here it shows only the lines that fit (R10, no scrolling inside a card) and every row keeps a 48 px tap (R04).
 * Rows that do not fit are counted in that time's «و n أخرى ‹»; later times wait on «مهامي» and «القائمة».
 */
export function RemainingCard({
  units, marks, period, alerts = [], onGo, onList, onGuide,
}: {
  units: Unit[]; marks: DayMarks; period: PeriodId;
  /** The alerts that need you (v23 shows 4 at most, inside this card). */
  alerts?: readonly Alert[];
  /** Opens a page: «today:<time>» or «today:<time>:<act>». */
  onGo: (page: string) => void;
  /** «القائمة»: what is left today. */
  onList: () => void;
  /** «▶ ابدأ»: guided mode. */
  onGuide: () => void;
}) {
  const items = toCountItems(units, marks);
  const all = countTasks(items, period);
  const by = countByPeriod(items, period);
  const ci = periodIndex(period);
  const order = PERIODS.slice(ci).concat(PERIODS.slice(0, ci)).filter((p) => by[p].left > 0);
  const missed = PERIODS.slice(0, ci).filter((p) => by[p].left > 0);
  const shown = needsYou(alerts).slice(0, 4);
  // How many lines (a time's row, or one of its acts) fit in the card: start with all, drop one while it overflows.
  const card = useRef<HTMLElement>(null);
  const [fit, setFit] = useState(Infinity);
  const sig = `${order.join()}|${all.left}|${shown.length}|${missed.length}`;
  useLayoutEffect(() => { setFit(Infinity); }, [sig]);
  useLayoutEffect(() => {
    const el = card.current;
    if (!el || el.clientHeight <= 0 || el.scrollHeight <= el.clientHeight + 1 || fit <= 1) return;
    // one measure: keep the lines whose bottom, plus room for a «و n أخرى ‹», stays inside the card
    const box = el.getBoundingClientRect();
    const limit = box.bottom - (parseFloat(getComputedStyle(el).paddingBottom) || 0);
    const more = el.querySelector('.rmm')?.getBoundingClientRect().height || 48;
    let n = 0;
    if (box.height > 0) {
      for (const b of el.querySelectorAll('.rmp, .rmr')) {
        if (b.getBoundingClientRect().bottom + more <= limit) n += 1;
        else break;
      }
    }
    const all = lineCount(order.map((p) => remRows(units, marks, p).length));
    const now = Math.min(fit, all);
    // the measure may still leave a little over (a cut between two times): then one line less each time
    setFit(Math.max(1, n > 0 && n < now ? n : now - 1));
  });
  useEffect(() => {
    const el = card.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let h = el.clientHeight;
    const ro = new ResizeObserver(() => { if (el.clientHeight !== h) { h = el.clientHeight; setFit(Infinity); } });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  let budget = fit;
  return (
    <section ref={card} className="card day-card rmc" data-testid="card-remaining" aria-labelledby="rem-h">
      {(shown.length > 0 || missed.length > 0) && (
        <div className="rma" data-testid="rem-alerts">
          {shown.map((a, i) => (
            <div key={i} className={`al al-${a.level}`} role={a.level === 'd' ? 'alert' : 'status'} data-testid="alert">
              <p>
                {a.text}
                {a.go && <> <button type="button" className="al-go" onClick={() => onGo(`today:${a.go}`)}>افتحها</button></>}
              </p>
            </div>
          ))}
          {missed.length > 0 && !shown.some((a) => a.go) && (
            <div className="al al-w" role="status" data-testid="alert">
              <p>
                فاتتك أعمال من: {missed.map((p) => `${TAB[p]} (${by[p].left})`).join('، ')}. أتمّها إن استطعت.{' '}
                <button type="button" className="al-go" onClick={() => onGo(`today:${missed[0]}`)}>افتحها</button>
              </p>
            </div>
          )}
        </div>
      )}
      <div className="rmh">
        <h2 id="rem-h">المتبقي اليوم</h2>
        {all.left > 0 && (
          <>
            <button type="button" className="mlo" aria-label="قائمة ما لم أنجزه اليوم" onClick={onList}>
              <Icon name="list" size={16} />القائمة
            </button>
            <button type="button" className="gstart" aria-label="ابدأ الإرشاد خطوة بخطوة" onClick={onGuide}>▶ ابدأ</button>
            <em className="day-num num" aria-label={`باقي ${all.left} من ${all.total}`}>{all.left}</em>
          </>
        )}
      </div>
      {all.left === 0 ? (
        <p className="rmd day-done">أتممت كل مهام اليوم، تقبّل الله منك 🤍</p>
      ) : (
        <div className="rml">
          {order.map((p) => {
            if (budget < 1) return null;
            budget -= 1;
            const rows = remRows(units, marks, p);
            const k = Math.min(REM_ROWS, rows.length, budget);
            budget -= k;
            return (
              <div key={p} className="rm-time" data-testid={`rem-${p}`}>
                <button type="button" className={`rmp${p === period ? ' cur' : ''}`} onClick={() => onGo(`today:${p}`)}>
                  <span>{NAME[p]}{p === period ? ' · الآن' : periodIndex(p) < ci ? ' · فات وقته' : ''}</span>
                  <em className="num">{by[p].left}</em>
                </button>
                {rows.slice(0, k).map((r) => (
                  <button key={r.id} type="button" className={`rmr${r.fard ? ' fd' : ''}`} onClick={() => onGo(`today:${p}:${r.openId}`)}>
                    <i aria-hidden="true" />
                    <span>{r.title}</span>
                    {r.label && <small className="num">{r.label}</small>}
                  </button>
                ))}
                {rows.length > k && (
                  <button type="button" className="rmm" onClick={() => onGo(`today:${p}`)}>و {rows.length - k} أخرى ‹</button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/** The lines the card would show with room for all: each time's row and its first 4 acts. */
const lineCount = (rowsPerTime: number[]): number => rowsPerTime.reduce((n, r) => n + 1 + Math.min(REM_ROWS, r), 0);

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

/**
 * v23 `lrQ` (reference 2861–2863, CSS 74–82, 3205): the dark green card with «↻ تابع» on top when there is a last
 * reading, then «آخر قراءة» or «المصحف», the surah, the khatma line, a white button and the Quran stand picture.
 */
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
    <section className="card day-card lrc" data-testid="card-quran" aria-labelledby="q-h">
      {last && (
        <i className="rsm" aria-label="تابع القراءة">
          ↻ تابع: {last.n ? `سورة ${last.n} · ` : ''}{last.a > 1 ? `الآية ${last.a} · ` : ''}ص {last.pg}
        </i>
      )}
      <small>{last ? 'آخر قراءة' : 'المصحف'}</small>
      <h2 id="q-h" className="lr-t">{last ? (last.n ? `سورة ${last.n}` : `صفحة ${last.pg}`) : 'ابدأ ختمتك'}</h2>
      <span className="lr-s">{last ? `صفحة ${last.pg} · ` : ''}الختمة {percent}% · اليوم {today} من {target} صفحة</span>
      <button type="button" className="lr-b" onClick={onOpen}>{last ? 'أكمل القراءة ←' : 'افتح المصحف ←'}</button>
      <Art name="book" className="il day-art" />
    </section>
  );
}

/** v23 `nwToday` (S08: kept in `src/core/nawawi.ts`). */
export { hadithOfDay } from '../../core/nawawi';

/**
 * v23 `lrN` (reference 2865, CSS 75–81, 3206): the saffron card with «↻ تابع: الحديث n» on top when the last
 * hadith opened is another one, then today's hadith from the Forty, a dark button and the lantern.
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
    <section className="card day-card lrc alt" data-testid="card-hadith" aria-labelledby="h-h" aria-busy={list === null}>
      {last && last !== n && (
        <button type="button" className="rsm" aria-label={`تابع من الحديث ${last}`} onClick={() => onOpen(last)}>↻ تابع: الحديث {last}</button>
      )}
      <small>{readToday ? 'قرأت حديث اليوم ✓' : 'حديث اليوم · الأربعون النووية'}</small>
      <h2 id="h-h" className="lr-t">{h ? h.ti : '…'}</h2>
      <span className="lr-s num">الحديث {n} من {count} · قرأت {read.length}</span>
      <button type="button" className="lr-b" onClick={() => onOpen(n)}>اقرأ الحديث ←</button>
      <Art name="lamp" className="il day-art" />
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

/**
 * v23 `duaBox` (reference 2867, CSS 94–96, 196–198, 214, 572): «ذكر اليوم» and its kind, the dhikr in the middle,
 * its virtue in a saffron-edged box that opens the whole text with its source (v23 `lfadl`), and two buttons.
 */
export function DuaCard({ day, onTasbih, onLibrary }: { day: Date; onTasbih: () => void; onLibrary: () => void }) {
  const x = duaOfDay(day);
  const box = useRef<HTMLElement>(null);
  const [info, setInfo] = useState(false);
  useLayoutEffect(() => fitText(box.current, '.dua-text', 21), [x.id]);
  return (
    <section className="card day-card dua" data-testid="card-dua" aria-labelledby="d-h" ref={box}>
      <h2 id="d-h" className="dua-h">ذكر اليوم <small>{x.cat.nm}</small></h2>
      <div className="dcb"><p className="dua-text">{x.t}</p></div>
      {x.f && (
        <button type="button" className="dcf" onClick={() => setInfo(true)}>
          <b>الفضل:</b> {x.f}
          {typeof x.c === 'number' && x.c > 1 && <> · <b className="num">×{x.c}</b></>}
        </button>
      )}
      <div className="day-actions">
        <button type="button" className="edb" onClick={onTasbih}>عدّاد التسبيح</button>
        <button type="button" className="edb" onClick={onLibrary}>أذكار {x.cat.nm}</button>
      </div>
      <Sheet open={info} title={x.nm ?? 'ذكر اليوم'} onClose={() => setInfo(false)}>
        <p className="dua-text dua-sheet">{x.t}</p>
        {x.f && <p className="dua-fadl"><b>الفضل:</b> {x.f}</p>}
        {x.source && <p className="note">المصدر: {x.source}</p>}
      </Sheet>
    </section>
  );
}
