// «الإعدادات» (S34, D-SET-1): one home page for every setting, and a page for each group. It changes the records the
// app already had (`settings.v1`, `opt.quran`, `opt.today`, `opt.tasbih`), with no new key and no new shape, so what is set here
// shows at once on the pages that use it, and the other way round. Every tap is saved at once and says so.
import { useEffect, useRef, useState } from 'react';
import { PRAYER_KEYS } from '../../core/programme';
import { adhanOn } from '../../core/adhan';
import { placeName, prayerTimes } from '../../core/prayer-times';
import type { Settings } from '../../storage/programme';
import type { SaveResult, Store } from '../../storage/store';
import { loadQuranOptions } from '../../storage/quran';
import { PageShell, useBackLayer, type IconName } from '../../ui';
import { usePhoneSwitches } from '../alerts/PhoneRemindersCard';
import { BackupCard } from '../programme/BackupCard';
import { AlertsPage } from './AlertsPage';
import { HelpPage } from './HelpPage';
import { LookPage } from './LookPage';
import { LinkRow } from './parts';
import { PlacePage } from './PlacePage';
import { QuranPrefsPage } from './QuranPrefsPage';
import { WirdPage } from './WirdPage';
import '../programme/programme.css';
import './settings.css';

export type SettingsSection = 'alerts' | 'look' | 'place' | 'quran' | 'wird' | 'help' | 'backup';
interface Entry { id: SettingsSection; name: string; small: string; icon: IconName }
/** The home page, group by group. */
const GROUPS: readonly { title: string; rows: readonly Entry[] }[] = [
  { title: 'الصلاة', rows: [
    { id: 'alerts', name: 'التنبيهات والأذان', small: 'الأذان والتذكيرات وأصواتها', icon: 'bell' },
    { id: 'place', name: 'الموقع وأوقات الصلاة', small: 'المدينة وضبط الأوقات والهجري', icon: 'pin' },
  ] },
  { title: 'القراءة والورد', rows: [
    { id: 'look', name: 'المظهر والعرض', small: 'فاتح أو ليلي أو تلقائي', icon: 'moon' },
    { id: 'quran', name: 'إعدادات المصحف', small: 'الخط والصفحة والتفسير والختمة', icon: 'quran' },
    { id: 'wird', name: 'الورد اليومي', small: 'الانتقال التلقائي والتسبيح', icon: 'barToday' },
  ] },
  { title: 'التطبيق', rows: [
    { id: 'backup', name: 'النسخة الاحتياطية', small: 'احفظ بياناتك أو استرجعها', icon: 'bookmark' },
    { id: 'help', name: 'المساعدة وحول التطبيق', small: 'أسئلة شائعة ورقم الإصدار', icon: 'list' },
  ] },
];
const ENTRIES = GROUPS.flatMap((g) => g.rows);
export const isSettingsSection = (x: string | undefined): x is SettingsSection => ENTRIES.some((e) => e.id === x);

/** How long «حُفظ» stays. */
export const SAVED_MS = 1600;
const LOOK_SHORT = { auto: 'تلقائي', light: 'فاتح', night: 'ليلي' } as const;

export function SettingsScreen({ store, settings, onSettings, section, inside = false, onAutoPlace, finding = false, placeNote = null, onNavigate, onBack, now = new Date() }: {
  store: Store;
  settings: Settings;
  /** Saves the settings and says whether the phone kept them. */
  onSettings: (s: Settings) => SaveResult;
  /** The page to show; none = the home page. */
  section?: SettingsSection | undefined;
  /** Came from another settings page: the page rises in (coming from elsewhere, the app's own page turn plays). */
  inside?: boolean;
  onAutoPlace: (on: boolean) => void;
  finding?: boolean;
  placeNote?: string | null;
  onNavigate: (page: string) => void;
  onBack: () => void;
  now?: Date;
}) {
  useBackLayer(true, onBack);
  const phone = usePhoneSwitches();
  const [state, adhan, again] = phone;
  const [note, setNote] = useState<'saved' | 'failed' | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const saved = (r: SaveResult) => {
    clearTimeout(timer.current);
    setNote(r.ok ? 'saved' : 'failed');
    // a failed save stays on screen until one succeeds
    if (r.ok) timer.current = setTimeout(() => setNote(null), SAVED_MS);
  };
  const set = (s: Settings) => saved(onSettings(s));
  // the phone asks for the location in its own window: read the permission again when the search ends
  const was = useRef(finding);
  useEffect(() => { if (was.current && !finding) again(); was.current = finding; }, [finding, again]);

  const times = prayerTimes(now, settings.city, settings.off);
  const bells = PRAYER_KEYS.filter((k) => adhanOn(settings.rem, k)).length;
  const values: Partial<Record<SettingsSection, string>> = {
    alerts: state === 'off' ? 'متوقفة في الهاتف' : bells ? `${bells} من ${PRAYER_KEYS.length}` : 'بلا أذان',
    look: LOOK_SHORT[settings.look],
    place: placeName(settings.city),
    ...(section ? {} : { quran: `خط ${loadQuranOptions(store).size}` }),
  };

  const page = () => {
    switch (section) {
      case 'alerts': return <AlertsPage settings={settings} set={set} times={times} now={now} phone={phone} />;
      case 'look': return <LookPage settings={settings} set={set} times={times} now={now} onOpen={onNavigate} />;
      case 'place': return <PlacePage settings={settings} set={set} times={times} now={now} onAutoPlace={onAutoPlace} finding={finding} placeNote={placeNote} allowed={adhan?.location} again={again} />;
      case 'quran': return <QuranPrefsPage store={store} saved={saved} />;
      case 'wird': return <WirdPage store={store} saved={saved} onOpen={onNavigate} />;
      case 'help': return <HelpPage onOpen={onNavigate} />;
      case 'backup': return <BackupCard store={store} />;
      default: return (
        <>
          <p className="st-hero">اضبط منهاجي كما يناسبك، ويُحفظ كل تغيير في الحال.</p>
          {GROUPS.map((g) => (
            <section key={g.title} aria-label={g.title}>
              <h2 className="st-group">{g.title}</h2>
              <div className="card st-card st-list">
                {g.rows.map((e) => (
                  <LinkRow key={e.id} id={`st-go-${e.id}`} icon={e.icon} name={e.name} small={e.small} value={values[e.id]} warn={e.id === 'alerts' && state === 'off'}
                    onOpen={() => onNavigate(`settings:${e.id}`)} />
                ))}
              </div>
            </section>
          ))}
        </>
      );
    }
  };
  return (
    <PageShell title={ENTRIES.find((e) => e.id === section)?.name ?? 'الإعدادات'} page="settings" onNavigate={onNavigate}>
      <div className={`st${inside ? ' is-inside' : ''}`} data-testid="settings" data-section={section ?? 'home'}>{page()}</div>
      <p className={`st-saved${note ? ' is-on' : ''}${note === 'failed' ? ' is-failed' : ''}`} role={note === 'failed' ? 'alert' : 'status'} data-testid="st-saved">
        {note === 'saved' ? 'حُفظ ✓' : note === 'failed' ? 'لم يُحفظ التغيير على هذا الهاتف. تأكّد من المساحة ثم أعد المحاولة.' : ''}
      </p>
    </PageShell>
  );
}
