// D-ADHKAR-START-1: an alert when the time of the morning, evening and sleep adhkar starts (the "not done yet" alert
// of D-REMIND-1 stays). Each one skips itself once that adhkar is ticked; one switch «حان وقت الأذكار» turns them off;
// the sleep one comes just as the quiet night starts and joins "Isha not logged" when both are due.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { adhkarLists, reminderWords as RW } from '../../src/content';
import {
  alertKindOn, cleanAlerts, DEFAULT_ALERTS, ISHA_LEFT_AFTER_MIN, joinSameMinute, messagesOn, START_ACTS,
  type AlertSettings,
} from '../../src/core/alerts';
import { DEFAULT_HIJRI_OFFSET } from '../../src/core/hijri';
import { prayerTimes } from '../../src/core/prayer-times';
import { planReminders, type PlanInput } from '../../src/core/reminders';
import { unitsOn, type DayMarks } from '../../src/core/today';
import { alertAlarms } from '../../src/native/adhan';
import { loadSettings, SETTINGS_KEY } from '../../src/storage/programme';
import { createStore, memoryBackend } from '../../src/storage/store';

const TUE = new Date(2026, 11, 15);
const times = prayerTimes(TUE);
const units = unitsOn(TUE, DEFAULT_HIJRI_OFFSET);
const morningAt = times.fajr.getTime() + 20 * 60000;
const eveningAt = times.asr.getTime() + 30 * 60000;
const sleepAt = times.isha.getTime() + 120 * 60000;
const fill = (s: string, name: string) => s.replace('{name}', name);
const doneAll = (id: string): DayMarks => Object.fromEntries(units.filter((u) => u.id === id || u.parentId === id).map((u) => [u.id, true as const]));
const starts = (marks: DayMarks = {}) => messagesOn(TUE, times, units, marks, []).filter((m) => m.kind === 'start');
const plan = (alerts: AlertSettings, marks: DayMarks = {}, more: Partial<PlanInput> = {}) => planReminders({
  now: new Date(times.fajr.getTime() + 60000), city: 'marrakech', offsets: {}, hijriOffset: DEFAULT_HIJRI_OFFSET, days: 0,
  unitsOn: (d) => unitsOn(d, DEFAULT_HIJRI_OFFSET), marksOn: () => marks, own: [],
  hourTexts: adhkarLists.hour_dhikr.map((z) => z.t ?? ''), alerts, ...more,
});

