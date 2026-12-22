// «هاتفك» in «الإعدادات»: what the phone allows, the tries, and what happened last. Opening it asks the phone for nothing.
import { nextPrayer } from '../../core/adhan';
import type { PrayerTimes } from '../../core/prayer-times';
import { openPhoneSetting, type AdhanPhoneState } from '../../native/adhan';
import { isPhoneApp, type ReminderState } from '../../native/reminders';
import type { Settings } from '../../storage/programme';
import { Button, Icon } from '../../ui';
import { fixNotifications, Report, usePhoneTests } from '../alerts/PhoneRemindersCard';
import { reminderChannel } from '../alerts/usePhoneReminders';
import { Fold, Section } from './parts';

export function PhoneSection({ settings, times, now, phone }: {
  settings: Settings; times: PrayerTimes; now: Date; phone: [ReminderState | null, AdhanPhoneState | null, () => void];
}) {
  const [state, adhan, again] = phone;
  const channel = reminderChannel(settings.rem, settings.alerts);
  const { tryIt, tryAlerts, answer } = usePhoneTests({ prayer: nextPrayer(times, now.getTime() + 2 * 60000), now: () => Date.now(), channel, again });
  if (!isPhoneApp()) {
    return <Section id="st-phone"><p className="note">الأذان والتنبيهات والتطبيق مغلق تعمل في تطبيق أندرويد. هنا تظهر لك والصفحة مفتوحة فقط.</p></Section>;
  }
  return (
    <>
      <Checklist state={state} adhan={adhan} again={again} />
      <Section title="جرّب الآن" note="أقفل الهاتف بعد اللمس وانتظر." id="st-try">
        <Button onClick={tryIt}>جرّب الأذان بعد دقيقة</Button>
        <Button onClick={tryAlerts}>جرّب 3 تذكيرات الآن</Button>
        {answer}
      </Section>
      {adhan && (
        <Fold title="آخر أذان وآخر تنبيه" small="ما ضُبط على الهاتف وما حدث" id="st-report"><Report adhan={adhan} now={now} /></Fold>
      )}
    </>
  );
}

/** One thing the phone must allow. `ok` null: the phone cannot tell, so its page is offered and nothing is counted. */
interface Need { id: string; name: string; small: string; ok: boolean | null; fix: () => Promise<void> }

/** D-EASY-9: what the phone must allow, one line each: a tick, or a button that opens the right page of the phone. */
export function needsOf(state: ReminderState | null, adhan: AdhanPhoneState): Need[] {
  return [
    { id: 'notifications', name: 'الإشعارات', small: 'بدونها لا يصلك شيء', ok: state !== 'off' && adhan.notifications, fix: fixNotifications },
    { id: 'exact', name: 'في الدقيقة نفسها', small: 'وإلا تأخّر دقائق', ok: state !== 'late' && adhan.exact, fix: () => openPhoneSetting('exact') },
    { id: 'lock', name: 'الأذان على شاشة القفل', small: 'لتراه والهاتف مقفل', ok: adhan.fullScreen, fix: () => openPhoneSetting('fullScreen') },
    { id: 'battery', name: 'البطارية بلا قيود', small: 'اختر: البطارية ← بلا قيود', ok: adhan.battery, fix: () => openPhoneSetting('battery') },
    // D-ALERTS-5: with this the alert takes the whole screen and rings even while the phone is in use
    ...(adhan.overlay === undefined ? [] : [{ id: 'overlay', name: 'التنبيه بملء الشاشة', small: 'ولو كنت تستعمل الهاتف', ok: adhan.overlay, fix: () => openPhoneSetting('overlay') }]),
    // D-REMIND-2: the phone can't tell whether autostart is on
    ...(adhan.autostart ? [{ id: 'autostart', name: 'التشغيل التلقائي', small: 'اسمح لمنهاجي بالعمل والتطبيق مغلق', ok: null, fix: () => openPhoneSetting('autostart') }] : []),
  ];
}

function Checklist({ state, adhan, again }: { state: ReminderState | null; adhan: AdhanPhoneState | null; again: () => void }) {
  if (!adhan) return <Section id="st-phone"><p className="note">…</p></Section>;
  const needs = needsOf(state, adhan);
  const left = needs.filter((n) => n.ok === false).length;
  return (
    <Section id="st-phone">
      <p className={`st-sum${left ? '' : ' is-ok'}`} data-testid="st-phone-sum">
        {left === 0 ? 'هاتفك جاهز للأذان والتذكيرات.' : `${left === 1 ? 'بقي أمر واحد' : left === 2 ? 'بقي أمران' : `بقيت ${left} أمور`} ليصلك كل شيء في وقته.`}
      </p>
      <ul className="st-needs">
        {needs.map((n) => (
          <li key={n.id} className="st-row" data-testid={`pg-phone-${n.id}`} data-ok={n.ok === null ? undefined : n.ok}>
            {n.ok ? <i className="st-dot" role="img" aria-label="مفعّل"><Icon name="check" size={16} /></i> : <i className="st-dot" aria-hidden="true">{n.ok === false && '!'}</i>}
            <span className="st-text"><b>{n.name}</b>{!n.ok && <small>{n.small}</small>}</span>
            {!n.ok && <Button aria-label={`${n.ok === null ? 'افتح' : 'أصلح'}: ${n.name}`} onClick={() => { n.fix().then(again).catch(() => {}); }}>{n.ok === null ? 'افتح' : 'أصلح'}</Button>}
          </li>
        ))}
      </ul>
    </Section>
  );
}
