// The minute clock (moved from Home in S09 so Home and the calendar share it).
import { useEffect, useState } from 'react';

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
