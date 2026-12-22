// «التذكيرات» in «الإعدادات»: one list for their sound (D-EASY-7), and which kinds come. Saved as before: `settings.v1`
// `rem.sound` and `alerts`; the tone stays on the phone (D-ALERT-TONE-1).
import { ALERT_KIND_NAMES, REMINDER_SOUNDS, reminderSoundOf, withReminderSound, type ReminderSound } from '../../core/settings-words';
import { keepAlertTone, playReminderSound, type AdhanPhoneState } from '../../native/adhan';
import { isPhoneApp } from '../../native/reminders';
import type { Settings } from '../../storage/programme';
import { Section, SwitchRow } from './parts';
import { SoundList, type Sound } from './SoundList';

/** In a browser the app has one sound of its own; its three tones ring only on the phone. */
const IN_BROWSER: readonly Sound<ReminderSound>[] = REMINDER_SOUNDS.filter((x) => x.id !== 'nasim' && x.id !== 'ishraq')
  .map((x) => (x.id === 'nada' ? { ...x, name: 'نغمة منهاجي' } : x));

export function RemindersSection({ settings, set, adhan, again }: {
  settings: Settings; set: (s: Settings) => void; adhan: AdhanPhoneState | null; again: () => void;
}) {
  const { rem, alerts } = settings;
  const app = isPhoneApp();
  const sound = reminderSoundOf(rem, alerts, adhan?.tone ?? 'nada');
  const row = ([k, name, small]: (typeof ALERT_KIND_NAMES)[number]) => (
    <SwitchRow key={k} name={name} small={small} on={alerts[k]} onChange={() => set({ ...settings, alerts: { ...alerts, [k]: !alerts[k] } })} />
  );
  return (
    <>
      <Section id="st-sound">
        <SoundList name="صوت التذكيرات" items={app ? REMINDER_SOUNDS : IN_BROWSER} play={app ? playReminderSound : undefined}
          value={app && !adhan && sound !== 'vibrate' && sound !== 'phone' ? null : sound}
          onPick={(s) => {
            set({ ...settings, ...withReminderSound(rem, alerts, s) });
            if (s !== 'vibrate' && s !== 'phone') keepAlertTone(s).then(again).catch(() => {});
          }} />
        <p className="note">الأذان له صوته، ولا يتغيّر من هنا.</p>
      </Section>
      <Section title="ما يصلك" id="st-kinds">
        <div className="st-list">
          {ALERT_KIND_NAMES.filter(([k]) => k !== 'quiet').map(row)}
        </div>
      </Section>
      {/* the quiet night is not a kind of reminder: it stops them all, so it stands alone */}
      <Section id="st-quiet">{ALERT_KIND_NAMES.filter(([k]) => k === 'quiet').map(row)}</Section>
    </>
  );
}
