// Until Home arrives (S04): a title page, and the design file «Nour» at #gallery.
import { useEffect, useState } from 'react';
import { prayerTimes } from './core/prayer-times';
import { applyLook, BackProvider, Button, lookFor, useSystemDark, type Look, type LookSetting } from './ui';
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

export function App() {
  const systemDark = useSystemDark();
  const [setting, setSetting] = useState<LookSetting>('auto');
  const now = new Date();
  const t = prayerTimes(now);
  const look: Look = lookFor({ setting, systemDark, now, sunrise: t.sunrise, maghrib: t.maghrib });
  useEffect(() => applyLook(look), [look]);
  const hash = useHash();

  return (
    <BackProvider>
      <div className="app" data-testid="app" data-look={look}>
        {hash === '#gallery' ? (
          <Gallery look={look} onToggleLook={() => setSetting(look === 'night' ? 'light' : 'night')} />
        ) : (
          <main className="placeholder">
            <h1 className="big-title">منهاجي الإيماني</h1>
            <p>نسخة البناء الجديدة، قيد الإنشاء.</p>
            <Button kind="primary" onClick={() => { location.hash = '#gallery'; }}>ملف التصميم نور</Button>
          </main>
        )}
      </div>
    </BackProvider>
  );
}
