// The city found by location (D-LOC-1). On the phone app, someone who has not chosen yet is asked once whether the
// prayer times should follow where they are. With «تلقائي» on, the app looks again when it opens or comes back to
// the front (at most every 10 minutes) and, when the phone has moved more than 25 km, moves the times to the new
// place and says so in a small message for 5 seconds. Times and reminders follow by themselves (they take the city).
import { useEffect, useRef, useState } from 'react';
import { distanceKm, placeCoords, placeName } from '../../core/prayer-times';
import { findPlace, type FindResult } from '../../native/location';
import type { Settings } from '../../storage/programme';
import { Button, Sheet } from '../../ui';
import './place.css';

/** Moving less than this keeps the times where they are. */
export const MOVE_KM = 25;
/** Look again at most this often. */
export const LOOK_AGAIN_MS = 10 * 60_000;
/** The small message stays this long. */
export const TOAST_MS = 5000;

type Update = (fn: (s: Settings) => Settings) => void;

export function usePlace(settings: Settings, update: Update, find: () => Promise<FindResult> = findPlace) {
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** What the last try gave, shown in «برنامجي» under the switch so the user knows why it is off. */
  const [last, setLast] = useState<string | null>(null);
  const live = useRef(settings);
  live.current = settings;
  const lastLook = useRef(0);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(t);
  }, [toast]);

  /** «استعمل موقعي» and the switch in «برنامجي»: find the place now and follow it from then on. */
  const locate = async () => {
    setBusy(true);
    const r = await find();
    setBusy(false);
    lastLook.current = Date.now();
    if (r.kind === 'found') {
      update((s) => ({ ...s, where: 'auto', city: r.place }));
      setLast(null);
      setToast(`أوقات الصلاة الآن حسب موقعك: ${placeName(r.place)}`);
    } else {
      update((s) => ({ ...s, where: 'city' }));
      const why = whyNot(r);
      setLast(why);
      setToast(why);
    }
  };
  /** Keep the times on a city picked by hand. */
  const byHand = () => update((s) => ({ ...s, where: 'city' }));

  useEffect(() => {
    if (settings.where !== 'auto') return;
    let gone = false;
    const look = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (Date.now() - lastLook.current < LOOK_AGAIN_MS) return;
      lastLook.current = Date.now();
      const r = await find();
      if (gone || live.current.where !== 'auto' || r.kind !== 'found') return;
      if (distanceKm(placeCoords(live.current.city), placeCoords(r.place)) < MOVE_KM) return;
      update((s) => ({ ...s, city: r.place }));
      setToast(`حُدّثت أوقات الصلاة لـ ${placeName(r.place)}`);
    };
    void look();
    const onShow = () => { if (document.visibilityState === 'visible') void look(); };
    document.addEventListener('visibilitychange', onShow);
    return () => { gone = true; document.removeEventListener('visibilitychange', onShow); };
  }, [settings.where]);

  return { toast, busy, last, locate, byHand };
}

/** Why no place came, in words the user can act on. */
export function whyNot(r: Exclude<FindResult, { kind: 'found' }>): string {
  if (r.kind === 'denied') return 'لم يُسمح بمعرفة الموقع. اسمح به لمنهاجي من إعدادات الهاتف، والأوقات الآن حسب المدينة المختارة.';
  if (r.why === 'unavailable') return 'الموقع مطفأ في هاتفك. شغّله ثم أعد المحاولة من هنا، والأوقات الآن حسب المدينة المختارة.';
  if (r.why === 'timeout') return 'لم يصل الموقع في الوقت. أعد المحاولة في مكان مفتوح، والأوقات الآن حسب المدينة المختارة.';
  return 'هذا الجهاز لا يعطي الموقع، فالأوقات حسب المدينة المختارة.';
}

/** The one-time question, on the phone app's first opening. */
export function PlaceAsk({ open, busy, onUse, onPick, onClose }: {
  open: boolean; busy: boolean; onUse: () => void; onPick: () => void; onClose: () => void;
}) {
  return (
    <Sheet open={open} title="أوقات الصلاة حسب مكانك" onClose={onClose}>
      <div className="place-ask" data-testid="place-ask">
        <p>يحسب منهاجي أوقات الصلاة لمكانك. اسمح بمعرفة موقعك التقريبي لتتبعك الأوقات من مدينة إلى أخرى تلقائياً.</p>
        <p className="note">يبقى موقعك على هاتفك. ولصورة الطقس في الرئيسية تُرسل المنطقة فقط (تقريب نحو 10 كم) إلى خدمة الطقس النرويجية.</p>
        <Button kind="primary" onClick={onUse} disabled={busy}>{busy ? 'جارٍ تحديد موقعك…' : 'استعمل موقعي'}</Button>
        <Button onClick={onPick} disabled={busy}>اختيار المدينة</Button>
      </div>
    </Sheet>
  );
}

/** The small message after the place changes. */
export function PlaceToast({ text }: { text: string | null }) {
  const last = useRef('');
  if (text) last.current = text;
  return (
    <div className={`place-toast${text ? ' on' : ''}`} role="status" aria-live="polite" data-testid="place-toast">
      <p>{text ?? last.current}</p>
    </div>
  );
}
