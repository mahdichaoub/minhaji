// @vitest-environment jsdom
// D-KEEP-1: progress kept safe on the phone (Mahdi, 19 Dec 2026: "find a solution about saving the progress").
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let native = true;
vi.mock('../../src/native/reminders', () => ({ isPhoneApp: () => native }));

const { copyOf, readCopy, restoreCopy, watchedBackend, hasData, autoBackupName, AUTO_BACKUPS_KEPT } = await import('../../src/storage/keep');
const { keptBackend, restoreFromPhone, installDailyBackup, KEEP_WAIT_MS } = await import('../../src/native/keep');
const { createStore, memoryBackend } = await import('../../src/storage/store');
const { saveMarks, loadMarks } = await import('../../src/storage/day-marks');
const { readBackup } = await import('../../src/storage/backup');

const DAY = new Date(2026, 11, 19, 12, 0);
const JAVA = 'android/app/src/main/java/com/mahdicorp/manhaji';
const read = (p: string) => readFileSync(p, 'utf8');

function fakePlugin(text?: string) {
  return {
    saved: [] as string[],
    backups: [] as { name: string; text: string; keep: number }[],
    save: vi.fn(async (o: { text: string }) => { plugin.saved.push(o.text); }),
    load: vi.fn(async () => (text === undefined ? {} : { text })),
    backup: vi.fn(async (o: { name: string; text: string; keep: number }) => { plugin.backups.push(o); return { saved: true }; }),
  };
}
let plugin = fakePlugin();

