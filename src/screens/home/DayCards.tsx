// Home's day cards. In the column (D-HOME-3): «تابع القراءة», the acts of the time now, and one folded line for the
// earlier times. In the deck «بطاقات اليوم»: v23's ppBox, lrQ, lrN, duaBox (reference 558, 2545–2556, 2861–2868). Texts come only from the data files (R19); nothing is retyped here.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { countByPeriod, countTasks } from '../../core/counts';
import { PERIODS, periodIndex, type PeriodId } from '../../core/day';
import type { PrayerTimes } from '../../core/prayer-times';
import { dayKey, formatTime } from '../../core/time';
import { PRAYER_NAMES, type PrayerName } from '../../core/time-words';
import { adhanOn, DEFAULT_ADHAN, type AdhanSetting } from '../../core/adhan';
import { doneCount, FARD_IDS, MOSQUE_IDS, nowTask, toCountItems, unitDone, type DayMarks, type Unit } from '../../core/today';
import { needsYou, type Alert } from '../../core/alerts';
import { libraryCategories, loadNawawi, periods, type Hadith } from '../../content';
import { hadithOfDay } from '../../core/nawawi';
import { Art, Icon, Sheet, Sky } from '../../ui';

/** Whole days since 1970 for the worship day, as v23 counts them (`new Date(K+'T12:00:00')/864e5`). */
const TAB = Object.fromEntries(periods.map((p) => [p.id, p.tab])) as Record<PeriodId, string>;

const dayNumber = (day: Date): number => Math.floor(new Date(`${dayKey(day)}T12:00:00`).getTime() / 864e5);

/** One act on Home's acts card: a whole act, or a list with the entries still open (v23 renderRem rows). */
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

/** D-HOME-3: the acts card shows 3 acts at a time; «عرض الكل» opens the rest. */
export const REM_ROWS = 3;

/** «تابع القراءة» (D-HOME-3): one tap back to the last ayah read. Shows only once there is a last reading. */
export function ResumeRow({ last, onGo }: { last: { pg: number; s: number; a: number; n: string }; onGo: (page: string) => void }) {
  const place = last.n ? `سورة ${last.n}${last.a > 1 ? ` · الآية ${last.a}` : ''}` : 'المصحف';
  return (
    <button type="button" className="card home-resume" data-testid="home-resume"
      onClick={() => onGo(last.s && last.a ? `quran:${last.s}:${last.a}` : `quran:page:${last.pg}`)}>
      <span className="hr-text"><small>تابع القراءة · صفحة <span className="num">{last.pg}</span></small><b>{place}</b></span>
      <span className="hr-go">أكمل ←</span>
    </button>
  );
}

/**
 * «أعمال <الوقت>» (D-HOME-3, Mahdi's pick of 23 Dec 2026, in place of v23's `remBox`): the acts of the time now only,
 * «done من all» with a bar, and the first 3 still open. A simple act is ticked here; a list or a counted act opens.
 * The first alert that needs you stays on top (D-S27-1); the bell holds them all.
 */
