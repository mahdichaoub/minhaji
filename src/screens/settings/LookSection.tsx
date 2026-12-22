// «المظهر» in «الإعدادات»: the colours (`settings.v1` `look`), each choice drawn in its own Nour colours; the page itself
// changes at once, so it is its own live example. Then the ways to the mushaf's and the wird's own pages. Other text
// follows the phone's own size (R05).
import type { CSSProperties } from 'react';
import { LOOK_NAMES } from '../../core/settings-words';
import { formatTime } from '../../core/time';
import type { PrayerTimes } from '../../core/prayer-times';
import type { Settings } from '../../storage/programme';
import { cssVars, lookFor, type Look } from '../../ui';
import { LinkRow, Section } from './parts';

/** A small drawing of the app in one look; no words in it, the name is under it. */
function Mini({ look }: { look: Look }) {
  return <span className="st-mini" style={cssVars(look) as CSSProperties}><i /><i /><i /></span>;
}

export function LookSection({ settings, set, times, now, quranSize, onOpen }: {
  settings: Settings; set: (s: Settings) => void; times: PrayerTimes; now: Date; quranSize: number; onOpen: (page: string) => void;
}) {
  const look = lookFor({ setting: settings.look, now, fajr: times.fajr, maghrib: times.maghrib });
  const says = settings.look === 'auto'
    ? look === 'night' ? `الآن ليلي، ويعود النهاري مع الفجر.` : `الآن نهاري، ويبدأ الليلي مع المغرب ${formatTime(times.maghrib)}.`
    : settings.look === 'night' ? 'يبقى ليلياً في كل وقت.' : 'يبقى فاتحاً في كل وقت.';
  return (
    <>
      <Section id="st-look">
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

      <Section title="القراءة والورد" id="st-more">
        <LinkRow id="st-go-quran" icon="quran" name="إعدادات المصحف" small="الخط والصفحة والتفسير والختمة" value={`خط ${quranSize}`} onOpen={() => onOpen('settings:quran')} />
        <LinkRow id="st-go-wird" icon="barToday" name="الورد اليومي" small="الانتقال التلقائي والتسبيح" onOpen={() => onOpen('settings:wird')} />
        <p className="note">بقية النصوص تتبع حجم الخط في إعدادات هاتفك، والحركات تتوقف إن اخترت فيه تقليل الحركة.</p>
      </Section>
    </>
  );
}
