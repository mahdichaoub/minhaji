// The app: Home (S04) opens first; «ورد اليوم» (S05) and «عدّاد التسبيح» (S06, «tasbih:hour» opens on the hour dhikr) and «المصحف» (S07, «quran:<surah>:<ayah>» opens at an ayah) and «الأربعون النووية» (S08, «nawawi:<n>» opens a hadith) and «التقويم وأوقات الصلاة» (S09) open from Home and the menu. Pages not built yet open a page frame with the menu (MK1.2) that says so.
// The design file «Nour» stays at #gallery for screen pictures and checks.
import { useEffect, useMemo, useState } from 'react';
import { prayerTimes } from './core/prayer-times';
import { Home } from './screens/home/Home';
import { Today, type TodayStart } from './screens/today/Today';
import { Tasbih } from './screens/tasbih/Tasbih';
import { Quran } from './screens/quran/Quran';
import { Nawawi } from './screens/nawawi/Nawawi';
import { Calendar } from './screens/calendar/Calendar';
import type { PeriodId } from './core/day';
import { createStore, memoryBackend, type Backend } from './storage/store';
import { APP_PAGES, applyLook, BackProvider, lookFor, PageShell, useBackLayer, useSystemDark, type Look, type LookSetting } from './ui';
import { Gallery } from './ui/Gallery';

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

export function App({ backend }: { backend?: Backend } = {}) {
  const systemDark = useSystemDark();
  const [setting, setSetting] = useState<LookSetting>('auto');
  const store = useMemo(() => createStore(backend ?? phoneBackend()), [backend]);
  const now = new Date();
  const t = prayerTimes(now);
  const look: Look = lookFor({ setting, systemDark, now, sunrise: t.sunrise, maghrib: t.maghrib });
  useEffect(() => applyLook(look), [look]);
  const hash = useHash();
  const [page, setPage] = useState('home');
  const go = (id: string) => setPage(id);
  const { id: pageId, start, at, hadith } = parsePage(page);

  return (
    <BackProvider>
      <div className="app" data-testid="app" data-look={look}>
        {hash === '#gallery' ? (
          <Gallery look={look} onToggleLook={() => setSetting(look === 'night' ? 'light' : 'night')} />
        ) : pageId === 'home' ? (
          <Home store={store} onNavigate={go} />
        ) : pageId === 'today' ? (
          <Today key={page} store={store} start={start} onNavigate={go} onBack={() => setPage('home')} />
        ) : pageId === 'tasbih' ? (
          <Tasbih key={page} store={store} hour={page === 'tasbih:hour'} onNavigate={go} onBack={() => setPage('home')} />
        ) : pageId === 'quran' ? (
          <Quran key={page} store={store} {...(at ? { start: at } : {})} onNavigate={go} onBack={() => setPage('home')} />
        ) : pageId === 'nawawi' ? (
          <Nawawi key={page} store={store} {...(hadith ? { start: hadith } : {})} onNavigate={go} onBack={() => setPage('home')} />
        ) : pageId === 'calendar' ? (
          <Calendar key={page} store={store} onNavigate={go} onBack={() => setPage('home')} />
        ) : (
          <LaterPage key={page} page={pageId} onNavigate={go} onBack={() => setPage('home')} />
        )}
      </div>
    </BackProvider>
  );
}