beforeEach(() => { native = true; plugin = fakePlugin(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('D-KEEP-1 the copy of every record', () => {
  it('holds each saved record exactly as saved, and only the app\'s own', () => {
    const b = memoryBackend();
    const store = createStore(b, () => DAY);
    saveMarks(store, DAY, { fajr_fard: true });
    b.setItem('other.app', 'x');
    const c = copyOf(b, DAY);
    expect(Object.keys(c.items)).toEqual(['manhaji.day.2026-12-19']);
    expect(c.items['manhaji.day.2026-12-19']).toBe(b.getItem('manhaji.day.2026-12-19'));
    expect(readCopy(JSON.stringify(c))).toEqual(c);
  });

  it('a damaged or foreign file is not a copy', () => {
    for (const t of ['', 'nope', '[]', '{"app":"manhaji","kind":"backup","format":1,"items":{}}', '{"app":"manhaji","kind":"keep","format":9,"items":{}}'])
      expect(readCopy(t)).toBeNull();
    expect(readCopy(undefined)).toBeNull();
    const c = readCopy(JSON.stringify({ app: 'manhaji', kind: 'keep', format: 1, at: 'x', items: { 'manhaji.a': '1', 'evil.b': '2', 'manhaji.c': 3 } }));
    expect(c?.items).toEqual({ 'manhaji.a': '1' });
  });

  it('comes back only when the storage lost every record, and never writes over saved data', () => {
    const b = memoryBackend();
    const store = createStore(b, () => DAY);
    saveMarks(store, DAY, { fajr_fard: true, dhuhr_fard: true });
    const copy = copyOf(b, DAY);
    const wiped = memoryBackend();
    expect(restoreCopy(wiped, copy)).toBe(1);
    expect(loadMarks(createStore(wiped), DAY)).toEqual({ fajr_fard: true, dhuhr_fard: true });
    const newer = memoryBackend();
    saveMarks(createStore(newer), DAY, { asr_fard: true });
    expect(restoreCopy(newer, copy)).toBe(0);
    expect(loadMarks(createStore(newer), DAY)).toEqual({ asr_fard: true });
    expect(restoreCopy(memoryBackend(), null)).toBe(0);
  });

  it('the watched storage tells after each save or removal of an app record', () => {
    const on = vi.fn();
    const w = watchedBackend(memoryBackend(), on);
    w.setItem('manhaji.x', '1');
    w.removeItem('manhaji.x');
    w.setItem('__manhaji_test__', '1');
    expect(on).toHaveBeenCalledTimes(2);
    expect(hasData(w)).toBe(false);
  });
});

describe('D-KEEP-1 on the phone', () => {
  it('writes the copy once, a moment after a run of ticks', () => {
    const b = keptBackend(memoryBackend(), plugin);
    const store = createStore(b, () => DAY);
    saveMarks(store, DAY, { fajr_fard: true });
    saveMarks(store, DAY, { fajr_fard: true, dhuhr_fard: true });
    expect(plugin.save).not.toHaveBeenCalled();
    vi.advanceTimersByTime(KEEP_WAIT_MS);
    expect(plugin.save).toHaveBeenCalledTimes(1);
    const c = readCopy(plugin.saved[0]);
    expect(Object.keys(c!.items)).toEqual(['manhaji.day.2026-12-19']);
    expect(plugin.saved[0]).toContain('dhuhr_fard');
  });

  it('writes at once when the app is hidden, and never writes an empty copy', () => {
    const inner = memoryBackend();
    const b = keptBackend(inner, plugin);
    vi.advanceTimersByTime(KEEP_WAIT_MS);
    expect(plugin.save).not.toHaveBeenCalled(); // nothing saved yet: the good copy on the phone stays
    b.setItem('manhaji.day.2026-12-19', '{"schemaVersion":1,"savedAt":"","value":{}}');
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    expect(plugin.save).toHaveBeenCalledTimes(1);
  });

  it('puts the records back at launch when the web view lost them', async () => {
    const b = memoryBackend();
    saveMarks(createStore(b, () => DAY), DAY, { fajr_fard: true });
    plugin = fakePlugin(JSON.stringify(copyOf(b, DAY)));
    const wiped = memoryBackend();
    expect(await restoreFromPhone(wiped, plugin)).toBe(1);
    expect(loadMarks(createStore(wiped), DAY)).toEqual({ fajr_fard: true });
  });

  it('does nothing in a browser', async () => {
    native = false;
    expect(await restoreFromPhone(memoryBackend(), plugin)).toBe(0);
    installDailyBackup(createStore(memoryBackend()), plugin)();
    expect(plugin.load).not.toHaveBeenCalled();
    expect(plugin.backup).not.toHaveBeenCalled();
  });

  it('makes the day\'s backup file once a day, readable by «استرجع من ملف», and none with nothing ticked', () => {
    vi.setSystemTime(DAY);
    const empty = createStore(memoryBackend());
    installDailyBackup(empty, plugin)();
    expect(plugin.backup).not.toHaveBeenCalled();
    const store = createStore(memoryBackend(), () => DAY);
    saveMarks(store, DAY, { fajr_fard: true });
    const stop = installDailyBackup(store, plugin);
    document.dispatchEvent(new Event('visibilitychange'));
    stop();
    expect(plugin.backup).toHaveBeenCalledTimes(1);
    const f = plugin.backups[0]!;
    expect(f.name).toBe(autoBackupName(DAY));
    expect(f.name).toBe('manhaji-auto-2026-12-19.json');
    expect(f.keep).toBe(AUTO_BACKUPS_KEPT);
    const r = readBackup(f.text);
    expect(r.ok && r.days).toBe(1);
  });
});

describe('D-BRING-1 the backup file follows the day', () => {
  const hide = (on: boolean) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => on });
    document.dispatchEvent(new Event('visibilitychange'));
  };
  afterEach(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); });

  it('is written again when you leave the app after a change, and only then', async () => {
    vi.setSystemTime(DAY);
    const store = createStore(memoryBackend(), () => DAY);
    saveMarks(store, DAY, { fajr_fard: true });
    const stop = installDailyBackup(store, plugin);
    hide(true); hide(false);
    expect(plugin.backup).toHaveBeenCalledTimes(1); // nothing changed since the launch
    saveMarks(store, DAY, { fajr_fard: true, asr_fard: true });
    hide(true); hide(false); hide(true);
    stop();
    expect(plugin.backup).toHaveBeenCalledTimes(2);
    const last = plugin.backups[1]!;
    expect(last.name).toBe('manhaji-auto-2026-12-19.json');
    expect(last.text).toContain('asr_fard');
  });

  it('a file the phone refused is tried again the next time', async () => {
    vi.setSystemTime(DAY);
    const store = createStore(memoryBackend(), () => DAY);
    saveMarks(store, DAY, { fajr_fard: true });
    plugin.backup.mockResolvedValueOnce({ saved: false });
    const stop = installDailyBackup(store, plugin);
    await vi.advanceTimersByTimeAsync(0);
    hide(true);
    stop();
    expect(plugin.backup).toHaveBeenCalledTimes(2);
  });

  it('someone who only reads the Quran has a file too; settings alone make none', () => {
    vi.setSystemTime(DAY);
    const only = createStore(memoryBackend());
    only.set('settings.v1', { city: 'agadir' });
    only.set('opt.quran', { theme: 'cream' });
    installDailyBackup(only, plugin)();
    expect(plugin.backup).not.toHaveBeenCalled();
    only.set('quran.last', { pg: 5, s: 2, a: 30, n: '', t: 0 });
    installDailyBackup(only, plugin)();
    expect(plugin.backups[0]!.text).toContain('quran.last');
  });

  it('Android writes over the day\'s file only when this install made it', () => {
    const j = read(`${JAVA}/KeepPlugin.java`);
    expect(j).toContain('getSharedPreferences(MADE');
    expect(j).not.toContain('DISPLAY_NAME + "=?"');
    expect(j).not.toContain('where + "=?"');
  });
});

describe('D-KEEP-1 Android side', () => {
  it('the Keep plugin is registered and writes the copy whole, in the app\'s own files', () => {
    expect(read(`${JAVA}/MainActivity.java`)).toContain('registerPlugin(KeepPlugin.class)');
    const j = read(`${JAVA}/KeepPlugin.java`);
    expect(j).toContain('@CapacitorPlugin(name = "Keep")');
    expect(j).toContain('getFilesDir()');
    expect(j).toContain('renameTo(dest)');
  });
  it('the daily file goes to Documents/Manhaji with no new permission', () => {
    const j = read(`${JAVA}/KeepPlugin.java`);
    expect(j).toContain('Environment.DIRECTORY_DOCUMENTS + "/Manhaji/"');
    expect(read('android/app/src/main/AndroidManifest.xml')).not.toContain('EXTERNAL_STORAGE');
  });
  it('the app waits for the copy before it draws', () => {
    const m = read('src/main.tsx');
    expect(m.indexOf('restoreFromPhone()')).toBeLessThan(m.indexOf('createRoot(root)'));
  });
});
