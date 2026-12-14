// Home (step S04): greeting, the «الآن» card, round icons and the deck of the day, over the bottom bar (MK1.1).
// Layout and words kept from v23 (reference/v23/index.html 482–558, 2395–2412). Every number counts through
// core/counts (R07); every tap is saved at once (R03).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CITIES, prayerTimes, type CityId } from '../../core/prayer-times';
import { dayAndPeriod } from '../../core/day';
import { DEFAULT_HIJRI_OFFSET, hijriLabel } from '../../core/hijri';
import { nextPrayerWords, type PrayerName } from '../../core/time-words';
import { markDone, nowTask, toggle, unitsOn, type DayMarks } from '../../core/today';
import { periods } from '../../content';
import { loadMarks, saveMarks } from '../../storage/day-marks';
import { loadKhatma, loadLast, loadQuranDay, loadQuranOptions } from '../../storage/quran';
import { khatmaPercent, khatmaTarget } from '../../core/quran';
import { loadNawawiDay, loadNawawiLast, loadRead } from '../../storage/nawawi';
import { addDays, dayKey } from '../../core/time';
import type { Store } from '../../storage/store';
import { Button, Deck, HomeShell, Icon, type IconName } from '../../ui';
import { DuaCard, HadithCard, PrayersCard, QuranCard, RemainingCard } from './DayCards';
import './home.css';

/** The minute clock: one timer to the next minute, none while the app is hidden (R18). */
export function useMinuteClock(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const arm = () => {
      clearTimeout(t);
      if (typeof document !== 'undefined' && document.hidden) return;
      const d = new Date();
      t = setTimeout(() => { setNow(new Date()); arm(); }, 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50);
    };
    const onShow = () => { if (!document.hidden) setNow(new Date()); arm(); };
    arm();
    document.addEventListener('visibilitychange', onShow);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', onShow); };
  }, []);
  return now;
}

const PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** The next of the 5 prayers after `now` (tomorrow's Fajr after Isha). */
export function nextPrayer(now: Date, city: CityId): { prayer: PrayerName; at: Date } {
  const t = prayerTimes(now, city);
  for (const p of PRAYERS) if (t[p] > now) return { prayer: p, at: t[p] };
  return { prayer: 'fajr', at: prayerTimes(addDays(now, 1), city).fajr };
}

const ICONS: { id: string; label: string; icon: IconName }[] = [
  { id: 'quran', label: 'المصحف', icon: 'quran' },
  { id: 'nawawi', label: 'الأربعون', icon: 'nawawi' },
  { id: 'tasbih', label: 'التسبيح', icon: 'tasbih' },
  { id: 'calendar', label: 'التقويم', icon: 'calendar' },
];

export function Home({
  store,
  onNavigate,
  city = 'marrakech',
  hijriOffset = DEFAULT_HIJRI_OFFSET,
  now: fixedNow,
}: {
  store: Store;
  onNavigate: (page: string) => void;
  city?: CityId;
  hijriOffset?: number;
  /** For tests; otherwise the minute clock. */
  now?: Date;
}) {
  const clock = useMinuteClock();
  const now = fixedNow ?? clock;
  const { day, period, times } = dayAndPeriod(now, city);
  const dayId = day.toDateString();
  const units = useMemo(() => unitsOn(day, hijriOffset), [dayId, hijriOffset]);
  // The Quran card (S07): last reading, khatma percent, today's pages of the target. Read when Home shows.
  const quran = useMemo(() => {
    const k = loadKhatma(store), d = loadQuranDay(store, day), key = dayKey(day);
    return { last: loadLast(store), percent: khatmaPercent(k), today: d.pg.length, target: khatmaTarget(k, d, key, loadQuranOptions(store).days) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, dayId]);
  // The hadith card (S08): hadiths read, the one read as today's, the last one opened.
  const nawawi = useMemo(
    () => ({ read: loadRead(store), readToday: loadNawawiDay(store, day), last: loadNawawiLast(store)?.n ?? null }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, dayId],
  );
  const [marks, setMarks] = useState<DayMarks>(() => loadMarks(store, day));
  useEffect(() => setMarks(loadMarks(store, day)), [dayId, store]);
  const [saveFailed, setSaveFailed] = useState(false);
  const change = useCallback(
    (next: DayMarks) => {
      setMarks(next);
      setSaveFailed(!saveMarks(store, day, next).ok);
    },
    [store, dayId],
  );

  const pName = periods.find((p) => p.id === period)?.name ?? '';
  const n = nowTask(units, period, marks);
  const next = nextPrayer(now, city);
  const dateLabel = now.toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'long', numberingSystem: 'latn' });

  const mainButton = !n.first
    ? { label: 'عدّاد التسبيح', act: () => onNavigate('tasbih') }
    : n.first.target > 1
      ? { label: 'افتح العدّاد', act: () => onNavigate(`today:${period}:${n.first!.id}`) }
      : { label: 'تمّ ✓', act: () => change(markDone(marks, n.first!)) };

  return (
    <HomeShell onNavigate={(id) => id !== 'home' && onNavigate(id)}>
      <div className="home" data-testid="home">
        <header className="home-greet">
          <div>
            <p className="home-salam">السلام عليكم ورحمة الله</p>
            <h1 className="home-city">{CITIES[city][0]}</h1>
            <p className="home-date"><span>{hijriLabel(day, hijriOffset)}</span> · <span>{dateLabel}</span></p>
          </div>
        </header>
        {saveFailed && <p className="home-warn" role="alert">تعذّر الحفظ على الهاتف. ستبقى علاماتك ما دام التطبيق مفتوحاً.</p>}

        <section className="now-card" aria-labelledby="now-k" data-testid="now-card">
          <div className="now-text">
            <p id="now-k" className="now-k">الآن · وقت {pName}</p>
            <h2 className="now-t">{n.first ? n.first.title : `أتممت مهام ${pName}`}</h2>
            <p className="now-s">
              {n.first
                ? `${n.first.parentTitle ? n.first.parentTitle + ' · ' : ''}باقي ${n.counts.left} من ${n.counts.total} في هذا الوقت`
                : 'تقبّل الله منك، وثبّتك على الطاعة'}
            </p>
            <p className="now-next" data-testid="next-prayer">{nextPrayerWords(next.prayer, next.at.getTime() - now.getTime())}</p>
          </div>
          <div className="now-ring" role="img" aria-label={`أنجزت ${n.counts.done} من ${n.counts.total}`}>
            <svg viewBox="0 0 40 40" aria-hidden="true">
              <circle className="bg" cx="20" cy="20" r="16" pathLength="100" />
              <circle className="fg" cx="20" cy="20" r="16" pathLength="100" strokeDasharray={`${n.counts.percent} 100`} />
            </svg>
            <span className="num">{n.counts.percent}%</span>
          </div>
          <div className="now-actions">
            <Button kind="primary" onClick={mainButton.act}>{mainButton.label}</Button>
            <Button onClick={() => onNavigate('today')}>المهام</Button>
          </div>
        </section>

        <nav className="home-icons" aria-label="اختصارات">
          {ICONS.map((i) => (
            <button key={i.id} type="button" onClick={() => onNavigate(i.id)}>
              <span className="home-orb"><Icon name={i.icon} /></span>
              <span>{i.label}</span>
            </button>
          ))}
        </nav>

        <div className="home-deck">
          <Deck
            label="بطاقات اليوم"
            cards={[
              <RemainingCard key="rem" units={units} marks={marks} period={period} onOpen={() => onNavigate('today:left')} />,
              <PrayersCard key="pp" marks={marks} now={now} period={period} times={times} onToggle={(id) => change(toggle(marks, id))} />,
              <QuranCard key="q" {...quran} onOpen={() => onNavigate('quran')} />,
              <HadithCard key="h" day={day} {...nawawi} onOpen={(n) => onNavigate(`nawawi:${n}`)} />,
              <DuaCard key="d" day={day} onTasbih={() => onNavigate('tasbih')} onLibrary={() => onNavigate('library')} />,
            ]}
          />
        </div>
      </div>
    </HomeShell>
  );
}
