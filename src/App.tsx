// The app: Home (S04) opens first; «المكتبة» and «برنامجي» (S10, «programme:salat» opens «الصلاة والتنبيهات») set the day's acts and the prayer settings for every page; «ورد اليوم» (S05) and «عدّاد التسبيح» (S06, «tasbih:hour» opens on the hour dhikr) and «المصحف» (S07, «quran:<surah>:<ayah>» opens at an ayah) and «الأربعون النووية» (S08, «nawawi:<n>» opens a hadith) and «التقويم وأوقات الصلاة» (S09) open from Home, the tab bar and «المزيد» (S17, the tab bar replaces the menu); «تقدّمي» (S11) reads the saved days. A page id with no page yet opens a page frame that says so.
// The design file stays at #gallery for screen pictures and checks.
import { useEffect, useMemo, useState } from 'react';
import { prayerTimes } from './core/prayer-times';
import { Home } from './screens/home/Home';
import { Today, type TodayStart } from './screens/today/Today';
import { Tasbih } from './screens/tasbih/Tasbih';
import { Quran } from './screens/quran/Quran';
import { Nawawi } from './screens/nawawi/Nawawi';
import { Calendar } from './screens/calendar/Calendar';
import { Library } from './screens/library/Library';
import { Programme } from './screens/programme/Programme';
import { Progress } from './screens/progress/Progress';
import { More } from './screens/more/More';
import { programmeWords } from './content';
import { dayAndPeriod } from './core/day';
import { personalSchedule } from './core/programme';
import { hmToMinutes } from './core/time';
import { loadProgramme, loadSettings, saveSettings, type Settings } from './storage/programme';
import type { PeriodId } from './core/day';
import { createStore, memoryBackend, type Backend } from './storage/store';
import { APP_PAGES, applyLook, BackProvider, lookFor, PageShell, useBackLayer, useSystemDark, type Look, type LookSetting } from './ui';
import { Gallery } from './ui/Gallery';
import { Splash } from './ui/Splash';
import { AlertToast } from './screens/alerts/AlertToast';
import { usePhoneReminders } from './screens/alerts/usePhoneReminders';

function useHash(): string {
  const [hash, setHash] = useState(() => (typeof location !== 'undefined' ? location.hash : ''));
  useEffect(() => {
    const f = () => setHash(location.hash);
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return hash;
}

/** The phone's own storage, or memory when the phone refuses it (private mode). */
function phoneBackend(): Backend {
  try {
    const k = '__manhaji_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    return memoryBackend();
  }
}

/**
 * Pages can carry where to open: «today:left» (what is left today), «today:<time>:<act>» (one act),
 * «quran:<surah>:<ayah>» (a Quran link on a card) or «nawawi:<n>» (one hadith of the Forty).
 */
export function parsePage(page: string): { id: string; start?: TodayStart; at?: { s: number; a: number }; hadith?: number } {
  const [id = 'home', a, b] = page.split(':');
  if (id === 'quran') {
    const s = Number(a), n = Number(b ?? 1);
    return Number.isInteger(s) && s >= 1 && s <= 114 && Number.isInteger(n) && n >= 1 ? { id, at: { s, a: n } } : { id };
  }
  if (id === 'nawawi') {
    const n = Number(a);
    return a && Number.isInteger(n) && n >= 1 && n <= 42 ? { id, hadith: n } : { id };
  }
  if (id !== 'today' || !a) return { id };
  if (a === 'left') return { id, start: { left: true } };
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

/** `splash`: play the opening animation over the app (main.tsx turns it on at launch; tests leave it off). */
export function App({ backend, splash = false }: { backend?: Backend; splash?: boolean } = {}) {
  const systemDark = useSystemDark();
  const store = useMemo(() => createStore(backend ?? phoneBackend()), [backend]);
  const [settings, setSettings] = useState<Settings>(() => loadSettings(store));
  /** The gallery's own night/light switch, for its screen pictures only (never saved). */
  const [galleryLook, setGalleryLook] = useState<LookSetting | null>(null);
  const changeSettings = (s: Settings) => {
    setSettings(s);
    saveSettings(store, s);
  };
  const { city, hoff, off } = settings;
  const now = new Date();
  const t = prayerTimes(now, city, off);
  const look: Look = lookFor({ setting: galleryLook ?? settings.look, systemDark, now, sunrise: t.sunrise, maghrib: t.maghrib });
  useEffect(() => applyLook(look), [look]);
  const hash = useHash();
  const [page, setPage] = useState('home');
  // «برنامجي» is read again on every page change, so what you set there shows on the next page.
  const schedule = useMemo(() => {
    const periodOfTime = (at: string) => {
      const d = new Date();
      const m = hmToMinutes(at);
      d.setHours(Math.floor(m / 60), m % 60, 0, 0);
      return dayAndPeriod(d, city, off).period;
    };
    return personalSchedule(loadProgramme(store), periodOfTime, programmeWords.when);
  }, [store, page, city, off]);
  const place = { city, hijriOffset: hoff, offsets: off };
  usePhoneReminders(store, city, off, hoff, schedule, page);
  const go = (id: string) => setPage(id);
  const { id: pageId, start, at, hadith } = parsePage(page);

  return (
    <BackProvider>
      <div className="app" data-testid="app" data-look={look}>
        {hash === '#gallery' ? (
          <Gallery look={look} onToggleLook={() => setGalleryLook(look === 'night' ? 'light' : 'night')} />
        ) : pageId === 'home' ? (
          <Home store={store} onNavigate={go} {...place} schedule={schedule} />
        ) : pageId === 'today' ? (
          <Today key={page} store={store} start={start} {...place} schedule={schedule} onNavigate={go} onBack={() => setPage('home')} />
        ) : pageId === 'tasbih' ? (
          <Tasbih key={page} store={store} hour={page === 'tasbih:hour'} city={city} offsets={off} onNavigate={go} onBack={() => setPage('home')} />
        ) : pageId === 'quran' ? (
          <Quran key={page} store={store} {...(at ? { start: at } : {})} onNavigate={go} onBack={() => setPage('home')} />
        ) : pageId === 'nawawi' ? (
          <Nawawi key={page} store={store} {...(hadith ? { start: hadith } : {})} onNavigate={go} onBack={() => setPage('home')} />
        ) : pageId === 'calendar' ? (
          <Calendar key={page} store={store} {...place} schedule={schedule} onNavigate={go} onBack={() => setPage('home')} />
        ) : pageId === 'library' ? (
          <Library key={page} store={store} onNavigate={go} onBack={() => setPage('home')} />
        ) : pageId === 'programme' ? (
          <Programme key={page} store={store} settings={settings} onSettings={changeSettings}
            tab={page === 'programme:salat' ? 'salat' : 'prog'} onNavigate={go} onBack={() => setPage('home')} />
        ) : pageId === 'more' ? (
          <More key={page} onNavigate={go} onBack={() => setPage('home')} />
        ) : pageId === 'progress' ? (
          <Progress key={page} store={store} {...place} schedule={schedule} onNavigate={go} onBack={() => setPage('home')} />
        ) : (
          <LaterPage key={page} page={pageId} onNavigate={go} onBack={() => setPage('home')} />
        )}
        {hash !== '#gallery' && <AlertToast store={store} {...place} schedule={schedule} />}
        {splash && hash !== '#gallery' && <Splash />}
      </div>
    </BackProvider>
  );
}
