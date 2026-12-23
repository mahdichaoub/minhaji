// Home (step S04, v23 look back in S19, alerts in S12, Home as v23 in S27): the sky header with the greeting, the sun
// or moon and the bell, the saffron «الآن» card, 4 coloured squares and v23's 5 cards of the day, over the bottom bar.
// S27: the alerts sit inside the first card, as in v23 (no alerts card of their own any more, D-S27-1).
// Layout and words kept from v23 (reference/v23/index.html 482–558, 2395–2412). Every number counts through
// core/counts (R07); every tap is saved at once (R03).
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { nextPrayer } from '../../core/calendar';
import { placeName, type CityId, type PrayerOffsets } from '../../core/prayer-times';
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
import type { SaveResult, Store } from '../../storage/store';
import { Deck, HomeShell, Icon, TILES, motionOff, useCelebrate, useGrown, useMinuteClock, useOpeningDone, type IconName } from '../../ui';
import { DuaCard, EarlierActs, HadithCard, PrayersCard, QuranCard, RemainingCard, ResumeRow } from './DayCards';
import { AdhanBanner } from '../alerts/AdhanBanner';
import { AlertBell } from '../alerts/Alerts';
import { readAlerts } from '../alerts/read';
import { skyPicture, type WeatherKind } from '../../core/weather';
import { SKIES } from '../../ui/skies';
import { TILE_PICTURES } from '../../ui/tiles';
import { useWeather } from './useWeather';
import './home.css';

/**
 * D-MINI-1 (Mahdi, 18 Dec 2026): when Home is scrolled down and the «الآن» card has gone up past the top, a small bar
 * stays at the top with only the key facts: the act now, the next adhan and its time, the main button and a small ring.
 * It shows as soon as the card's top has gone more than MINI_AT px above the top of the scrolling column.
 * (18 Dec, Mahdi: "not working". The first rule waited for the whole card to leave, which never happens on a
 * tall phone, where Home only scrolls a little. Now the bar comes as soon as the card starts to go.)
 */
export const MINI_AT = 24;
export function miniShown(cardTop: number, cardHeight: number, top: number): boolean {
  return cardHeight > 0 && cardTop < top - MINI_AT;
}

/** The next of the 5 prayers (moved to core/calendar in S09, shared with the calendar). */
export { nextPrayer } from '../../core/calendar';
const NO_OFFSETS: PrayerOffsets = {};

/** v23 `nav.qa` (reference 557, CSS 3318–3320): 4 filled squares, each in its own colours (TILES); since D-TILES-1 each shows its own 3D picture. */
/** Home's first entrance plays once each time the app opens (D-PREM-4), not on every return to Home. */
let entered = false;

const ICONS: { id: keyof typeof TILES; label: string }[] = [
  { id: 'quran', label: 'المصحف' },
  { id: 'nawawi', label: 'الأربعون' },
  { id: 'tasbih', label: 'التسبيح' },
  { id: 'calendar', label: 'التقويم' },
];

/**
 * Mahdi's pick «Glowing sun and moon» (16 Dec 2026, D-SKY-1): a bigger sun with a soft glow by day, its rays turning
 * slowly, and a crescent with two twinkling stars from Maghrib until Fajr, beside the bell. The glow sits behind and
 * takes no room. With reduced motion, nothing moves.
 */