describe('D-ADHKAR-START-1: the time of the adhkar has come', () => {
  it('morning 20 min after Fajr, evening 30 min after Asr, sleep 2 h after Isha', () => {
    expect(START_ACTS.map((s) => [s.id, s.from, s.after])).toEqual([['adhk_m', 'fajr', 20], ['adhk_e', 'asr', 30], ['adhk_n', 'isha', 120]]);
    const list = starts();
    expect(list.map((m) => m.at)).toEqual([morningAt, eveningAt, sleepAt]);
    expect(list.map((m) => m.title)).toEqual([
      fill(RW.start_title, RW.start_morning), fill(RW.start_title, RW.start_evening), fill(RW.start_title, RW.start_sleep),
    ]);
    expect(list[0]!.body).toBe(fill(RW.start_body, RW.start_morning));
  });

  it('each alert opens its own adhkar list at the first entry not yet read', () => {
    const list = starts();
    expect(list.map((m) => m.open)).toEqual(['today:fajr:adhk_m.0', 'today:maghrib:adhk_e.0', 'today:nawm:adhk_n.0']);
    // the first one is read: the list opens at the next
    expect(starts({ 'adhk_m.0': true })[0]!.open).toBe('today:fajr:adhk_m.1');
  });

  it('skips an adhkar already ticked, and still comes when one entry is left', () => {
    expect(starts(doneAll('adhk_m')).map((m) => m.at)).toEqual([eveningAt, sleepAt]);
    const allButLast: DayMarks = Object.fromEntries(units.filter((u) => u.parentId === 'adhk_e').slice(0, -1).map((u) => [u.id, true as const]));
    expect(starts(allButLast).some((m) => m.at === eveningAt)).toBe(true);
  });

  it('no alert for an adhkar taken out of «برنامجي»', () => {
    const without = units.filter((u) => u.id !== 'adhk_n' && u.parentId !== 'adhk_n');
    expect(messagesOn(TUE, times, without, {}, []).filter((m) => m.kind === 'start').map((m) => m.at)).toEqual([morningAt, eveningAt]);
  });

  it('the sleep alert sits exactly at the start of the quiet night, so the quiet night keeps it', () => {
    expect(ISHA_LEFT_AFTER_MIN).toBe(120);
    const r = plan({ ...DEFAULT_ALERTS, quiet: true }, { if: true });
    expect(r.filter((x) => x.kind === 'start').map((x) => x.at)).toEqual([morningAt, eveningAt, sleepAt]); // Isha logged
  });

  it('sleep and "Isha not logged" at the same minute come as one alert that says both', () => {
    const r = plan(DEFAULT_ALERTS).filter((x) => x.at === sleepAt && x.kind !== 'hour');
    expect(r.map((x) => x.kind)).toEqual(['ends']);
    expect(r[0]!.title).toBe(fill(RW.start_title, RW.start_sleep));
    expect(r[0]!.body).toBe(fill(RW.start_body, RW.start_sleep) + RW.start_and_isha);
    expect(r[0]!.open).toBe('today:nawm:adhk_n.0');
    // Isha logged: the sleep alert alone
    expect(plan(DEFAULT_ALERTS, { if: true }).find((x) => x.at === sleepAt)!.body).toBe(fill(RW.start_body, RW.start_sleep));
    // the start switch off: "Isha not logged" alone, as before
    const off = plan({ ...DEFAULT_ALERTS, start: false }).filter((x) => x.at === sleepAt && x.kind !== 'hour');
    expect(off.map((x) => x.kind)).toEqual(['ends']);
    expect(off[0]!.body).toBe(RW.isha_body);
  });

  it('joinSameMinute leaves alerts at other minutes alone', () => {
    const a = { at: 1, kind: 'ends' as const, title: 'a', body: 'a' };
    const b = { at: 2, kind: 'start' as const, title: 'b', body: 'b' };
    expect(joinSameMinute([a, b])).toEqual([a, b]);
  });

  it('the switch «حان وقت الأذكار» turns all three off; the "not done yet" alert stays', () => {
    const r = plan({ ...DEFAULT_ALERTS, start: false });
    expect(r.some((x) => x.kind === 'start')).toBe(false);
    expect(r.some((x) => x.kind === 'left')).toBe(true);
    expect(alertKindOn({ ...DEFAULT_ALERTS, start: false }, 'start')).toBe(false);
  });

  it('the switch is on by default, and settings saved before it (old backups) load with it on', () => {
    expect(DEFAULT_ALERTS.start).toBe(true);
    expect(cleanAlerts({ ends: false, left: true, own: true, hour: true, eve: true, tone: 'phone', quiet: true }))
      .toEqual({ ...DEFAULT_ALERTS, ends: false, tone: 'phone', start: true });
    expect(cleanAlerts({ start: false }).start).toBe(false);
    const store = createStore(memoryBackend());
    // a settings.v1 record exactly as saved before D-ADHKAR-START-1 (no `start`)
    store.set(SETTINGS_KEY, {
      city: 'marrakech', hoff: 0, off: {}, look: 'auto',
      alerts: { ends: true, left: false, own: true, hour: true, eve: true, tone: 'chime', quiet: true },
    });
    const s = loadSettings(store);
    expect(s.alerts.start).toBe(true);
    expect(s.alerts.left).toBe(false);
  });
});

describe('D-ADHKAR-START-1: the phone link', () => {
  const dir = 'android/app/src/main/java/com/mahdicorp/manhaji/adhan/';
  const read = (p: string) => readFileSync(dir + p, 'utf8');
  it('the alert carries its page and «اقرأ الأذكار» to the phone', () => {
    const [a, b] = alertAlarms([
      { id: 101, at: 1, title: 't', body: 'b', kind: 'start', open: 'today:fajr:adhk_m.0' },
      { id: 102, at: 2, title: 't', body: 'b', kind: 'left' },
    ], 'rem_chime');
    expect(a).toMatchObject({ open: 'today:fajr:adhk_m.0', openLabel: RW.start_button, kind: 'alert' });
    expect(b).not.toHaveProperty('open');
  });
  it('the plan keeps the page; the banner, the alert page and its button open it; the app hears it', () => {
    expect(read('AdhanScheduler.java')).toMatch(/putExtra\(AlertNotice\.EXTRA_OPEN, o\.optString\("open", ""\)\)/);
    const notice = read('AlertNotice.java');
    expect(notice).toMatch(/if \(!goPage\.isEmpty\(\)\) open\.putExtra\(EXTRA_OPEN, goPage\)/);
    expect(notice).toMatch(/\.putExtra\(EXTRA_OPEN, goPage\)\n/);
    expect(read('AdhanActivity.java')).toMatch(/\.putExtra\(AlertNotice\.EXTRA_OPEN, go\)\);/);
    const plugin = read('AdhanPlugin.java');
    expect(plugin).toMatch(/public void launchedOpen\(PluginCall call\)/);
    expect(plugin).toMatch(/notifyListeners\("alertOpen", o, true\)/);
  });
});
