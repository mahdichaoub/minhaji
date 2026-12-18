// The adhan page (D-ADHAN-1): when a prayer's adhan rings on the phone, the app shows this page full screen, over the
// lock screen when the phone is locked. It names the prayer, its time and the place, and has one big «إيقاف» button.
// It closes when the adhan ends, on «إيقاف», or by back (which also stops the adhan).
import { useEffect, useState } from 'react';
import { alertWords as W } from '../../content';
import { placeName, type CityId } from '../../core/prayer-times';
import { formatTime } from '../../core/time';
import { PRAYER_NAMES, type PrayerName } from '../../core/time-words';
import { adhanLaunch, onAdhan, stopAdhan } from '../../native/adhan';
import { useBackLayer } from '../../ui';
import './adhan.css';

export interface AdhanNow { prayer: PrayerName; at: number }

const isPrayer = (p: unknown): p is PrayerName => typeof p === 'string' && Object.prototype.hasOwnProperty.call(PRAYER_NAMES, p);

/** The adhan ringing now, if any: from the adhan that opened the app, or one that starts while it is open. */
export function useAdhanNow(): [AdhanNow | null, () => void] {
  const [now, setNow] = useState<AdhanNow | null>(null);
  useEffect(() => {
    let live = true;
    const show = (d: { prayer: unknown; at: number }) => { if (live && isPrayer(d.prayer)) setNow({ prayer: d.prayer, at: d.at }); };
    adhanLaunch().then((d) => { if (d) show(d); }).catch(() => { /* no adhan link: nothing to show */ });
    // A preview for the screen pictures, like ?splash: the address ?adhan=<prayer> shows the page (nothing rings).
    const asked = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('adhan') : null;
    if (asked) show({ prayer: asked, at: Date.now() });
    const offStart = onAdhan('adhanStarted', show);
    const offEnd = onAdhan('adhanEnded', () => { if (live) setNow(null); });
    return () => { live = false; offStart(); offEnd(); };
  }, []);
  return [now, () => setNow(null)];
}

export function AdhanScreen({ now, city, onClose }: { now: AdhanNow; city: CityId; onClose: () => void }) {
  const stop = () => { void stopAdhan().catch(() => {}); onClose(); };
  useBackLayer(true, stop);
  const title = W.adhan_title.replace('{name}', PRAYER_NAMES[now.prayer]);
  return (
    <div className="adh" role="dialog" aria-modal="true" aria-labelledby="adh-t" data-testid="adhan-page" data-prayer={now.prayer}>
      <div className="adh-glow" aria-hidden="true" />
      <div className="adh-main">
        <p className="adh-kicker">{PRAYER_NAMES[now.prayer]}</p>
        <h1 id="adh-t" className="adh-title">{title}</h1>
        <p className="adh-time num" data-testid="adhan-time">{formatTime(new Date(now.at))}</p>
        <p className="adh-place">{placeName(city)}</p>
      </div>
      <button type="button" className="adh-stop" onClick={stop} data-testid="adhan-stop">إيقاف</button>
    </div>
  );
}
