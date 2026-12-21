// Messages while the app is open (S12), kept from v23 (reference/v23/index.html 1700–1702 «chime», «checkSlot»,
// 2952–2960 «evToday», «alertNow»): at each adhan, at your own dhikr's hour, half an hour before a prayer's time ends
// when it is not logged, and when a new hour of the hour dhikr starts. Each shows at the top with a chime and a
// vibration, and closes by its button, by itself after 20 seconds, or by back. The phone's own reminders with the
// app closed come in S14.
import { useEffect, useRef, useState } from 'react';
import { adhkarLists, alertWords, reminderWords, type Period } from '../../content';
import { adhanOn } from '../../core/adhan';
import { alertKindOn, dueMessage, joinSameMinute, messagesOn, openLabelOf, type TimedMessage } from '../../core/alerts';
import { dayAndPeriod } from '../../core/day';
import type { CityId, PrayerOffsets } from '../../core/prayer-times';
import { addHour, hourDhikrOf, hourSlot } from '../../core/tasbih';
import { unitsOn } from '../../core/today';
import { loadMarks } from '../../storage/day-marks';
import { loadProgramme, loadSettings } from '../../storage/programme';
import type { Store } from '../../storage/store';
import { loadTasbihDay, saveTasbihDay } from '../../storage/tasbih';
import { Button, useBackLayer, useMinuteClock } from '../../ui';
import './alerts.css';

type Shown = TimedMessage & { hour?: number };

let audio: AudioContext | null = null;
/** The sound needs one touch first (phones forbid sound before it), so the context is made on the first touch. */
function unlockSound() {
  if (audio || typeof window === 'undefined') return;
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (Ctx) try { audio = new Ctx(); } catch { audio = null; }
}
/** v23's two-note chime. */
function chime() {
  if (!audio) return;
  try {
    const t = audio.currentTime;
    [659.3, 880].forEach((f, i) => {
      const o = audio!.createOscillator(), g = audio!.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t + i * 0.18);
      g.gain.linearRampToValueAtTime(0.12, t + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.18 + 0.9);
      o.connect(g).connect(audio!.destination);
      o.start(t + i * 0.18);
      o.stop(t + i * 0.18 + 1);
    });
  } catch { /* no sound on this phone */ }
}
const buzz = (ms: number[]) => { try { navigator.vibrate?.(ms); } catch { /* no vibration */ } };

export function AlertToast({
  store, city, offsets, hijriOffset, schedule, now: fixedNow, since, onOpen,
}: {
  store: Store;
  city: CityId;
  offsets: PrayerOffsets;
  hijriOffset: number;
  schedule: readonly Period[];
  /** For tests; otherwise the minute clock. */
  now?: Date;
  /** For tests: the time of the last check (otherwise the moment the app opened). */
  since?: number;
  /** D-ADHKAR-START-1: opens a page («today:<time>:<act>») from an alert's «اقرأ الأذكار». */
  onOpen?: (page: string) => void;
}) {
  const clock = useMinuteClock();
  const now = fixedNow ?? clock;
  const last = useRef<number>(since ?? Date.now());
  const lastSlot = useRef<number | null | undefined>(undefined);
  const [shown, setShown] = useState<Shown | null>(null);

  useEffect(() => {
    window.addEventListener('pointerdown', unlockSound, { once: true });
    return () => window.removeEventListener('pointerdown', unlockSound);
  }, []);

  useEffect(() => {
    const { day, times } = dayAndPeriod(now, city, offsets);
    const marks = loadMarks(store, day);
    const own = loadProgramme(store).my.filter((m) => m.on && m.w === 'time').map((m) => ({ t: m.t, n: m.n, at: m.at, id: m.id }));
    // The adhan bells and the sound are read at each check, so a change on Home or in the settings counts at once (S24).
    const { rem, alerts } = loadSettings(store);
    const ring = () => { if (rem.sound) chime(); };
    // D-ALERTS-1: an alert switched off on «التنبيهات» does not show in the app either
    // D-ADHKAR-START-1: the sleep adhkar and "Isha not logged" at the same minute show as one
    const all = joinSameMinute(messagesOn(day, times, unitsOn(day, hijriOffset, schedule), marks, own, (p) => adhanOn(rem, p)).filter((m) => alertKindOn(alerts, m.kind)));
    const msg = dueMessage(all, last.current, now.getTime());
    last.current = now.getTime();
    // A new hour of the hour dhikr, seen while the app is open (not the first hour seen after it opens).
    const slot = hourSlot(now, times);
    const newHour = slot != null && lastSlot.current != null && slot !== lastSlot.current;
    lastSlot.current = slot;
    if (msg) {
      setShown(msg);
      buzz([40, 60, 40]);
      ring();
    } else if (newHour && alerts.hour) {
      const z = hourDhikrOf(slot, adhkarLists.hour_dhikr);
      if (z?.t) {
        setShown({ at: now.getTime(), title: alertWords.hour_title, body: z.t, hour: slot });
        buzz([30, 60, 30]);
        ring();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now.getTime()]);

  useEffect(() => {
    if (!shown) return;
    const t = setTimeout(() => setShown(null), shown.hour != null ? 15000 : 20000);
    return () => clearTimeout(t);
  }, [shown]);
  useBackLayer(shown != null, () => setShown(null));

  if (!shown) return null;
  const close = () => {
    if (shown.hour != null) {
      const { day } = dayAndPeriod(new Date(), city, offsets);
      saveTasbihDay(store, day, addHour(loadTasbihDay(store, day), shown.hour).day);
    }
    setShown(null);
  };
  return (
    <div className="al-toast" role="status" aria-live="polite" data-testid="alert-toast">
      <div className="al-toast-text">
        <small>{shown.title}</small>
        <p>{shown.body}</p>
      </div>
      {shown.open && onOpen ? (
        <div className="al-toast-go">
          <Button kind="gold" onClick={() => { const page = shown.open!; setShown(null); onOpen(page); }} data-testid="alert-open">{openLabelOf(shown.kind)}</Button>
          <Button kind="quiet" onClick={close}>{reminderWords.later_button}</Button>
        </div>
      ) : (
        <Button kind="primary" onClick={close}>{shown.hour != null ? alertWords.hour_button : alertWords.ok_button}</Button>
      )}
    </div>
  );
}
