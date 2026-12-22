// «الإعدادات» (S34, D-SET-1; one page since D-EASY-5): every setting on one page that scrolls, with chips on top that
// jump to a section; the mushaf's and the daily wird's own options keep a page each. It changes the records the app
// already had (`settings.v1`, `opt.quran`, `opt.today`, `opt.tasbih`), with no new key and no new shape, so what is set here
// shows at once on the pages that use it, and the other way round. Every tap is saved at once and says so.
import { useEffect, useRef, useState } from 'react';
import { adhanTrouble } from '../../core/adhan';
import { prayerTimes } from '../../core/prayer-times';
import { isPhoneApp } from '../../native/reminders';
import { loadQuranOptions } from '../../storage/quran';
import type { Settings } from '../../storage/programme';
import type { SaveResult, Store } from '../../storage/store';
import { PageShell, useBackLayer } from '../../ui';
import { usePhoneSwitches } from '../alerts/PhoneRemindersCard';
import { BackupCard } from '../programme/BackupCard';
import { AboutSection } from './AboutSection';
import { AdhanSection } from './AdhanSection';
import { JumpChips, useJump } from './JumpChips';
import { LookSection } from './LookSection';
import { Group } from './parts';
import { PhoneSection } from './PhoneSection';
import { PlaceSection } from './PlaceSection';
import { QuranPrefsPage } from './QuranPrefsPage';
import { RemindersSection } from './RemindersSection';
import { WirdPage } from './WirdPage';
import '../programme/programme.css';
import './settings.css';

/** The sections of the page, in the order of the chips. */
const PARTS = [
  ['adhan', 'الأذان'], ['reminders', 'التذكيرات'], ['phone', 'هاتفك'], ['place', 'المكان والأوقات'],
  ['look', 'المظهر'], ['backup', 'النسخة الاحتياطية'], ['about', 'حول التطبيق'],
] as const;
export type SettingsPart = (typeof PARTS)[number][0];
/** The two pages of their own. */
const PAGES = { quran: 'إعدادات المصحف', wird: 'الورد اليومي' } as const;
export type SettingsSection = SettingsPart | keyof typeof PAGES;
const IDS = PARTS.map(([id]) => id);
export const isSettingsPage = (x: string | undefined): x is keyof typeof PAGES => x === 'quran' || x === 'wird';
export const isSettingsSection = (x: string | undefined): x is SettingsSection => isSettingsPage(x) || (IDS as readonly (string | undefined)[]).includes(x);

/** How long «حُفظ» stays. */
export const SAVED_MS = 1600;

export function SettingsScreen({ store, settings, onSettings, section, inside = false, onAutoPlace, finding = false, placeNote = null, onNavigate, onBack, onAt, now = new Date() }: {
  store: Store;
  settings: Settings;
  /** Saves the settings and says whether the phone kept them. */
  onSettings: (s: Settings) => SaveResult;
  /** The section to open at, or one of the two pages of their own; none = the top. */
  section?: SettingsSection | undefined;
  /** Came from another settings page: the page rises in (coming from elsewhere, the app's own page turn plays). */
  inside?: boolean;
  onAutoPlace: (on: boolean) => void;
  finding?: boolean;
  placeNote?: string | null;
  onNavigate: (page: string) => void;
  onBack: () => void;
  /** Says which section is on show, so a page opened from here comes back to it. */
  onAt?: (at: SettingsPart) => void;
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

  const own = isSettingsPage(section) ? section : null;
  const box = useRef<HTMLDivElement>(null);
  const [at, jump] = useJump<SettingsPart>(box, IDS, own ? undefined : (section as SettingsPart | undefined), adhan);
  useEffect(() => { if (!own) onAt?.(at); }, [at, own, onAt]);
  /** A way to a section of this page jumps to it; anything else opens. */
  const open = (page: string) => {
    const part = page.startsWith('settings:') ? page.slice(9) : '';
    if (!own && (IDS as readonly string[]).includes(part)) jump(part as SettingsPart); else onNavigate(page);
  };
  const times = prayerTimes(now, settings.city, settings.off);
  const phoneWarn = isPhoneApp() && (state === 'off' || state === 'late' || (!!adhan && adhanTrouble(adhan) !== null));

  const part = (id: SettingsPart) => {
    switch (id) {
      case 'adhan': return <AdhanSection settings={settings} set={set} times={times} adhan={adhan} again={again} />;
      case 'reminders': return <RemindersSection settings={settings} set={set} adhan={adhan} again={again} />;
      case 'phone': return <PhoneSection settings={settings} times={times} now={now} phone={phone} />;
      case 'place': return <PlaceSection settings={settings} set={set} times={times} now={now} onAutoPlace={onAutoPlace} finding={finding} placeNote={placeNote} allowed={adhan?.location} again={again} />;
      case 'look': return <LookSection settings={settings} set={set} times={times} now={now} quranSize={loadQuranOptions(store).size} onOpen={(p) => { onAt?.('look'); open(p); }} />;
      case 'backup': return <BackupCard store={store} />;
      case 'about': return <AboutSection onOpen={open} />;
    }
  };
  return (
    <PageShell title={own ? PAGES[own] : 'الإعدادات'} page="settings" onNavigate={onNavigate}>
      <div ref={box} className={`st${inside ? ' is-inside' : ''}`} data-testid="settings" data-section={own ?? at}>
        {own === 'quran' ? <QuranPrefsPage store={store} saved={saved} /> : own === 'wird' ? <WirdPage store={store} saved={saved} onOpen={onNavigate} /> : (
          <>
            <JumpChips items={PARTS.map(([id, name]) => ({ id, name, warn: id === 'phone' && phoneWarn }))} at={at} onJump={jump} />
            {PARTS.map(([id, name]) => <Group key={id} sec={id} title={name}>{part(id)}</Group>)}
          </>
        )}
      </div>
      <p className={`st-saved${note ? ' is-on' : ''}${note === 'failed' ? ' is-failed' : ''}`} role={note === 'failed' ? 'alert' : 'status'} data-testid="st-saved">
        {note === 'saved' ? 'حُفظ ✓' : note === 'failed' ? 'لم يُحفظ التغيير على هذا الهاتف. تأكّد من المساحة ثم أعد المحاولة.' : ''}
      </p>
    </PageShell>
  );
}
