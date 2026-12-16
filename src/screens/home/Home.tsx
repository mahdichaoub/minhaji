// Home (step S04, v23 look back in S19, alerts in S12): greeting, the «الآن» card, round icons and the deck of the day,
// over the bottom bar (MK1.1). The bell, and an alerts card second in the deck when something needs you (S12, D-S12-2).
// Layout and words kept from v23 (reference/v23/index.html 482–558, 2395–2412). Every number counts through
// core/counts (R07); every tap is saved at once (R03).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { nextPrayer } from '../../core/calendar';
import { CITIES, type CityId, type PrayerOffsets } from '../../core/prayer-times';
import { dayAndPeriod } from '../../core/day';
import { DEFAULT_HIJRI_OFFSET, hijriLabel } from '../../core/hijri';
import { nextPrayerWords, type PrayerName } from '../../core/time-words';
import { adhanToggleText, DEFAULT_ADHAN, toggleAdhan, type AdhanSetting } from '../../core/adhan';
import { markDone, nowTask, toggle, unitsOn, type DayMarks } from '../../core/today';
import { periods, type Period } from '../../content';
import { loadMarks, saveMarks } from '../../storage/day-marks';
import { loadKhatma, loadLast, loadQuranDay, loadQuranOptions } from '../../storage/quran';
import { khatmaPercent, khatmaTarget } from '../../core/quran';
import { loadNawawiDay, loadNawawiLast, loadRead } from '../../storage/nawawi';
import { dayKey } from '../../core/time';
import type { Store } from '../../storage/store';
import { Button, Deck, HomeShell, Icon, useCelebrate, useGrown, useMinuteClock, type IconName } from '../../ui';
import { DuaCard, HadithCard, PrayersCard, QuranCard, RemainingCard } from './DayCards';
import { needsYou } from '../../core/alerts';
import { AlertBell, AlertCard } from '../alerts/Alerts';
import { readAlerts } from '../alerts/read';
import { useDeckIndexAround } from '../alerts/deck';
import './home.css';

/** The next of the 5 prayers (moved to core/calendar in S09, shared with the calendar). */
export { nextPrayer } from '../../core/calendar';
const NO_OFFSETS: PrayerOffsets = {};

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
  offsets = NO_OFFSETS,
  schedule = periods,
  rem = DEFAULT_ADHAN,
  onRem,
  now: fixedNow,
}: {
  store: Store;
  onNavigate: (page: string) => void;
  city?: CityId;
  hijriOffset?: number;
  /** Minutes added to each prayer time («الصلاة والتنبيهات», S10). */
  offsets?: PrayerOffsets;
  /** The day's schedule with «برنامجي» (S10). */
  schedule?: readonly Period[];
  /** The adhan bells (S24, v23 «rem»): a tap on a prayer's bell changes them through onRem. */
  rem?: AdhanSetting;
  onRem?: (rem: AdhanSetting) => void;
  /** For tests; otherwise the minute clock. */
  now?: Date;
}) {
  const clock = useMinuteClock();
  const now = fixedNow ?? clock;
  const { day, period, times } = dayAndPeriod(now, city, offsets);
  const dayId = day.toDateString();
  const units = useMemo(() => unitsOn(day, hijriOffset, schedule), [dayId, hijriOffset, schedule]);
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

  // The alerts (S12): read again each minute and after each mark.
  const alerts = useMemo(
    () => readAlerts(store, now, city, offsets, hijriOffset, schedule),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, now.getTime(), marks, city, offsets, hijriOffset, schedule],
  );
  const urgent = needsYou(alerts);
  const [shown, setShown] = useDeckIndexAround(urgent.length > 0, 1);

  // v23 `toggleAdh` (reference 2982–2986): the bell's new state is saved, a short buzz, then v23's message.
  const [note, celebrate] = useCelebrate();
  const bell = (k: PrayerName) => {
    const next = toggleAdhan(rem, k);
    onRem?.(next);
    try { navigator.vibrate?.(10); } catch { /* no vibration */ }
    celebrate(adhanToggleText(next, k));
  };

  const pName = periods.find((p) => p.id === period)?.name ?? '';
  const n = nowTask(units, period, marks);
  // v23 #nowRing (485): the ring starts empty and fills to the time's share in 0.8 s.
  const ringIn = useGrown(period);
  const next = nextPrayer(now, city, offsets);
  const dateLabel = now.toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'long', numberingSystem: 'latn' });

  const mainButton = !n.first
    ? { label: 'عدّاد التسبيح', act: () => onNavigate('tasbih') }
    : n.first.target > 1
      ? { label: 'افتح العدّاد', act: () => onNavigate(`today:${period}:${n.first!.id}`) }
      : { label: 'تمّ ✓', act: () => change(markDone(marks, n.first!)) };

  return (
    <HomeShell onNavigate={(id) => id !== 'home' && onNavigate(id)}>
      <div className="home" data-testid="home">
        <div className="home-hero green-head">
          <header className="home-greet">
            <span className="home-pin" aria-hidden="true"><Icon name="pin" /></span>
            <div className="home-where">
              <p className="home-salam">السلام عليكم ورحمة الله</p>
              <h1 className="home-city">{CITIES[city][0]}</h1>
              <p className="home-date"><span>{hijriLabel(day, hijriOffset)}</span> · <span>{dateLabel}</span></p>
            </div>
            <div className="home-bell"><AlertBell alerts={alerts} onGo={onNavigate} /></div>
          </header>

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
                <circle className="fg" cx="20" cy="20" r="16" pathLength="100" strokeDasharray={`${ringIn ? n.counts.percent : 0} 100`} />
              </svg>
              <span className="num"><bdi dir="ltr">{n.counts.percent}%</bdi></span>
            </div>
            <div className="now-actions">
              <Button kind="primary" onClick={mainButton.act}>{mainButton.label}</Button>
              <Button onClick={() => onNavigate('today')}>المهام</Button>
            </div>
          </section>
        </div>
        {saveFailed && <p className="home-warn" role="alert">تعذّر الحفظ على الهاتف. ستبقى علاماتك ما دام التطبيق مفتوحاً.</p>}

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
            index={shown}
            onIndexChange={setShown}
            cards={[
              <RemainingCard key="rem" units={units.filter((u) => !u.plan)} marks={marks} period={period} onOpen={() => onNavigate('today:left')} />,
              ...(urgent.length ? [<AlertCard key="al" alerts={alerts} onGo={onNavigate} />] : []),
              <PrayersCard key="pp" marks={marks} now={now} period={period} times={times} rem={rem} onToggle={(id) => change(toggle(marks, id))} {...(onRem ? { onBell: bell } : {})} onCalendar={() => onNavigate('calendar')} />,
              <QuranCard key="q" {...quran} onOpen={() => onNavigate('quran')} />,
              <HadithCard key="h" day={day} {...nawawi} onOpen={(n) => onNavigate(`nawawi:${n}`)} />,
              <DuaCard key="d" day={day} onTasbih={() => onNavigate('tasbih')} onLibrary={() => onNavigate('library')} />,
            ]}
          />
        </div>
      </div>
      {note}
    </HomeShell>
  );
}
