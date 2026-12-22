// «المكان والأوقات» in «الإعدادات»: follow the phone's place or a city by hand (`settings.v1` `where`, `city`), what the phone
// allows, the hijri correction (`hoff`), and the minutes added to each prayer (`off`), folded. The location permission
// is asked only by turning the switch on (D-LOC-1); this part only reads it.
import { hijriLabel } from '../../core/hijri';
import { CITIES, isKnownCity, placeName, type CityId, type KnownCity, type PrayerKey, type PrayerTimes } from '../../core/prayer-times';
import { PRAYER_TIME_NAMES } from '../../core/settings-words';
import { formatTime } from '../../core/time';
import { openPhoneSetting } from '../../native/adhan';
import type { Settings } from '../../storage/programme';
import { Button, Icon } from '../../ui';
import { Fold, Section, StepRow, SwitchRow } from './parts';

const KEYS: readonly PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
/** «-1 ي»: the number is kept left to right, else its minus sign lands on the wrong side. */
const signed = (n: number, unit: string) => `\u2066${n > 0 ? '+' : ''}${n}\u2069 ${unit}`;

export function PlaceSection({ settings, set, times, now, onAutoPlace, finding, placeNote, allowed, again }: {
  settings: Settings; set: (s: Settings) => void; times: PrayerTimes; now: Date;
  onAutoPlace: (on: boolean) => void; finding: boolean; placeNote: string | null;
  /** What the phone says about the location permission; undefined when it cannot say (browser, older app). */
  allowed: boolean | undefined;
  again: () => void;
}) {
  const auto = settings.where === 'auto';
  const step = (k: PrayerKey, d: number) => {
    const n = Math.max(-60, Math.min(60, (settings.off[k] ?? 0) + d));
    const off = { ...settings.off };
    if (n) off[k] = n; else delete off[k];
    set({ ...settings, off });
  };
  const changed = KEYS.filter((k) => settings.off[k]).length;
  const blocked = allowed === false && (auto || !!placeNote);
  return (
    <>
      <section className="card st-card st-here" data-testid="st-here" aria-label="المكان الآن">
        <span className="st-icon" aria-hidden="true"><Icon name="pin" /></span>
        <span className="st-text">
          <small>أوقات الصلاة الآن لـ</small>
          <b>{placeName(settings.city)}</b>
          <small>{finding ? 'جارٍ تحديد موقعك…' : auto ? 'حسب موقعك، وتتغيّر إن سافرت' : 'مدينة اخترتها بنفسك'}</small>
        </span>
      </section>

      <Section title="تغيير المكان" id="st-place">
        <SwitchRow name="حسب موقعي تلقائياً" small={auto ? 'أوقفه لتختار مدينة بنفسك' : 'تتبعك الأوقات من مدينة إلى أخرى'} on={auto} busy={finding} disabled={finding}
          onChange={() => { onAutoPlace(!auto); }} />
        {!auto && placeNote && <p className="note st-warn" role="status" data-testid="st-place-why">{placeNote}</p>}
        {allowed !== undefined && (
          <div className="st-row" data-testid="st-place-allowed" data-ok={allowed}>
            <span className="st-text"><b>إذن الموقع</b><small>{allowed ? 'مسموح. يبقى موقعك التقريبي على هاتفك.' : blocked ? 'غير مسموح. افتح صفحة التطبيق ثم الأذونات ثم الموقع.' : 'لم يُسمح به، ولا حاجة إليه ما دمت تختار المدينة.'}</small></span>
            {allowed && <span className="st-ok" aria-hidden="true"><Icon name="check" size={22} /></span>}
          </div>
        )}
        {blocked && <Button onClick={() => { openPhoneSetting('appPage').then(again).catch(() => {}); }}>افتح إعدادات التطبيق</Button>}
        <label className="st-field">
          <span>المدينة</span>
          <select value={settings.city} disabled={auto || finding} onChange={(e) => set({ ...settings, city: e.target.value as CityId })}>
            {!isKnownCity(settings.city) && <option value={settings.city}>{placeName(settings.city)}</option>}
            {(Object.keys(CITIES) as KnownCity[]).map((k) => <option key={k} value={k}>{CITIES[k][0]}</option>)}
          </select>
        </label>
      </Section>

      <Section title="التاريخ الهجري" note="محسوب، وقد يختلف بيوم عن رؤية الهلال في المغرب." id="st-hijri">
        <StepRow name={hijriLabel(now, settings.hoff)} value={signed(settings.hoff, 'ي')} less="يوم قبل" more="يوم بعد"
          min={settings.hoff <= -2} max={settings.hoff >= 2} onStep={(d) => set({ ...settings, hoff: settings.hoff + d })} />
      </Section>

      <Fold title="ضبط الأوقات بالدقائق" small={changed ? `عُدّلت ${changed} من ${KEYS.length}` : 'لتوافق أذان مسجدك'} id="st-minutes">
        {KEYS.map((k) => {
          const v = settings.off[k] ?? 0;
          return (
            <StepRow key={k} id={`st-off-${k}`} name={PRAYER_TIME_NAMES[k]} small={<span className="num">{formatTime(times[k])}</span>} value={signed(v, 'د')}
              less={`${PRAYER_TIME_NAMES[k]} قبل دقيقة`} more={`${PRAYER_TIME_NAMES[k]} بعد دقيقة`} min={v <= -60} max={v >= 60} onStep={(d) => step(k, d)} />
          );
        })}
        <p className="note">أوقات الصلاة محسوبة فلكياً (الفجر 19° والعشاء 17°) وهي تقريبية.</p>
      </Fold>
    </>
  );
}
