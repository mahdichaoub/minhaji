// «تقدّمي» (step S11): the faith score, today, the week or month, «أرقامي», the score's parts and the tasbih.
// Kept from v23 (reference/v23/index.html 747–751, 1586–1641, 2817–2840). Numbers count up from 0 each time their
// card shows (R08). Every percent comes from `core/counts` through `core/progress` (R07). The coach and the alerts
// come later (D-S11-3). Reads only: nothing is saved here.
import { useMemo, useState } from 'react';
import { adhkarLists, periods, progressWords, type Period } from '../../content';
import { countByPeriod } from '../../core/counts';
import { dayAndPeriod, type PeriodId } from '../../core/day';
import { DEFAULT_HIJRI_OFFSET } from '../../core/hijri';
import type { CityId, PrayerOffsets } from '../../core/prayer-times';
import {
  dayPercent, faithScore, fullDay, levelOf, myNumbers, streak, tasbihOf, trend, type DayData,
} from '../../core/progress';
import { khatmaCount } from '../../core/quran';
import { dayTotal } from '../../core/tasbih';
import { addDays, dayKey } from '../../core/time';
import { toCountItems, unitsOn } from '../../core/today';
import { loadMarks } from '../../storage/day-marks';
import { loadRead } from '../../storage/nawawi';
import { loadKhatma, loadQuranDay } from '../../storage/quran';
import type { Store } from '../../storage/store';
import { loadTasbihDay } from '../../storage/tasbih';
import { Button, CountUp, Deck, PageShell, useBackLayer, useMinuteClock } from '../../ui';
import './progress.css';

const NO_OFFSETS: PrayerOffsets = {};
const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
const WEEKDAY = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];

/** The first worship day with saved marks: days before it are not counted (v23 `S.start`). */
function firstDay(store: Store, today: string): string {
  const keys = store.keys().filter((k) => /^day\.\d{4}-\d\d-\d\d$/.test(k)).map((k) => k.slice(4)).sort();
  return keys[0] && keys[0] < today ? keys[0] : today;
}

function Bar({ name, value, label }: { name: string; value: number; label: string }) {
  return (
    <div className="pr-bar">
      <span>{name}</span>
      <div className="pr-track" aria-hidden="true"><i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>
      <em className="num">{label}</em>
    </div>
  );
}

