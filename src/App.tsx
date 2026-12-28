// The app: Home (S04) opens first; «المكتبة» and «برنامجي» (S10, «programme:salat», an old address, opens «الإعدادات») set the day's acts and the prayer settings for every page; «ورد اليوم» (S05) and «عدّاد التسبيح» (S06, «tasbih:hour» opens on the hour dhikr) and «المصحف» (S07, «quran:<surah>:<ayah>» opens at an ayah) and «الأربعون النووية» (S08, «nawawi:<n>» opens a hadith) and «التقويم وأوقات الصلاة» (S09) open from Home and the menu; «تقدّمي» (S11) reads the saved days. A page id with no page yet open a page frame with the menu (MK1.2) that says so.
// The design file «Nour» stays at #gallery for screen pictures and checks.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { prayerTimes } from './core/prayer-times';
import { Home } from './screens/home/Home';
import { Today, type TodayStart } from './screens/today/Today';
import { Tasbih } from './screens/tasbih/Tasbih';
import { Quran } from './screens/quran/Quran';
import { Nawawi } from './screens/nawawi/Nawawi';
import { Calendar } from './screens/calendar/Calendar';
import { Library } from './screens/library/Library';
import { tajwid } from './tajwid';
import { Programme } from './screens/programme/Programme';
import { Progress } from './screens/progress/Progress';
import { isSettingsPage, isSettingsSection, SettingsScreen, type SettingsPart, type SettingsSection } from './screens/settings/SettingsScreen';
import { programmeWords } from './content';
import { dayAndPeriod } from './core/day';
import { personalSchedule } from './core/programme';
import { buildPlan, planSchedule } from './core/plan';
import { loadPlan } from './storage/plan';
import { hmToMinutes } from './core/time';
import { loadProgramme, openStore, saveSettings, type Settings } from './storage/programme';
import type { PeriodId } from './core/day';
import { createStore, refusedBackend, type Backend } from './storage/store';
import { onAlertOpen } from './native/adhan';
import { installDailyBackup, keptBackend } from './native/keep';
import { APP_PAGES, applyLook, BackProvider, installTapEffects, lookFor, PageShell, Stage, useBackLayer, type Look, type LookSetting } from './ui';
import { Gallery } from './ui/Gallery';
import { Splash } from './ui/Splash';
import { AdhanScreen, useAdhanNow } from './screens/adhan/AdhanScreen';
import { AlertToast } from './screens/alerts/AlertToast';
import { NotifyAsk, useNotifyAsk } from './screens/alerts/NotifyAsk';
import { usePhoneReminders } from './screens/alerts/usePhoneReminders';
import { BringBack } from './screens/bring-back/BringBack';
import { PlaceAsk, PlaceToast, usePlace } from './screens/place/usePlace';
import { isPhoneApp } from './native/reminders';

