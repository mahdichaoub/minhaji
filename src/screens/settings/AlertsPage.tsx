// «التنبيهات والأذان»: what the phone allows, the adhan of each prayer, the reminders' sound, the kinds of reminder,
// and the tries. The same saved values as Home's bells and «برنامجي»: `settings.v1` `rem` and `alerts`; the adhan
// voice and the tone stay on the phone (D-ADHAN-3, D-ALERT-TONE-1). Opening this page asks the phone for nothing.
import { adhanOn, nextPrayer, toggleAdhan } from '../../core/adhan';
import { ALERT_TONES } from '../../core/alerts';
import type { PrayerTimes } from '../../core/prayer-times';
import { PRAYER_KEYS } from '../../core/programme';
import { ALERT_KIND_NAMES, REMINDER_TONES } from '../../core/settings-words';
import { formatTime } from '../../core/time';
import { PRAYER_NAMES } from '../../core/time-words';
import { setAdhanVoice, setAlertTone, type AdhanPhoneState } from '../../native/adhan';
import { isPhoneApp, type ReminderState } from '../../native/reminders';
import type { Settings } from '../../storage/programme';
import { Button } from '../../ui';
import { Report, Switches, usePhoneTests, VOICES } from '../alerts/PhoneRemindersCard';
import { reminderChannel } from '../alerts/usePhoneReminders';
import { Choices, Fold, Section, SwitchRow } from './parts';

export function AlertsPage({ settings, set, times, now, phone }: {
  settings: Settings;
  set: (s: Settings) => void;
  times: PrayerTimes;
  now: Date;
  phone: [ReminderState | null, AdhanPhoneState | null, () => void];
}) {
  const [state, adhan, again] = phone;
  const { rem, alerts } = settings;
  const channel = reminderChannel(rem, alerts);
  const { ringNow, tryIt, tryAlerts, answer } = usePhoneTests({ prayer: nextPrayer(times, now.getTime() + 2 * 60000), now: () => Date.now(), channel, again });
  const onPhone = isPhoneApp();
  const kindsOn = ALERT_KIND_NAMES.filter(([k]) => alerts[k]).length;
  // the phone keeps these two itself, so the page reads them again after a tap
  const keep = (p: Promise<void>) => { p.then(again).catch(() => {}); };
  return (
    <>
      <Section title="إذن الهاتف" id="st-phone">
        {onPhone
          ? <Switches state={state} adhan={adhan} again={again} />
          : <p className="note">الأذان والتنبيهات والتطبيق مغلق تعمل في تطبيق أندرويد. هنا تظهر لك والصفحة مفتوحة فقط.</p>}
      </Section>

      <Section title="الأذان" note="اختر الصلوات التي يصدح أذانها." id="st-adhan">
        <SwitchRow name="تنبيه عند الأذان" small="لكل الصلوات" on={rem.adhan} onChange={() => set({ ...settings, rem: { ...rem, adhan: !rem.adhan } })} />
        <div className="st-sub" role="group" aria-label="أذان كل صلاة">
          {PRAYER_KEYS.map((k) => (
            // the same rule as Home's bell, so both always agree
            <SwitchRow key={k} name={`أذان ${PRAYER_NAMES[k]}`} small={<span className="num">{formatTime(times[k])}</span>} on={adhanOn(rem, k)}
              onChange={() => set({ ...settings, rem: toggleAdhan(rem, k) })} />
          ))}
        </div>
        {adhan && <Choices name="صوت الأذان" cols={2} items={VOICES} value={adhan.voice ?? 'makkah'} onPick={(v) => keep(setAdhanVoice(v))} />}
      </Section>

      <Section title="صوت التذكيرات" id="st-sound">
        <SwitchRow name="صوت التنبيه" small={rem.sound ? 'صوت واهتزاز، والأذان بصوته' : 'اهتزاز فقط، والأذان بصوته'} on={rem.sound}
          onChange={() => set({ ...settings, rem: { ...rem, sound: !rem.sound } })} />
        {rem.sound && <Choices name="نوع الصوت" cols={2} items={REMINDER_TONES} value={alerts.tone} onPick={(tone) => set({ ...settings, alerts: { ...alerts, tone } })} />}
        {adhan && channel === 'rem_chime' && (
          <Choices name="نغمة التنبيه" small="المس نغمة لتسمعها وتختارها" items={ALERT_TONES} value={adhan.tone ?? 'nada'} onPick={(v) => keep(setAlertTone(v))} />
        )}
      </Section>

      <Fold title="أنواع التنبيهات" small={`${kindsOn} من ${ALERT_KIND_NAMES.length} مفعّلة`} id="st-kinds">
        {ALERT_KIND_NAMES.map(([k, name, small]) => (
          <SwitchRow key={k} name={name} small={small} on={alerts[k]} onChange={() => set({ ...settings, alerts: { ...alerts, [k]: !alerts[k] } })} />
        ))}
      </Fold>

      {onPhone && (
        <Section title="جرّب الآن" note="تأكّد أن هاتفك يُسمعك الأذان والتنبيه." id="st-try">
          <Button kind="primary" onClick={ringNow}>اسمع الأذان الآن</Button>
          <Button onClick={tryAlerts}>جرّب التنبيه (3 تنبيهات الآن)</Button>
          <Button onClick={tryIt}>جرّب الأذان والهاتف مقفل (بعد دقيقة)</Button>
          {answer}
        </Section>
      )}
      {adhan && (
        <Fold title="آخر أذان وآخر تنبيه" small="ما ضُبط على الهاتف وما حدث" id="st-report">
          <Report adhan={adhan} now={now} />
        </Fold>
      )}
    </>
  );
}
