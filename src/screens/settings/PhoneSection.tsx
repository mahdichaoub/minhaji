// «هاتفك» in «الإعدادات»: what the phone allows, the tries, and what happened last. Opening it asks the phone for nothing.
import { nextPrayer } from '../../core/adhan';
import type { PrayerTimes } from '../../core/prayer-times';
import type { AdhanPhoneState } from '../../native/adhan';
import { isPhoneApp, type ReminderState } from '../../native/reminders';
import type { Settings } from '../../storage/programme';
import { Button } from '../../ui';
import { Report, Switches, usePhoneTests } from '../alerts/PhoneRemindersCard';
import { reminderChannel } from '../alerts/usePhoneReminders';
import { Fold, Section } from './parts';

export function PhoneSection({ settings, times, now, phone }: {
  settings: Settings; times: PrayerTimes; now: Date; phone: [ReminderState | null, AdhanPhoneState | null, () => void];
}) {
  const [state, adhan, again] = phone;
  const channel = reminderChannel(settings.rem, settings.alerts);
  const { ringNow, tryIt, tryAlerts, answer } = usePhoneTests({ prayer: nextPrayer(times, now.getTime() + 2 * 60000), now: () => Date.now(), channel, again });
  if (!isPhoneApp()) {
    return <Section id="st-phone"><p className="note">الأذان والتنبيهات والتطبيق مغلق تعمل في تطبيق أندرويد. هنا تظهر لك والصفحة مفتوحة فقط.</p></Section>;
  }
  return (
    <>
      <Section title="إذن الهاتف" id="st-phone"><Switches state={state} adhan={adhan} again={again} /></Section>
      <Section title="جرّب الآن" note="تأكّد أن هاتفك يُسمعك الأذان والتنبيه." id="st-try">
        <Button kind="primary" onClick={ringNow}>اسمع الأذان الآن</Button>
        <Button onClick={tryAlerts}>جرّب التنبيه (3 تنبيهات الآن)</Button>
        <Button onClick={tryIt}>جرّب الأذان والهاتف مقفل (بعد دقيقة)</Button>
        {answer}
      </Section>
      {adhan && (
        <Fold title="آخر أذان وآخر تنبيه" small="ما ضُبط على الهاتف وما حدث" id="st-report"><Report adhan={adhan} now={now} /></Fold>
      )}
    </>
  );
}