export function Progress({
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
  offsets?: PrayerOffsets;
  schedule?: readonly Period[];
  now?: Date;
}) {
  useBackLayer(true, onBack);
  const clock = useMinuteClock();
  const now = fixedNow ?? clock;
  const { day, times } = dayAndPeriod(now, city, offsets);
  const todayKey = dayKey(day);
  const [range, setRange] = useState<7 | 30>(7);
  const [shown, setShown] = useState(0);

  const data = useMemo(() => {
    const start = firstDay(store, todayKey);
    const cache = new Map<number, DayData | null>();
    const at = (back: number): DayData | null => {
      if (cache.has(back)) return cache.get(back)!;
      const d = addDays(day, -back), key = dayKey(d);
      const v = key < start ? null : {
        key, marks: loadMarks(store, d), units: unitsOn(d, hijriOffset, schedule),
        quranPages: loadQuranDay(store, d).pg.length, tasbih: loadTasbihDay(store, d),
      };
      cache.set(back, v);
      return v;
    };
    const span = (from: number, n: number) => {
      const out: DayData[] = [];
      for (let b = from; b < from + n; b++) { const d = at(b); if (!d) break; out.push(d); }
      return out;
    };
    const today = at(0)!;
    const past7 = span(1, 7);
    // The worship day's times: a time before now has come (after midnight, before Fajr, all five have).
    const due = PRAYERS.filter((p) => now >= times[p]).length;
    const days = streak((b) => { const d = at(b); return d ? fullDay(d.marks) : null; });
    const score = faithScore(today, past7, due, days);
    const series = (n: number) => Array.from({ length: n }, (_, i) => {
      const b = n - 1 - i, d = at(b), date = addDays(day, -b);
      return { key: dayKey(date), date, value: d ? dayPercent(d) : null, today: b === 0 };
    });
    return {
      today, score, streak: days, numbers: myNumbers(past7), trend: trend(past7, span(8, 7)),
      byPeriod: countByPeriod(toCountItems(today.units, today.marks)),
      week: series(7), month: series(30),
      tasbih7: tasbihOf([today, ...past7]), tasbih30: tasbihOf([today, ...span(1, 29)]),
      khatma: khatmaCount(loadKhatma(store)), hadiths: loadRead(store).length, tasbihToday: dayTotal(today.tasbih),
    };
  }, [store, todayKey, hijriOffset, schedule, now.getTime()]);

  const { score } = data;
  const level = progressWords.levels[levelOf(score.score)];
  const todayPct = dayPercent(data.today);
  const series = range === 7 ? data.week : data.month;
  const valid = series.filter((x) => x.value != null);
  const average = valid.length ? Math.round(valid.reduce((s, x) => s + x.value!, 0) / valid.length) : 0;
  const tsb = range === 7 ? data.tasbih7 : data.tasbih30;
  const n = data.numbers;
  const key = (i: number) => (shown === i ? `on-${i}` : `off-${i}`);

  const cards = [
    <section key="score" className="card pr-card pr-score" data-testid="pr-score" aria-labelledby="pr-score-h">
      <div className="pr-head"><h2 id="pr-score-h" className="title">مقياس الإيمان</h2><small className="mute">آخر 7 أيام واليوم</small></div>
      <div className="pr-ring pr-ring-big" role="img" aria-label={`مقياس الإيمان ${score.score} من 100، ${level}`}>
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle className="bg" cx="20" cy="20" r="16" pathLength="100" />
          <circle className="fg" cx="20" cy="20" r="16" pathLength="100" strokeDasharray={`${score.score} 100`} />
        </svg>
        <b className="num" aria-hidden="true"><CountUp to={score.score} replayKey={key(0)} /></b>
      </div>
      <p className="pr-level">{level}</p>
      <div className="pr-pair">
        <div><b className="num"><CountUp to={data.streak} replayKey={key(0)} /></b><small>أيام الثبات</small></div>
        <div><b className="num">{score.days}</b><small>أيام محسوبة</small></div>
      </div>
    </section>,
    <section key="today" className="card pr-card" data-testid="pr-today" aria-labelledby="pr-today-h">
      <div className="pr-head">
        <h2 id="pr-today-h" className="title">اليوم</h2>
        <small className="mute">{day.toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'long', numberingSystem: 'latn' })}</small>
      </div>
      <div className="pr-ring" role="img" aria-label={`أنجزت ${todayPct}% من مهام اليوم`}>
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle className="bg" cx="20" cy="20" r="16" pathLength="100" />
          <circle className="fg" cx="20" cy="20" r="16" pathLength="100" strokeDasharray={`${todayPct} 100`} />
        </svg>
        <b className="num" aria-hidden="true"><bdi dir="ltr"><CountUp to={todayPct} replayKey={key(1)} />%</bdi></b>
      </div>
      <div className="pr-bars">
        {schedule.map((p) => {
          const c = data.byPeriod[p.id as PeriodId];
          return <Bar key={p.id} name={p.tab} value={c.total ? (c.done / c.total) * 100 : 0} label={`${c.done}/${c.total}`} />;
        })}
      </div>
    </section>,
    <section key="range" className="card pr-card pr-range" data-testid="pr-range" aria-labelledby="pr-range-h">
      <div className="pr-head">
        <h2 id="pr-range-h" className="title">الإنجاز اليومي</h2>
        <div className="pr-chips" role="group" aria-label="المدة">
          {([[7, 'أسبوع'], [30, 'شهر']] as const).map(([r, name]) => (
            <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}>{name}</button>
          ))}
        </div>
      </div>
      <div className={`pr-chart pr-chart-${range}`} role="img" aria-label={`نسبة الإنجاز اليومية، المعدّل ${average}%`}>
        {series.map((x) => (
          <div key={x.key} className={x.today ? 'is-today' : ''}><i style={{ height: `${Math.max(4, x.value ?? 0)}%` }} /></div>
        ))}
      </div>
      {range === 7 ? (
        <div className="pr-axis" aria-hidden="true">
          {series.map((x) => <span key={x.key}>{WEEKDAY[x.date.getDay()]}</span>)}
        </div>
      ) : (
        <div className="pr-axis pr-axis-ends" aria-hidden="true">
          <span className="num">{`${series[0]!.date.getDate()}/${series[0]!.date.getMonth() + 1}`}</span>
          <span>اليوم</span>
        </div>
      )}
      <div className="pr-pair">
        <div><b className="num"><CountUp to={average} replayKey={`${key(2)}-${range}`} />%</b><small>معدّل الإنجاز</small></div>
        <div><b className="num"><CountUp to={tsb.total} replayKey={`${key(2)}-${range}`} /></b><small>مجموع التسبيح</small></div>
      </div>
      {data.trend != null && (
        <p className="note">{data.trend >= 0 ? `صاعد ${data.trend} نقطة عن الأسبوع الماضي` : `نازل ${-data.trend} نقطة عن الأسبوع الماضي`}</p>
      )}
    </section>,
    <section key="numbers" className="card pr-card" data-testid="pr-numbers" aria-labelledby="pr-num-h">
      <div className="pr-head"><h2 id="pr-num-h" className="title">أرقامي</h2><small className="mute">{n.days === 0 ? 'تبدأ من الغد' : n.days === 1 ? 'أمس' : n.days === 2 ? 'آخر يومين' : `آخر ${n.days} أيام`}</small></div>
      <div className="pr-tiles">
        <div><b className="num"><CountUp to={n.fard} replayKey={key(3)} /><small>/{5 * n.days}</small></b><span>الصلوات الخمس</span></div>
        <div><b className="num"><CountUp to={n.mosque} replayKey={key(3)} /><small>/{5 * n.days}</small></b><span>في المسجد</span></div>
        <div><b className="num"><CountUp to={n.qada} replayKey={key(3)} /></b><span>صلوات القضاء</span></div>
        <div><b className="num"><CountUp to={data.khatma} replayKey={key(3)} /><small>/604</small></b><span>صفحات الختمة</span></div>
        <div><b className="num"><CountUp to={data.tasbihToday} replayKey={key(3)} /></b><span>تسبيح اليوم</span></div>
        <div><b className="num"><CountUp to={data.hadiths} replayKey={key(3)} /><small>/42</small></b><span>من الأربعين</span></div>
      </div>
    </section>,
    <section key="parts" className="card pr-card" data-testid="pr-parts" aria-labelledby="pr-parts-h">
      <div className="pr-head"><h2 id="pr-parts-h" className="title">مكوّنات المقياس</h2><small className="mute">من 100</small></div>
      <div className="pr-bars">
        {score.parts.map((p) => (
          <Bar key={p.id} name={p.name} value={p.value == null ? 0 : p.value * 100} label={p.value == null ? '—' : String(Math.round(p.value * 100))} />
        ))}
      </div>
      <p className="note">{progressWords.score_note}</p>
    </section>,
    <section key="tasbih" className="card pr-card" data-testid="pr-tasbih" aria-labelledby="pr-tsb-h">
      <div className="pr-head"><h2 id="pr-tsb-h" className="title">عدّاد التسبيح</h2><small className="mute">{range === 7 ? 'هذا الأسبوع' : 'هذا الشهر'}</small></div>
      {tsb.by.length ? (
        <div className="pr-tsb">
          {tsb.by.slice(0, 6).map(([k, c]) => (
            <div key={k}><span>{k === 'hz' ? 'ذكر الساعة' : adhkarLists.tasbih[Number(k)] ?? ''}</span><b className="num">{c}</b></div>
          ))}
        </div>
      ) : (
        <p className="mute">لم تبدأ التسبيح في هذه المدة بعد.</p>
      )}
      <Button kind="primary" icon="tasbih" className="pr-go" onClick={() => onNavigate('tasbih')}>افتح العدّاد</Button>
    </section>,
  ];

  return (
    <PageShell title="تقدّمي" page="progress" onNavigate={onNavigate}>
      <div className="pr" data-testid="progress">
        <Deck label="تقدّمي" cards={cards} index={shown} onIndexChange={setShown} />
      </div>
    </PageShell>
  );
}
