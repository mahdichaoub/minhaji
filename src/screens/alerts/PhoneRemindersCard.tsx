// «التنبيهات على الهاتف» (S14), whose switches, tries and report «الإعدادات» › «هاتفك» shows (D-SET-2; the card as a whole is on no screen now), only inside the Android app: says whether the
// phone will show the reminders at their exact minute, and opens the phone's setting when it will not.
// D-REMIND-1: it also checks the two other phone switches the adhan needs (the adhan page over the lock screen, and
// the app left out of battery saving), and «جرّب الأذان» rings one adhan and one reminder a minute later, so the
// phone can be checked at once. D-REMIND-3: it says when the next adhan is set and what happened at the last one. `PhoneSetupAsk` is the same check as a sheet when the app opens and the adhan
// cannot ring (notifications off or not at the exact minute) while a prayer's bell is on.
import { useEffect, useRef, useState } from 'react';
import { periods, reminderWords as RW } from '../../content';
import { adhanReportLines, alertReportLines } from '../../core/adhan';
import { MORNING_ACTS, sampleAlerts } from '../../core/alerts';
import { formatTime } from '../../core/time';
import type { PrayerName } from '../../core/time-words';
import { ALERT_TONES } from '../../core/alerts';
import { adhanPhoneState, openPhoneSetting, ringAdhanNow, setAdhanVoice, setAlertTone, testAdhan, testAlertAlarms, type AdhanPhoneState, type AdhanVoice, type ReminderChannel } from '../../native/adhan';
import { askNotifications, canAskNotifications, fixReminders, isPhoneApp, reminderState, testAlerts, testReminder, type ReminderState } from '../../native/reminders';
import { Button, Sheet } from '../../ui';

const SAYS: Record<Exclude<ReminderState, 'no-app'>, string> = {
  on: 'تصلك التنبيهات على الهاتف في دقيقتها، ولو كان التطبيق مغلقاً.',
  late: 'تصلك التنبيهات والتطبيق مغلق، وقد يؤخّرها الهاتف دقائق. اسمح بالتنبيه في وقته الدقيق.',
  off: 'التنبيهات متوقفة لهذا التطبيق. فعّلها، وإن لم تظهر لك نافذة فافتح إعدادات التطبيق في الهاتف.',
};
const ACT: Partial<Record<ReminderState, string>> = { late: 'اسمح بالتنبيه في وقته', off: 'فعّل التنبيهات' };

export const VOICES: readonly [AdhanVoice, string][] = [['makkah', 'أذان مكة'], ['aaqib', 'عاقب عزيز']];

/** How long after «جرّب الأذان» the test adhan rings, and the test reminder after it. */
export const TEST_ADHAN_MS = 60_000;
export const TEST_REMINDER_MS = 90_000;
/** D-ALERTS-2: «جرّب التنبيه» sends its sample alerts this long after the tap, then one every `ALERT_GAP_MS`. */
export const FIRST_ALERT_MS = 5_000;
export const ALERT_GAP_MS = 10_000;

const TONE_SAYS: Record<ReminderChannel, string> = { rem_chime: 'بنغمة منهاجي', rem_phone: 'بصوت الهاتف', rem_vibrate: 'بالاهتزاز فقط' };
/** The titles of the morning acts, as the real «لم تُكمل بعد» reminder lists them. */
const morningActs = (): string[] =>
  MORNING_ACTS.map((id) => periods.flatMap((p) => p.items).find((it) => it.id === id)?.t).filter((t): t is string => Boolean(t));

