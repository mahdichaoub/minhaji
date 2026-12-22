// «التذكيرات» in «الإعدادات»: their sound, and which kinds come. `settings.v1` `rem.sound` and `alerts`; the tone stays
// on the phone (D-ALERT-TONE-1).
import { ALERT_TONES } from '../../core/alerts';
import { ALERT_KIND_NAMES, REMINDER_TONES } from '../../core/settings-words';
import { setAlertTone, type AdhanPhoneState } from '../../native/adhan';
import type { Settings } from '../../storage/programme';
import { reminderChannel } from '../alerts/usePhoneReminders';
import { Choices, Fold, Section, SwitchRow } from './parts';

export function RemindersSection({ settings, set, adhan, again }: {
  settings: Settings; set: (s: Settings) => void; adhan: AdhanPhoneState | null; again: () => void;
}) {
  const { rem, alerts } = settings;
  const kindsOn = ALERT_KIND_NAMES.filter(([k]) => alerts[k]).length;
  return (
    <>
      <Section title="صوت التذكيرات" id="st-sound">
        <SwitchRow name="صوت التنبيه" small={rem.sound ? 'صوت واهتزاز، والأذان بصوته' : 'اهتزاز فقط، والأذان بصوته'} on={rem.sound}
          onChange={() => set({ ...settings, rem: { ...rem, sound: !rem.sound } })} />
        {rem.sound && <Choices name="نوع الصوت" cols={2} items={REMINDER_TONES} value={alerts.tone} onPick={(tone) => set({ ...settings, alerts: { ...alerts, tone } })} />}
        {adhan && reminderChannel(rem, alerts) === 'rem_chime' && (
          <Choices name="نغمة التنبيه" small="المس نغمة لتسمعها وتختارها" items={ALERT_TONES} value={adhan.tone ?? 'nada'}
            onPick={(v) => { setAlertTone(v).then(again).catch(() => {}); }} />
        )}
      </Section>
      <Fold title="أنواع التنبيهات" small={`${kindsOn} من ${ALERT_KIND_NAMES.length} مفعّلة`} id="st-kinds">
        {ALERT_KIND_NAMES.map(([k, name, small]) => (
          <SwitchRow key={k} name={name} small={small} on={alerts[k]} onChange={() => set({ ...settings, alerts: { ...alerts, [k]: !alerts[k] } })} />
        ))}
      </Fold>
    </>
  );
}