function useHash(): string {
  const [hash, setHash] = useState(() => (typeof location !== 'undefined' ? location.hash : ''));
  useEffect(() => {
    const f = () => setHash(location.hash);
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return hash;
}

/**
 * The phone's own storage. A full storage still opens (D-SAFE-1): what was saved shows, and a save that fails says so
 * on its screen. Only when the phone gives no storage at all does the app go on without one.
 */
function phoneBackend(): Backend {
  try {
    void localStorage.length; // null, or an error, when the phone refuses it
  } catch {
    return refusedBackend();
  }
  // D-KEEP-1: in the Android app every change is also copied to the app's own files.
  return isPhoneApp() ? keptBackend(localStorage) : localStorage;
}

/**
 * Pages can carry where to open: «today:left» (what is left today), «today:guide» (guided mode, S27), «today:<time>:<act>» (one act),
 * «tasbih:hour» (the hour dhikr) and «tasbih:hour:<n>» (the dhikr of that hour, from its alert, D-HOUR-HOLD-1),
 * «quran:<surah>:<ayah>» (a Quran link on a card) or «nawawi:<n>» (one hadith of the Forty).
 */
export function parsePage(page: string): { id: string; start?: TodayStart; at?: { s: number; a: number }; pg?: number; hadith?: number; hour?: true | number; index?: true; section?: SettingsSection } {
  const [id = 'home', a, b] = page.split(':');
  // D-TAJWID-MUSHAF-1: «quran:index» opens the Mushaf on its index (back from «دروس التجويد»)
  if (id === 'quran' && a === 'index') return { id, index: true };
  if (id === 'quran' && a === 'page') {
    // «quran:page:<n>» opens a page of the mushaf at its top (v23 `qopen` with data-pg, S25)
    const n = Number(b);
    return Number.isInteger(n) && n >= 1 && n <= 604 ? { id, pg: n } : { id };
  }
  if (id === 'quran') {
    const s = Number(a), n = Number(b ?? 1);
    return Number.isInteger(s) && s >= 1 && s <= 114 && Number.isInteger(n) && n >= 1 ? { id, at: { s, a: n } } : { id };
  }
  if (id === 'tasbih') return a !== 'hour' ? { id } : { id, hour: b && /^\d{1,2}$/.test(b) ? Number(b) : true };
  if (id === 'nawawi') {
    const n = Number(a);
    return a && Number.isInteger(n) && n >= 1 && n <= 42 ? { id, hadith: n } : { id };
  }
  // S34, D-EASY-5: «settings:<section>» opens «الإعدادات» at a section, or one of its two pages (quran, wird)
  if (id === 'settings') return isSettingsSection(a) ? { id, section: a } : { id };
  // D-SET-2: the old «الصلاة والتنبيهات» tab is «الإعدادات» now
  if (id === 'programme' && a === 'salat') return { id: 'settings' };
  if (id !== 'today' || !a) return { id };
  if (a === 'left') return { id, start: { left: true } };
  if (a === 'guide') return { id, start: { guide: true } };
  return { id, start: { period: a as PeriodId, ...(b ? { unitId: b } : {}) } };
}

function LaterPage({ page, onNavigate, onBack }: { page: string; onNavigate: (id: string) => void; onBack: () => void }) {
  useBackLayer(true, onBack);
  const title = APP_PAGES.find((p) => p.id === page)?.label ?? '';
  return (
    <PageShell title={title} page={page} onNavigate={onNavigate}>
      <div className="placeholder">
        <p>هذه الصفحة قيد الإنشاء، وتأتي في خطوة لاحقة.</p>
      </div>
    </PageShell>
  );
}

/**
 * Wakes the app at the next Fajr or Maghrib, so an open app turns to the night look at Maghrib and back to the
 * day look at Fajr by itself, with no tap. One timer to that moment, none while the app is hidden (R18); when the
 * app comes back into view it is drawn again with the right look.
 */
function useLookSwitch(now: Date, fajr: Date, maghrib: Date, city: Settings['city'], off: Settings['off']) {
  const [, wake] = useState(0);
  const at = now < fajr ? fajr : now < maghrib ? maghrib : prayerTimes(new Date(now.getTime() + 86400000), city, off).fajr;
  const when = at.getTime();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const arm = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      const wait = when - Date.now() + 500;
      timer = setTimeout(() => wake((n) => n + 1), Math.min(Math.max(wait, 0), 2 ** 31 - 1));
    };
    const onShow = () => {
      if (document.hidden) { clearTimeout(timer); return; }
      wake((n) => n + 1);
    };
    arm();
    document.addEventListener('visibilitychange', onShow);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onShow); };
  }, [when]);
}