/** The phone's switches, read again each time the app comes back to the front (after a phone setting). */
export function usePhoneSwitches(): [ReminderState | null, AdhanPhoneState | null, () => void] {
  const [state, setState] = useState<ReminderState | null>(null);
  const [adhan, setAdhan] = useState<AdhanPhoneState | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    const read = () => {
      reminderState().then((s) => { if (live) setState(s); }).catch(() => {});
      adhanPhoneState().then((s) => { if (live) setAdhan(s); }).catch(() => { if (live) setAdhan(null); });
    };
    const onShow = () => { if (document.visibilityState === 'visible') read(); };
    read();
    document.addEventListener('visibilitychange', onShow);
    return () => { live = false; document.removeEventListener('visibilitychange', onShow); };
  }, [n]);
  return [state, adhan, () => setN((x) => x + 1)];
}

/** Turns notifications on: the phone's own window when it still shows, otherwise the app's notification page. */
export async function fixNotifications(): Promise<void> {
  if (await canAskNotifications()) await fixReminders('off');
  else await openPhoneSetting('notificationPage');
}

export function Switches({ state, adhan, again }: { state: ReminderState | null; adhan: AdhanPhoneState | null; again: () => void }) {
  const rows: [string, string, boolean, () => Promise<void>, string][] = adhan
    ? [
        ['pg-phone-lock', 'الأذان على شاشة القفل', adhan.fullScreen, () => openPhoneSetting('fullScreen'), 'اسمح بالأذان على الشاشة'],
        ['pg-phone-battery', 'البطارية بلا قيود', adhan.battery, () => openPhoneSetting('battery'), 'افتح إعدادات البطارية'],
        // D-ALERTS-5: with this the alert takes the whole screen and rings even while the phone is in use
        ...(adhan.overlay === undefined ? [] : [['pg-phone-overlay', 'التنبيه بملء الشاشة', adhan.overlay, () => openPhoneSetting('overlay'), 'اسمح بالظهور فوق التطبيقات'] as [string, string, boolean, () => Promise<void>, string]]),
      ]
    : [];
  return (
    <>
      <p className="note" data-testid="pg-phone-state">{state && state !== 'no-app' ? SAYS[state] : '…'}</p>
      {state && ACT[state] && (
        <Button kind="primary" onClick={() => { (state === 'off' ? fixNotifications() : fixReminders(state)).then(again).catch(() => {}); }}>{ACT[state]}</Button>
      )}
      {rows.length > 0 && (
        <div className="pg-rows">
          {rows.map(([id, name, ok, fix, act]) => (
            <div key={id} className="pg-row" data-testid={id} data-ok={ok}>
              <span className="pg-name"><b>{name}</b>{!ok && id === 'pg-phone-battery' && <small>في صفحة التطبيق: البطارية ← بلا قيود</small>}{!ok && id === 'pg-phone-overlay' && <small>ولو كنت تستعمل الهاتف</small>}</span>
              {ok ? <span className="pg-ok" aria-label="مفعّل">✓</span> : <Button onClick={() => { fix().then(again).catch(() => {}); }}>{act}</Button>}
            </div>
          ))}
          {adhan?.autostart && (
            // D-REMIND-2: the phone can't tell the app whether autostart is on, so this row always offers its page.
            <div className="pg-row" data-testid="pg-phone-autostart">
              <span className="pg-name"><b>التشغيل التلقائي</b><small>اسمح لمنهاجي بالعمل والتطبيق مغلق</small></span>
              <Button onClick={() => { openPhoneSetting('autostart').then(again).catch(() => {}); }}>افتح التشغيل التلقائي</Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

/** D-REMIND-3: when the next adhan is set on the phone, and what happened at the last one. */
export function Report({ adhan, now }: { adhan: AdhanPhoneState; now: Date }) {
  const { next, last } = adhanReportLines(adhan, now, RW);
  // D-ALERTS-3: the same two lines for the alerts
  const al = alertReportLines(adhan, now, RW);
  return (
    <>
      <p className="note" data-testid="pg-phone-next"><b>{next}</b></p>
      {last && <p className="note" data-testid="pg-phone-last">{last}</p>}
      <p className="note" data-testid="pg-alert-next"><b>{al.next}</b></p>
      <p className="note" data-testid="pg-alert-last">{al.last}</p>
    </>
  );
}

/** The three tries of the card («اسمع الأذان الآن», «جرّب التنبيه», «جرّب الأذان»), shared with «الإعدادات» (D-SET-1). */
export function usePhoneTests({ prayer, now, channel, again }: { prayer: PrayerName; now: () => number; channel: ReminderChannel; again: () => void }) {
  const [tested, setTested] = useState<string | null>(null);
  const said = useRef<HTMLParagraphElement>(null);
  // D-REMIND-4: the answer shows at once and is brought into view, so a tap never looks like nothing happened.
  const say = (text: string) => { setTested(text); requestAnimationFrame(() => said.current?.scrollIntoView?.({ block: 'nearest' })); };
  const ringNow = () => {
    say('جارٍ تشغيل الأذان…');
    void ringAdhanNow({ prayer, title: RW.test_title, body: RW.test_body })
      .then(() => {
        say('يصدح الأذان الآن. إن لم تسمعه فارفع صوت المنبّه في الهاتف.');
        // a moment later, the phone says whether the sound really started (silent mode, or a sound error)
        setTimeout(() => {
          void adhanPhoneState().then((st) => {
            if (st?.last === 'silent') say('الهاتف على الصامت، فلم يصدح الأذان. ألغِ الصامت ثم أعد المحاولة.');
            else if (st?.last === 'error') say('تعذّر تشغيل صوت الأذان على هذا الهاتف.');
          }).catch(() => {});
        }, 1500);
      })
      .catch(() => say('تعذّر تشغيل الأذان على هذا الهاتف.'));
  };
  const tryIt = () => {
    const t = now();
    say('جارٍ ضبط التجربة…');
    void testAdhan({ at: t + TEST_ADHAN_MS, prayer, title: RW.test_title, body: RW.test_body })
      .then((exact) => testReminder(t + TEST_REMINDER_MS, RW.test_title, RW.test_body, channel).then(() => exact))
      .then((exact) => say(`سيصدح الأذان بعد دقيقة، الساعة ${formatTime(new Date(t + TEST_ADHAN_MS))}${exact ? '' : ' (وقد يتأخر قليلاً)'}، ثم يصلك تذكير. أقفل الهاتف الآن وانتظر.`))
      .catch(() => say('تعذّر ضبط التجربة على هذا الهاتف.'));
  };
  // D-ALERTS-2: three sample reminders in the next half minute, with the chosen sound, and no adhan
  const tryAlerts = () => {
    const t = now();
    say('جارٍ إرسال التنبيهات…');
    const list = sampleAlerts(prayer, morningActs()).map((a, i) => ({ at: t + FIRST_ALERT_MS + i * ALERT_GAP_MS, title: a.title, body: a.body }));
    // D-WAKE-1: through the phone's alarm plan, as the real alerts now come; the notifications plugin if that fails
    void askNotifications()
      .then((ok) => (ok ? testAlertAlarms(list, channel).then((n) => n > 0, () => testAlerts(list, channel)) : false))
      .then((ok) => {
        say(ok
          ? `تصلك ${list.length} تنبيهات خلال نصف دقيقة، ${TONE_SAYS[channel]}. أقفل الهاتف الآن لترى الشاشة تضيء بها.`
          : 'التنبيهات متوقفة لهذا التطبيق. فعّلها أولاً ثم أعد المحاولة.');
        // D-ALERTS-3: once the samples are due, the card reads the phone again and says what happened at the last one
        if (ok) setTimeout(again, FIRST_ALERT_MS + list.length * ALERT_GAP_MS + 2000);
      })
      .catch(() => say('تعذّر إرسال التنبيهات على هذا الهاتف.'));
  };
  const answer = tested ? <p ref={said} className="note" role="status" data-testid="pg-phone-tested"><b>{tested}</b></p> : null;
  return { ringNow, tryIt, tryAlerts, answer };
}

export function PhoneRemindersCard({ prayer = 'dhuhr', now = () => Date.now(), channel = 'rem_chime' }: { prayer?: PrayerName; now?: () => number; channel?: ReminderChannel }) {
  const [state, adhan, again] = usePhoneSwitches();
  const { ringNow, tryIt, tryAlerts, answer } = usePhoneTests({ prayer, now, channel, again });
  return (
    <section className="card pg-card" data-testid="pg-phone" aria-labelledby="pg-phone-h">
      <h2 id="pg-phone-h" className="title">التنبيهات على الهاتف</h2>
      {adhan && <Report adhan={adhan} now={new Date(now())} />}
      <Switches state={state} adhan={adhan} again={again} />
      <p className="note">عند كل أذان، وعند ذكرك في وقته، وقبل خروج وقت الصلاة بنصف ساعة، وإن بقيت أذكار الصباح أو المساء أو الورد، وليلة الجمعة وأيام الصيام.</p>
      {adhan && (
        // D-ADHAN-3: the adhan voice, kept on the phone; «اسمع الأذان الآن» plays the one chosen
        <div className="pg-chips" role="group" aria-label="صوت الأذان" data-testid="pg-phone-voice">
          <span className="note">صوت الأذان:</span>
          {VOICES.map(([v, n]) => (
            <button key={v} type="button" aria-pressed={(adhan.voice ?? 'makkah') === v}
              onClick={() => { setAdhanVoice(v).then(again).catch(() => {}); }}>{n}</button>
          ))}
        </div>
      )}
      {adhan && channel === 'rem_chime' && (
        // D-ALERT-TONE-1: the alerts' tone, kept on the phone; a tap chooses it and plays it once
        <div className="pg-chips" role="group" aria-label="نغمة التنبيه" data-testid="pg-phone-tone">
          <span className="note">نغمة التنبيه:</span>
          {ALERT_TONES.map(([v, n]) => (
            <button key={v} type="button" aria-pressed={(adhan.tone ?? 'nada') === v}
              onClick={() => { setAlertTone(v).then(again).catch(() => {}); }}>{n}</button>
          ))}
        </div>
      )}
      <Button kind="primary" onClick={ringNow} data-testid="pg-phone-now">اسمع الأذان الآن</Button>
      <Button kind="primary" onClick={tryAlerts} data-testid="pg-phone-alerts">جرّب التنبيه (3 تنبيهات الآن)</Button>
      <Button onClick={tryIt} data-testid="pg-phone-test">جرّب الأذان والهاتف مقفل (بعد دقيقة)</Button>
      {answer}
    </section>
  );
}

/**
 * D-REMIND-1: when the app opens and a prayer's bell is on but the adhan cannot ring (notifications off, or not at
 * its exact minute, or, D-REMIND-2, battery saving on), a sheet says so with the switches. «لاحقاً» closes it until the app is opened again.
 * D-HOME-CLEAN-1 (Mahdi, 20 Dec): no longer opened over Home; the same switches stay on «التنبيهات على الهاتف».
 */
export function PhoneSetupAsk({ wanted, blocked = false }: { wanted: boolean; blocked?: boolean }) {
  const [state, adhan, again] = usePhoneSwitches();
  const [later, setLater] = useState(false);
  // D-REMIND-2: battery saving that can put the app to sleep asks too.
  const open = isPhoneApp() && wanted && !blocked && !later && (state === 'off' || state === 'late' || (state === 'on' && adhan?.battery === false));
  return (
    <Sheet open={open} title="ليصلك الأذان في وقته" onClose={() => setLater(true)}>
      <div data-testid="phone-setup-ask">
        <Switches state={state} adhan={adhan} again={again} />
        <Button onClick={() => setLater(true)}>لاحقاً</Button>
      </div>
    </Sheet>
  );
}
