// «التنبيهات على الهاتف» (S14), on «برنامجي» › «الصلاة والتنبيهات», only inside the Android app: says whether the
// phone will show the reminders at their exact minute, and opens the phone's setting when it will not.
// D-REMIND-1: it also checks the two other phone switches the adhan needs (the adhan page over the lock screen, and
// the app left out of battery saving), and «جرّب الأذان» rings one adhan and one reminder a minute later, so the
// phone can be checked at once. D-REMIND-3: it says when the next adhan is set and what happened at the last one. `PhoneSetupAsk` is the same check as a sheet when the app opens and the adhan
// cannot ring (notifications off or not at the exact minute) while a prayer's bell is on.
import { useEffect, useState } from 'react';
import { reminderWords as RW } from '../../content';
import { adhanReportLines } from '../../core/adhan';
import type { PrayerName } from '../../core/time-words';
import { adhanPhoneState, openPhoneSetting, testAdhan, type AdhanPhoneState } from '../../native/adhan';
import { canAskNotifications, fixReminders, isPhoneApp, reminderState, testReminder, type ReminderState } from '../../native/reminders';
import { Button, Sheet } from '../../ui';

const SAYS: Record<Exclude<ReminderState, 'no-app'>, string> = {
  on: 'تصلك التنبيهات على الهاتف في دقيقتها، ولو كان التطبيق مغلقاً.',
  late: 'تصلك التنبيهات والتطبيق مغلق، وقد يؤخّرها الهاتف دقائق. اسمح بالتنبيه في وقته الدقيق.',
  off: 'التنبيهات متوقفة لهذا التطبيق. فعّلها، وإن لم تظهر لك نافذة فافتح إعدادات التطبيق في الهاتف.',
};
const ACT: Partial<Record<ReminderState, string>> = { late: 'اسمح بالتنبيه في وقته', off: 'فعّل التنبيهات' };

/** How long after «جرّب الأذان» the test adhan rings, and the test reminder after it. */
export const TEST_ADHAN_MS = 60_000;
export const TEST_REMINDER_MS = 90_000;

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
async function fixNotifications(): Promise<void> {
  if (await canAskNotifications()) await fixReminders('off');
  else await openPhoneSetting('notificationPage');
}

function Switches({ state, adhan, again }: { state: ReminderState | null; adhan: AdhanPhoneState | null; again: () => void }) {
  const rows: [string, string, boolean, () => Promise<void>, string][] = adhan
    ? [
        ['pg-phone-lock', 'الأذان على شاشة القفل', adhan.fullScreen, () => openPhoneSetting('fullScreen'), 'اسمح بالأذان على الشاشة'],
        ['pg-phone-battery', 'البطارية بلا قيود', adhan.battery, () => openPhoneSetting('battery'), 'افتح إعدادات البطارية'],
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
              <span className="pg-name"><b>{name}</b>{!ok && id === 'pg-phone-battery' && <small>في صفحة التطبيق: البطارية ← بلا قيود</small>}</span>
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
function Report({ adhan, now }: { adhan: AdhanPhoneState; now: Date }) {
  const { next, last } = adhanReportLines(adhan, now, RW);
  return (
    <>
      <p className="note" data-testid="pg-phone-next"><b>{next}</b></p>
      {last && <p className="note" data-testid="pg-phone-last">{last}</p>}
    </>
  );
}

export function PhoneRemindersCard({ prayer = 'dhuhr', now = () => Date.now() }: { prayer?: PrayerName; now?: () => number }) {
  const [state, adhan, again] = usePhoneSwitches();
  const [tested, setTested] = useState<string | null>(null);
  const tryIt = () => {
    const t = now();
    void testAdhan({ at: t + TEST_ADHAN_MS, prayer, title: RW.test_title, body: RW.test_body })
      .then(() => testReminder(t + TEST_REMINDER_MS, RW.test_title, RW.test_body))
      .then(() => setTested('سيصدح الأذان بعد دقيقة، ثم يصلك تذكير. أغلق التطبيق وأقفل الهاتف لتتأكّد.'))
      .catch(() => setTested('تعذّر ضبط التجربة على هذا الهاتف.'));
  };
  return (
    <section className="card pg-card" data-testid="pg-phone" aria-labelledby="pg-phone-h">
      <h2 id="pg-phone-h" className="title">التنبيهات على الهاتف</h2>
      {adhan && <Report adhan={adhan} now={new Date(now())} />}
      <Switches state={state} adhan={adhan} again={again} />
      <p className="note">عند كل أذان، وعند ذكرك في وقته، وقبل خروج وقت الصلاة بنصف ساعة، وإن بقيت أذكار الصباح أو المساء أو الورد، وليلة الجمعة وأيام الصيام.</p>
      <Button kind="primary" onClick={tryIt} data-testid="pg-phone-test">جرّب الأذان</Button>
      {tested && <p className="note" role="status" data-testid="pg-phone-tested">{tested}</p>}
    </section>
  );
}

/**
 * D-REMIND-1: when the app opens and a prayer's bell is on but the adhan cannot ring (notifications off, or not at
 * its exact minute, or, D-REMIND-2, battery saving on), a sheet says so with the switches. «لاحقاً» closes it until the app is opened again.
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