/** `splash`: play the opening animation over the app (main.tsx turns it on at launch; tests leave it off). */
export function App({ backend, splash = false }: { backend?: Backend; splash?: boolean } = {}) {
  // Someone new starts calm (D-EASY-8); everyone else opens with what they had.
  const { store, settings: first } = useMemo(() => openStore(createStore(backend ?? phoneBackend()), isPhoneApp()), [backend]);
  // D-BRING-1: a phone with nothing saved is asked first whether to bring the data back from a backup file.
  const [bring, setBring] = useState(() => isPhoneApp() && store.keys().length === 0);
  // On the phone app, someone who has not chosen is asked once whether the times follow their location (D-LOC-1).
  const [settings, setSettings] = useState<Settings>(first);
  const latest = useRef(settings);
  /** The gallery's own night/light switch, for its screen pictures only (never saved). */
  const [galleryLook, setGalleryLook] = useState<LookSetting | null>(null);
  const changeSettings = (s: Settings) => {
    latest.current = s;
    setSettings(s);
    return saveSettings(store, s);
  };
  const where = usePlace(settings, (fn) => { changeSettings(fn(latest.current)); });
  const { city, hoff, off } = settings;
  const now = new Date();
  const t = prayerTimes(now, city, off);
  const look: Look = lookFor({ setting: galleryLook ?? settings.look, now, fajr: t.fajr, maghrib: t.maghrib });
  useLookSwitch(now, t.fajr, t.maghrib, city, off);
  useEffect(() => applyLook(look), [look]);
  const hash = useHash();
  const [page, setPage] = useState('home');
  // Today's minute plan «وقتي» (S30), for the day that began at Fajr; read again on every page change.
  const fajrDay = dayAndPeriod(now, city, off);
  const dayKey = fajrDay.day.toDateString();
  const plan = useMemo(() => buildPlan(fajrDay.day, fajrDay.times, loadPlan(store)), [store, page, city, off, dayKey]);
  // «برنامجي» is read again on every page change, so what you set there shows on the next page.
  const schedule = useMemo(() => {
    const periodOfTime = (at: string) => {
      const d = new Date();
      const m = hmToMinutes(at);
      d.setHours(Math.floor(m / 60), m % 60, 0, 0);
      return dayAndPeriod(d, city, off).period;
    };
    return planSchedule(personalSchedule(loadProgramme(store), periodOfTime, programmeWords.when), plan, fajrDay.day);
  }, [store, page, city, off, plan]);
  const place = { city, hijriOffset: hoff, offsets: off };
  usePhoneReminders(store, city, off, hoff, schedule, page, settings.rem, settings.alerts);
  const [adhanNow, closeAdhan] = useAdhanNow();
  const notify = useNotifyAsk(store, page === 'home' && !bring && settings.where !== 'ask' && !adhanNow);
  // S34: back from «الإعدادات» goes to the page it was opened from, at whatever section it is. Its two own pages (the
  // mushaf's, the wird's) and «برنامجي» opened from it come back to the section they were opened from (D-EASY-5); an own
  // page opened straight (the mushaf's index) goes back there at once.
  const settingsAt = useRef<SettingsPart>('adhan');
  const onSettingsAt = useCallback((at: SettingsPart) => { settingsAt.current = at; }, []);
  const settingsFrom = useRef({ page: 'home', opened: 'settings', inside: false });
  const programmeFrom = useRef<string | null>(null);
  const go = (id: string) => {
    const from = parsePage(page).id, to = parsePage(id).id;
    if (to === 'settings') {
      if (from !== 'settings' && !(from === 'programme' && programmeFrom.current)) {
        settingsFrom.current = { page: from === 'quran' ? 'quran:index' : from === 'today' ? 'today' : page, opened: id, inside: false };
      } else settingsFrom.current = { ...settingsFrom.current, ...(from === 'settings' ? { opened: 'settings', inside: true } : { inside: false }) };
    }
    programmeFrom.current = from === 'settings' && to === 'programme' ? (isSettingsPage(parsePage(page).section) ? page : `settings:${settingsAt.current}`) : null;
    setPage(id);
  };
  // D-ADHKAR-START-1: «اقرأ الأذكار» on a phone alert opens that adhkar list
  // D-HOUR-HOLD-1: and again when that page is already open but shows something else by now
  const [alertOpens, setAlertOpens] = useState(0);
  useEffect(() => onAlertOpen((p) => { setPage(p); setAlertOpens((n) => n + 1); }), []);
  // v23's tap bounce and the tapped box that screens open from (S21)
  useEffect(installTapEffects, []);
  // D-KEEP-1, D-BRING-1: the day's backup file, kept fresh, in the phone's Documents/Manhaji folder.
  useEffect(() => installDailyBackup(store), [store]);

  const renderPage = (page: string) => {
    const { id: pageId, start, at, pg, hadith, hour, index, section } = parsePage(page);
    const home = () => setPage('home');
    return pageId === 'home' ? (
      <Home store={store} onNavigate={go} {...place} schedule={schedule} rem={settings.rem} onRem={(rem) => changeSettings({ ...settings, rem })} byLocation={settings.where === 'auto'} banner={notify.settled} />
    ) : pageId === 'today' ? (
      <Today key={page} store={store} start={start} {...place} schedule={schedule} plan={plan} onNavigate={go} onBack={home} />
    ) : pageId === 'tasbih' ? (
      <Tasbih key={`${page}#${alertOpens}`} store={store} hour={hour ?? false} city={city} offsets={off} onNavigate={go} onBack={home} />
    ) : pageId === 'quran' ? (
      <Quran key={page} store={store} {...(at ? { start: at } : {})} {...(pg ? { startPage: pg } : {})} {...(index ? { onIndex: true } : {})} onNavigate={go} onBack={home} />
    ) : pageId === 'nawawi' ? (
      <Nawawi key={page} store={store} {...(hadith ? { start: hadith } : {})} onNavigate={go} onBack={home} />
    ) : pageId === 'calendar' ? (
      <Calendar key={page} store={store} {...place} schedule={schedule} onNavigate={go} onBack={home} />
    ) : pageId === 'library' ? (
      <Library key={page} store={store} onNavigate={go} onBack={home} />
    ) : tajwid.on && pageId === tajwid.page ? (
      <tajwid.Page key={page} store={store} onNavigate={go} onBack={() => setPage('quran:index')} />
    ) : pageId === 'programme' ? (
      <Programme key={page} store={store} settings={settings}
        tab={page === 'programme:time' ? 'time' : 'prog'} onNavigate={go} onBack={() => (programmeFrom.current ? go(programmeFrom.current) : home())} />
    ) : pageId === 'settings' ? (
      <SettingsScreen key={page} store={store} settings={settings} onSettings={changeSettings} section={section} inside={settingsFrom.current.inside}
        onAutoPlace={(on) => (on ? void where.locate() : where.byHand())} finding={where.busy} placeNote={where.last} onNavigate={go} onAt={onSettingsAt}
        onBack={() => (isSettingsPage(section) && settingsFrom.current.opened !== page ? go(`settings:${settingsAt.current}`) : setPage(settingsFrom.current.page))} />
    ) : pageId === 'progress' ? (
      <Progress key={page} store={store} {...place} schedule={schedule} onNavigate={go} onBack={home} />
    ) : (
      <LaterPage key={page} page={pageId} onNavigate={go} onBack={home} />
    );
  };

  return (
    <BackProvider>
      <div className="app" data-testid="app" data-look={look}>
        {hash === '#gallery' ? (
          <Gallery look={look} onToggleLook={() => setGalleryLook(look === 'night' ? 'light' : 'night')} />
        ) : (
          <Stage page={page} render={renderPage} />
        )}
        {hash !== '#gallery' && <AlertToast store={store} {...place} schedule={schedule} onOpen={go} />}
        {hash !== '#gallery' && <BringBack open={bring} store={store} onClose={() => setBring(false)} />}
        {hash !== '#gallery' && (
          <PlaceAsk open={!bring && settings.where === 'ask'} busy={where.busy} onUse={() => void where.locate()}
            onPick={() => { where.byHand(); go('settings:place'); }} onClose={where.byHand} />
        )}
        {hash !== '#gallery' && <NotifyAsk open={notify.open} onAllow={notify.allow} onLater={notify.later} />}
        {hash !== '#gallery' && <PlaceToast text={where.toast} />}
        {hash !== '#gallery' && adhanNow && <AdhanScreen now={adhanNow} city={city} onClose={closeAdhan} />}
        {splash && hash !== '#gallery' && <Splash />}
      </div>
    </BackProvider>
  );
}