function SkyMark({ night, weather }: { night: boolean; weather?: WeatherKind | undefined }) {
  // D-WEATHER-1: no shining sun beside a picture of rain or clouds
  if (weather === 'rain' || weather === 'cloud') {
    return (
      <svg viewBox="0 0 40 40" data-sky={weather}>
        <path className="lsky-cloud" d="M12 27a7 7 0 0 1-.6-13.97A9.5 9.5 0 0 1 29.6 15.1 6 6 0 0 1 29.5 27z" />
        {weather === 'rain' && <path className="lsky-drop" d="M14 31l-1.6 4M21 31l-1.6 4M28 31l-1.6 4" />}
      </svg>
    );
  }
  return night ? (
    <svg viewBox="0 0 40 40" data-sky="moon">
      <path className="lsky-moon" d="M16.47 10.11A11 11 0 1 0 28.38 24.65A9.5 9.5 0 0 1 16.47 10.11z" />
      <path className="lsky-star lsky-tw" d="M33 5l1 2.3 2.3 1-2.3 1-1 2.3-1-2.3-2.3-1 2.3-1z" />
      <path className="lsky-star lsky-tw lsky-tw2" d="M6 28l.7 1.5 1.5.7-1.5.7-.7 1.5-.7-1.5-1.5-.7 1.5-.7z" />
      <circle className="lsky-star lsky-dot" cx="34.5" cy="27" r="1" />
    </svg>
  ) : (
    <svg viewBox="0 0 40 40" data-sky="sun">
      <path className="lsky-ray" d="M32.5 20.0L38.5 20.0M30.8 26.2L33.9 28.0M26.2 30.8L29.2 36.0M20.0 32.5L20.0 36.0M13.8 30.8L10.8 36.0M9.2 26.2L6.1 28.0M7.5 20.0L1.5 20.0M9.2 13.8L6.1 12.0M13.7 9.2L10.7 4.0M20.0 7.5L20.0 4.0M26.2 9.2L29.2 4.0M30.8 13.7L33.9 12.0" />
      <circle className="lsky-gold" cx="20" cy="20" r="9" />
      <circle className="lsky-shine" cx="18" cy="18" r="5.5" />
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
  byLocation = false,
  banner = true,
  now: fixedNow,
}: {
  store: Store;
  onNavigate: (page: string) => void;
  city?: CityId;
  hijriOffset?: number;
  /** Minutes added to each prayer time («الإعدادات», S10). */
  offsets?: PrayerOffsets;
  /** The day's schedule with «برنامجي» (S10). */
  schedule?: readonly Period[];
  /** The adhan bells (S24, v23 «rem»): a tap on a prayer's bell changes them through onRem. */
  rem?: AdhanSetting;
  onRem?: (rem: AdhanSetting) => SaveResult | void;
  /** The times follow where the phone is (D-LOC-1): the pin lights up and the header says so. */
  byLocation?: boolean;
  /** Whether the adhan banner may show (D-EASY-2): not before the notification question is settled (D-EASY-3). */
  banner?: boolean;
  /** For tests; otherwise the minute clock. */
  now?: Date;
}) {
  const clock = useMinuteClock();
  const now = fixedNow ?? clock;
  const { day, period, times } = dayAndPeriod(now, city, offsets);
  const dayId = day.toDateString();
  const units = useMemo(() => unitsOn(day, hijriOffset, schedule), [dayId, hijriOffset, schedule]);
  const acts = useMemo(() => units.filter((u) => !u.plan), [units]);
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

  // D-MINI-1: the small bar at the top once the «الآن» card has scrolled away.
  const homeRef = useRef<HTMLDivElement>(null);
  const nowRef = useRef<HTMLElement>(null);
  const [mini, setMini] = useState(false);
  useEffect(() => {
    const el = homeRef.current;
    if (!el) return;
    const check = () => {
      const c = nowRef.current?.getBoundingClientRect();
      // the top of Home, or of the screen if the whole page moved up
      setMini(c ? miniShown(c.top, c.height, Math.max(el.getBoundingClientRect().top, 0)) : false);
    };
    // capture: hears a scroll on Home or on anything around it (scroll events do not bubble)
    document.addEventListener('scroll', check, { passive: true, capture: true });
    return () => document.removeEventListener('scroll', check, { capture: true });
  }, []);

  // v23 `toggleAdh` (reference 2982–2986): the bell's new state is saved, a short buzz, then v23's message.
  const [note, celebrate] = useCelebrate();
  const bell = (k: PrayerName) => {
    const next = toggleAdhan(rem, k);
    setSaveFailed(onRem?.(next)?.ok === false);
    try { navigator.vibrate?.(10); } catch { /* no vibration */ }
    celebrate(adhanToggleText(next, k));
  };

  const pName = periods.find((p) => p.id === period)?.name ?? '';
  const n = nowTask(units, period, marks);
  // v23 #nowRing (485): the ring starts empty and fills to the time's share in 0.8 s.
  // It waits for the opening page to start fading, so the fill is seen (D-PREM-4).
  const opened = useOpeningDone();
  const ringIn = useGrown(period, opened);
  const [enter] = useState(() => !entered && !motionOff());
  useEffect(() => { entered = true; }, []);
  const next = nextPrayer(now, city, offsets);
  // the moon and the night sky from Maghrib until Fajr, the same moment the night look starts and ends
  const night = now >= times.maghrib || now < times.fajr;
  // D-WEATHER-1: the picture in the «الآن» card, by the time of day and the weather when it is known
  const weather = useWeather(store, city, now);
  const pic = skyPicture(now, times, weather);
  const dateLabel = now.toLocaleDateString('ar-MA', { weekday: 'long', day: 'numeric', month: 'long', numberingSystem: 'latn' });

  const mainButton = !n.first
    ? { label: 'عدّاد التسبيح', act: () => onNavigate('tasbih') }
    : n.first.target > 1
      ? { label: 'افتح العدّاد', act: () => onNavigate(`today:${period}:${n.first!.id}`) }
      : { label: 'تمّ بحمد الله', act: () => change(markDone(marks, n.first!)) };

  return (
    <HomeShell onNavigate={(id) => id !== 'home' && onNavigate(id)}>
      <div ref={homeRef} className={`home${enter ? ' is-enter' : ''}`} data-testid="home">
        <div className={`home-mini${mini ? ' is-on' : ''}`} data-testid="home-mini">
          {mini && <div className={`home-mini-bar${night ? ' is-night' : ''}`}>
            <svg className="home-mini-ring" viewBox="0 0 40 40" role="img" aria-label={`أنجزت ${n.counts.done} من ${n.counts.total}`}>
              <circle className="bg" cx="20" cy="20" r="15" />
              <path className="fg" d="M20 5a15 15 0 1 1 0 30a15 15 0 1 1 0-30" pathLength="100" strokeDasharray={`${n.counts.percent} 100`} />
            </svg>
            <div className="home-mini-text">
              <p className="home-mini-t">{n.first ? n.first.title : `أتممت مهام ${pName}`}</p>
              <p className="home-mini-s"><b>{nextPrayerWords(next.prayer, next.at.getTime() - now.getTime())}</b> · <span className="num">الأذان {formatTime(next.at)}</span></p>
            </div>
            <button type="button" className="pbtn" onClick={mainButton.act}>{mainButton.label}</button>
          </div>}
        </div>
        <div className={`home-hero hero-sky${night ? ' is-night' : ''}`} data-sky={night ? 'night' : 'day'}>
          <header className="home-greet">
            <div className="home-where">
              <p className="home-salam"><span className={`home-pin${byLocation ? ' is-on' : ''}`} aria-hidden="true"><Icon name="pin" size={16} /></span>السلام عليكم ورحمة الله</p>
              <h1 className="home-city">{placeName(city)}{byLocation && <small className="home-byloc" data-testid="home-byloc"> · حسب موقعك</small>}</h1>
              <p className="home-date"><span>{hijriLabel(day, hijriOffset)}</span> · <span>{dateLabel}</span></p>
            </div>
            <span className="home-lsky" aria-hidden="true" data-testid="home-sky"><SkyMark night={night} weather={weather} /></span>
            {/* D-EASY-1: the gear beside the bell; the pin became a small mark beside the greeting to give it room */}
            <div className="home-tools">
              <div className="home-bell"><AlertBell alerts={alerts} onGo={onNavigate} /></div>
              <button type="button" className="al-bell" aria-label="الإعدادات" data-testid="home-gear" onClick={() => onNavigate('settings')}><Icon name="settings" /></button>
            </div>
          </header>

          <section ref={nowRef} className={`now-card${n.first ? '' : ' all-done'}`} aria-labelledby="now-k" data-testid="now-card">
            <img className="now-pic" src={SKIES[pic]} data-pic={pic} alt="" aria-hidden="true" decoding="async" />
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
        {saveFailed && <p className="home-warn" role="alert">لم يُحفظ آخر تغيير. تأكّد من مساحة الهاتف.</p>}

        {banner && <AdhanBanner store={store} rem={rem} onFix={() => onNavigate('settings:phone')} />}

        <nav className="home-icons" aria-label="اختصارات">
          {ICONS.map((i) => (
            <button key={i.id} type="button" onClick={() => onNavigate(i.id)} data-tile={i.id}
              style={{ '--c1': TILES[i.id][0], '--c2': TILES[i.id][1] } as CSSProperties}>
              <span className="home-orb"><img src={TILE_PICTURES[i.id]} alt="" aria-hidden="true" decoding="async" draggable={false} /></span>
              <span>{i.label}</span>
            </button>
          ))}
        </nav>

        {/* D-HOME-3: reading in one tap, the acts of the time now, then the earlier ones in one quiet line */}
        <div className="home-flow">
          {quran.last && <ResumeRow last={quran.last} onGo={onNavigate} />}
          <RemainingCard key={period} units={acts} marks={marks} period={period} alerts={alerts} onGo={onNavigate}
            onGuide={() => onNavigate('today:guide')} onTick={(u) => change(toggle(marks, u.id))} />
          <EarlierActs units={acts} marks={marks} period={period} onGo={onNavigate} onList={() => onNavigate('today:left')} />
        </div>

        <div className="home-deck">
          <Deck
            label="بطاقات اليوم"
            index={shown}
            onIndexChange={setShown}
            cards={[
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