export function RemainingCard({
  units, marks, period, alerts = [], onGo, onGuide, onTick,
}: {
  units: Unit[]; marks: DayMarks; period: PeriodId;
  alerts?: readonly Alert[];
  /** Opens a page: «today:<time>» or «today:<time>:<act>». */
  onGo: (page: string) => void;
  /** «▶ ابدأ»: guided mode. */
  onGuide: () => void;
  /** Ticks a simple act, or takes the tick back. */
  onTick: (u: Unit) => void;
}) {
  // The last act ticked here keeps its place, marked, until the next tick: a wrong tap can be taken back.
  const [ticked, setTicked] = useState<string | null>(null);
  const items = toCountItems(units, marks);
  const ci = periodIndex(period);
  const day = countTasks(items, period);
  const { counts } = nowTask(units, period, marks);
  // D-HOME-DUE-1: only the times that have come count as left.
  const due = countTasks(items.filter((i) => periodIndex(i.period) <= ci), period);
  const rows = remRows(units, ticked ? { ...marks, [ticked]: 0 } : marks, period).slice(0, REM_ROWS);
  const alert = needsYou(alerts)[0];
  const name = TAB[period];
  return (
    <section className="card rmc" data-testid="card-remaining" aria-labelledby="rem-h">
      {alert && (
        <div className="rma" data-testid="rem-alerts">
          <div className={`al al-${alert.level}`} role={alert.level === 'd' ? 'alert' : 'status'} data-testid="alert">
            <p>
              {alert.text}
              {alert.go && <> <button type="button" className="al-go" onClick={() => onGo(`today:${alert.go}`)}>افتحها</button></>}
            </p>
          </div>
        </div>
      )}
      <div className="rmh">
        <h2 id="rem-h">أعمال {name}</h2>
        <span className="day-count num">{counts.done} من {counts.total}</span>
      </div>
      <div className="rm-bar" role="progressbar" aria-label={`ما أنجزته من أعمال ${name}`} aria-valuemin={0} aria-valuemax={counts.total} aria-valuenow={counts.done}>
        <i style={{ inlineSize: `${counts.percent}%` }} />
      </div>
      {rows.length > 0 && (
        <div className="rml">
          {rows.map((r) => {
            const u = units.find((x) => x.id === r.openId)!;
            const simple = !u.parentId && u.target <= 1;
            const open = () => onGo(`today:${period}:${r.openId}`);
            return (
              <div key={r.id} className={`rmr${r.fard ? ' fd' : ''}`}>
                {simple && (
                  <button type="button" className="rmk" aria-pressed={unitDone(u, marks)} aria-label={`تمّ: ${r.title}`} onClick={() => { setTicked(u.id); onTick(u); }}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                  </button>
                )}
                <button type="button" className="rmt" onClick={open}>
                  {!simple && <i aria-hidden="true"><Icon name="list" size={16} /></i>}
                  <span>{r.title}</span>
                  {r.label && <small className="num">{r.label}</small>}
                </button>
              </div>
            );
          })}
        </div>
      )}
      {day.left === 0 ? (
        <p className="rmd day-done">أتممت كل مهام اليوم، تقبّل الله منك 🤍</p>
      ) : due.left === 0 ? (
        <p className="rmd day-done" data-testid="rem-due-done">لا شيء فاتك حتى الآن، وما بعده يظهر في وقته 🤍</p>
      ) : counts.left === 0 && (
        <p className="rmd day-done" data-testid="rem-now-done">أتممت أعمال {name}، تقبّل الله منك 🤍</p>
      )}
      <div className="rmf">
        <button type="button" className="rm-all" aria-label={`عرض كل أعمال ${name}`} onClick={() => onGo(`today:${period}`)}>عرض الكل</button>
        {day.left > 0 && <button type="button" className="gstart" aria-label="ابدأ الإرشاد خطوة بخطوة" onClick={onGuide}>▶ ابدأ</button>}
      </div>
    </section>
  );
}

/** The earlier times of the day with acts still open (D-HOME-3): one quiet line, closed until asked for. */
export function EarlierActs({ units, marks, period, onGo, onList }: {
  units: readonly Unit[]; marks: DayMarks; period: PeriodId;
  onGo: (page: string) => void;
  /** «القائمة»: everything left today. */
  onList: () => void;
}) {
  const [open, setOpen] = useState(false);
  const by = countByPeriod(toCountItems(units, marks), period);
  const times = PERIODS.slice(0, periodIndex(period)).filter((p) => by[p].left > 0);
  if (!times.length) return null;
  return (
    <div className="home-earlier" data-testid="home-earlier">
      <button type="button" className="he-line" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>أعمال سبقت اليوم، أكملها إن شئت</span>
        <Icon name="next" size={18} />
      </button>
      {open && (
        <div className="he-times">
          {times.map((p) => (
            <button key={p} type="button" className="he-time" data-testid={`rem-${p}`} onClick={() => onGo(`today:${p}`)}>
              <b>{TAB[p]}</b><small>باقي <span className="num">{by[p].left}</span></small>
            </button>
          ))}
          <button type="button" className="he-time" aria-label="قائمة ما لم أنجزه اليوم" onClick={onList}>
            <b>القائمة كاملة</b><Icon name="list" size={18} />
          </button>
        </div>
      )}
    </div>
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
