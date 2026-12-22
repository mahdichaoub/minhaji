// «الأذان» in «الإعدادات»: the master switch, each prayer's bell, and the voice. The same saved values as Home's bells,
// `settings.v1` `rem`; the voice stays on the phone (D-ADHAN-3).
import { adhanOn, toggleAdhan } from '../../core/adhan';
import type { PrayerTimes } from '../../core/prayer-times';
import { PRAYER_KEYS } from '../../core/programme';
import { formatTime } from '../../core/time';
import { PRAYER_NAMES } from '../../core/time-words';
import { playAdhanVoice, setAdhanVoice, type AdhanPhoneState } from '../../native/adhan';
import type { Settings } from '../../storage/programme';
import { VOICES } from '../alerts/PhoneRemindersCard';
import { Section, SwitchRow } from './parts';
import { SoundList } from './SoundList';

export function AdhanSection({ settings, set, times, adhan, again }: {
  settings: Settings; set: (s: Settings) => void; times: PrayerTimes; adhan: AdhanPhoneState | null; again: () => void;
}) {
  const { rem } = settings;
  return (
    <Section id="st-adhan">
      <SwitchRow name="تنبيه عند الأذان" small="لكل الصلوات" on={rem.adhan} onChange={() => set({ ...settings, rem: { ...rem, adhan: !rem.adhan } })} />
      <div className="st-sub" role="group" aria-label="أذان كل صلاة">
        {PRAYER_KEYS.map((k) => (
          // the same rule as Home's bell, so both always agree
          <SwitchRow key={k} name={`أذان ${PRAYER_NAMES[k]}`} small={<span className="num">{formatTime(times[k])}</span>} on={adhanOn(rem, k)}
            onChange={() => set({ ...settings, rem: toggleAdhan(rem, k) })} />
        ))}
      </div>
      {/* the phone keeps the voice itself, so it is read again after a tap */}
      {adhan && (
        <SoundList id="st-voice" name="صوت الأذان" items={VOICES.map(([id, name]) => ({ id, name }))} value={adhan.voice ?? 'makkah'} play={playAdhanVoice}
          onPick={(v) => { setAdhanVoice(v).then(again).catch(() => {}); }} />
      )}
    </Section>
  );
}
