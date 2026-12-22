// «المظهر والعرض»: the colours (`settings.v1` `look`), each choice drawn in its own Nour colours, and a live example.
// The size of the Quran text has one place, «إعدادات المصحف»; other text follows the phone's own size (R05).
import type { CSSProperties } from 'react';
import { LOOK_NAMES } from '../../core/settings-words';
import { formatTime } from '../../core/time';
import type { PrayerTimes } from '../../core/prayer-times';
import type { Settings } from '../../storage/programme';
import { cssVars, Icon, lookFor, type Look } from '../../ui';
import { LinkRow, Section } from './parts';

/** A small drawing of the app in one look; no words in it, the name is under it. */
function Mini({ look }: { look: Look }) {
  return <span className="st-mini" style={cssVars(look) as CSSProperties}><i /><i /><i /></span>;
}

export function LookPage({ settings, set, times, now, onOpen }: {
  settings: Settings; set: (s: Settings) => void; times: PrayerTimes; now: Date; onOpen: (page: string) => void;
}) {
  const look = lookFor({ setting: settings.look, now, fajr: times.fajr, maghrib: times.maghrib });
  const says = settings.look === 'auto'
    ? look === 'night' ? `الآن ليلي، ويعود النهاري مع الفجر.` : `الآن نهاري، ويبدأ الليلي مع المغرب ${formatTime(times.maghrib)}.`
    : settings.look === 'night' ? 'يبقى ليلياً في كل وقت.' : 'يبقى فاتحاً في كل وقت.';
  return (
    <>
      <Section title="الألوان" id="st-look">
        <div className="st-looks" role="group" aria-label="الألوان">
          {LOOK_NAMES.map(([v, n]) => (
            <button key={v} type="button" aria-pressed={settings.look === v} onClick={() => set({ ...settings, look: v })}>
              <span className="st-pic" aria-hidden="true">
                {v !== 'night' && <Mini look="light" />}
                {v !== 'light' && <Mini look="night" />}
              </span>
              <span>{n}</span>
            </button>
          ))}
        </div>
        <p className="note" role="status" data-testid="st-look-says">{says}</p>
      </Section>

      <Section title="معاينة" note="هكذا تظهر البطاقات والنصوص الآن." id="st-preview">
        <div className="st-sample">
          <span className="st-icon" aria-hidden="true"><Icon name="today" /></span>
          <span className="st-text"><b>عنوان المهمة</b><small>نص ثانوي تحت العنوان</small></span>
          <span className="st-sample-ok" aria-hidden="true"><Icon name="check" size={20} /></span>
        </div>
      </Section>

      <Section title="راحة القراءة">
        <LinkRow icon="quran" name="حجم خط المصحف ولون صفحته" small="في إعدادات المصحف" onOpen={() => onOpen('settings:quran')} />
        <p className="note">بقية النصوص تتبع حجم الخط في إعدادات هاتفك، والحركات تتوقف إن اخترت فيه تقليل الحركة.</p>
      </Section>
    </>
  );
}
