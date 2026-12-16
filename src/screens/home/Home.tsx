// Home (step S04, v23 look back in S19, alerts in S12, Home as v23 in S27): the sky header with the greeting, the sun
// or moon and the bell, the saffron «الآن» card, 4 coloured squares and v23's 5 cards of the day, over the bottom bar.
// S27: the alerts sit inside the first card, as in v23 (no alerts card of their own any more, D-S27-1).
// Layout and words kept from v23 (reference/v23/index.html 482–558, 2395–2412). Every number counts through
// core/counts (R07); every tap is saved at once (R03).
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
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
import { dayKey, formatTime } from '../../core/time';
import type { Store } from '../../storage/store';
import { Deck, HomeShell, Icon, TILES, useCelebrate, useGrown, useMinuteClock, type IconName } from '../../ui';
import { DuaCard, HadithCard, PrayersCard, QuranCard, RemainingCard } from './DayCards';
import { AlertBell } from '../alerts/Alerts';
import { readAlerts } from '../alerts/read';
import './home.css';

/** The next of the 5 prayers (moved to core/calendar in S09, shared with the calendar). */
export { nextPrayer } from '../../core/calendar';
const NO_OFFSETS: PrayerOffsets = {};

/** v23 `nav.qa` (reference 557, CSS 3318–3320): 4 filled squares, each in its own colours (TILES), white icon. */
const ICONS: { id: keyof typeof TILES; label: string; icon: IconName }[] = [
  { id: 'quran', label: 'المصحف', icon: 'quran' },
  { id: 'nawawi', label: 'الأربعون', icon: 'nawawi' },
  { id: 'tasbih', label: 'التسبيح', icon: 'tasbih' },
  { id: 'calendar', label: 'التقويم', icon: 'calendar' },
];

/** v23 MOONI and SUNI (reference 2967–2968): the moon after Maghrib, the sun by day, beside the bell. */
function SkyMark({ night }: { night: boolean }) {
  return night ? (
    <svg viewBox="0 0 32 32" data-sky="moon">
      <path className="lsky-gold" d="M21 22.5A9.5 9.5 0 0 1 12.2 7a10 10 0 1 0 12.8 13.4 9.4 9.4 0 0 1-4 2.1z" />
      <path className="lsky-star" d="M25 6l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8z" />
    </svg>
  ) : (
    <svg viewBox="0 0 32 32" data-sky="sun">
      <circle className="lsky-gold" cx="16" cy="16" r="6.5" />
      <path className="lsky-ray" d="M16 3.5v3M16 25.5v3M3.5 16h3M25.5 16h3M7.2 7.2l2.1 2.1M22.7 22.7l2.1 2.1M7.2 24.8l2.1-2.1M22.7 9.3l2.1-2.1" />
    </svg>
  );
}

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
  const [shown, setShown] = useState(0);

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
  // the moon and the night sky from Maghrib until Fajr, the same moment the night look starts and ends
  const night = now >= times.maghrib || now < times.fajr;
  const dateLabel = now.toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'long', numberingSystem: 'latn' });

  const mainButton = !n.first
    ? { label: 'عدّاد التسبيح', act: () => onNavigate('tasbih') }
    : n.first.target > 1
      ? { label: 'افتح العدّاد', act: () => onNavigate(`today:${period}:${n.first!.id}`) }
      : { label: 'تمّ ✓', act: () => change(markDone(marks, n.first!)) };

  return (
    <HomeShell onNavigate={(id) => id !== 'home' && onNavigate(id)}>
      <div className="home" data-testid="home">
        <div className={`home-hero hero-sky${night ? ' is-night' : ''}`} data-sky={night ? 'night' : 'day'}>
          <header className="home-greet">
            <span className="home-pin" aria-hidden="true"><Icon name="pin" /></span>
            <div className="home-where">
              <p className="home-salam">السلام عليكم ورحمة الله</p>
              <h1 className="home-city">{CITIES[city][0]}</h1>
              <p className="home-date"><span>{hijriLabel(day, hijriOffset)}</span> · <span>{dateLabel}</span></p>
            </div>
            <span className="home-lsky" aria-hidden="true" data-testid="home-sky"><SkyMark night={night} /></span>
            <div className="home-bell"><AlertBell alerts={alerts} onGo={onNavigate} /></div>
          </header>

          <section className={`now-card${n.first ? '' : ' all-done'}`} aria-labelledby="now-k" data-testid="now-card">
            <div className="now-text">
              <p id="now-k" className="now-k">الآن · وقت {pName}</p>
              <h2 className="now-t">{n.first ? n.first.title : `أتممت مهام ${pName}`}</h2>
              <p className="now-s">
                {n.first
                  ? `${n.first.parentTitle ? n.first.parentTitle + ' · ' : ''}باقي ${n.counts.left} من ${n.counts.total} في هذا الوقت`
                  : 'تقبّل الله منك، وثبّتك على الطاعة'}
              </p>
              <p className="now-next"><b data-testid="next-prayer">{nextPrayerWords(next.prayer, next.at.getTime() - now.getTime())}</b> · <span className="num" data-testid="next-adhan">الأذان {formatTime(next.at)}</span></p>
              <div className="now-actions">
                <button type="button" className="pbtn" onClick={mainButton.act}>{mainButton.label}</button>
                <button type="button" className="pbtn gh" onClick={() => onNavigate('today')}>المهام</button>
              </div>
            </div>
            <svg className="now-ring" viewBox="0 0 150 150" role="img" aria-label={`أنجزت ${n.counts.done} من ${n.counts.total}`} data-percent={n.counts.percent}>
              <circle className="bg" cx="75" cy="75" r="50" />
              <path className="fg" d="M75 25a50 50 0 1 1 0 100a50 50 0 1 1 0-100" pathLength="100" strokeDasharray={`${ringIn ? n.counts.percent : 0} 100`} />
              <path className="chk" d="M56 76l13 13 25-27" opacity={n.first ? 0 : 1} />
            </svg>
          </section>
        </div>
        <div className="home-sheet">
        {saveFailed && <p className="home-warn" role="alert">تعذّر الحفظ على الهاتف. ستبقى علاماتك ما دام التطبيق مفتوحاً.</p>}

        <nav className="home-icons" aria-label="اختصارات">
          {ICONS.map((i) => (
            <button key={i.id} type="button" onClick={() => onNavigate(i.id)} data-tile={i.id}
              style={{ '--c1': TILES[i.id][0], '--c2': TILES[i.id][1] } as CSSProperties}>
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
              <RemainingCard key="rem" units={units.filter((u) => !u.plan)} marks={marks} period={period} alerts={alerts} onGo={onNavigate}
                onList={() => onNavigate('today:left')} onGuide={() => onNavigate('today:guide')} />,
              <PrayersCard key="pp" marks={marks} now={now} period={period} times={times} rem={rem} onToggle={(id) => change(toggle(marks, id))} {...(onRem ? { onBell: bell } : {})} onCalendar={() => onNavigate('calendar')} />,
              <QuranCard key="q" {...quran} onOpen={() => onNavigate('quran')} />,
              <HadithCard key="h" day={day} {...nawawi} onOpen={(n) => onNavigate(`nawawi:${n}`)} />,
              <DuaCard key="d" day={day} onTasbih={() => onNavigate('tasbih')} onLibrary={() => onNavigate('library')} />,
            ]}
          />
        </div>
        </div>
      </div>
      {note}
    </HomeShell>
  );
}
