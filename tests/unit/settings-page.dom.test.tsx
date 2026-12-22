// @vitest-environment jsdom
// S34 (D-SET-1): «الإعدادات»: every setting is reachable from one page, the saved records keep their keys and values,
// and back goes one step at a time.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App, parsePage } from '../../src/App';
import { memoryBackend, createStore, type Backend } from '../../src/storage/store';
import { DEFAULT_SETTINGS, loadProgramme, loadSettings, saveSettings } from '../../src/storage/programme';
import { DEFAULT_QURAN_OPTIONS, loadQuranOptions, saveQuranOptions } from '../../src/storage/quran';
import { loadTodayOptions, saveTodayOptions } from '../../src/storage/today-options';
import { loadTasbihOptions, saveTasbihOptions } from '../../src/storage/tasbih';

afterEach(() => { cleanup(); vi.useRealTimers(); });
const at = () => screen.getByTestId('settings').dataset.section;
const tap = (name: string | RegExp, role = 'button') => fireEvent.click(screen.getByRole(role, { name }));
const back = () => tap('رجوع');
function open(backend: Backend = memoryBackend(), section?: string) {
  render(<App backend={backend} />);
  tap('برنامجي');
  tap('الإعدادات');
  if (section) fireEvent.click(screen.getByTestId(`st-go-${section}`));
  return createStore(backend);
}

describe('«الإعدادات»: finding the way', () => {
  it('opens from «برنامجي» and lists the seven groups; each opens its own page and back returns to the list', () => {
    open();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('الإعدادات');
    for (const [id, name] of [['alerts', 'التنبيهات والأذان'], ['place', 'الموقع وأوقات الصلاة'], ['look', 'المظهر والعرض'], ['quran', 'إعدادات المصحف'],
      ['wird', 'الورد اليومي'], ['backup', 'النسخة الاحتياطية'], ['help', 'المساعدة وحول التطبيق']] as const) {
      fireEvent.click(screen.getByTestId(`st-go-${id}`));
      expect(at()).toBe(id);
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(name);
      back();
      expect(at()).toBe('home');
    }
    back();
    expect(screen.getByTestId('programme')).toBeTruthy();
  });

  it('a page opened straight from another screen goes back to that screen', async () => {
    render(<App backend={memoryBackend()} />);
    tap('التقويم');
    tap('ضبط الأوقات');
    expect(at()).toBe('place');
    back();
    expect(screen.getByTestId('calendar')).toBeTruthy();
    cleanup();
    render(<App backend={memoryBackend()} />);
    tap('المصحف');
    await screen.findByTestId('quran-index');
    tap('إعدادات المصحف');
    expect(at()).toBe('quran');
    back();
    expect(await screen.findByTestId('quran-index')).toBeTruthy();
  });

  it('«برنامجي» opened from «الورد اليومي» comes back to it', () => {
    open(undefined, 'wird');
    tap(/^وقتي/);
    expect(screen.getByTestId('pg-time')).toBeTruthy();
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    expect(at()).toBe('wird');
    back();
    expect(at()).toBe('home');
  });

  it('an unknown group opens the list', () => {
    expect(parsePage('settings:look')).toEqual({ id: 'settings', section: 'look' });
    expect(parsePage('settings:nope')).toEqual({ id: 'settings' });
  });
});

describe('«الإعدادات»: the saved values', () => {
  it('opening every page changes no saved record', () => {
    const b = memoryBackend();
    const store = createStore(b);
    saveSettings(store, { ...DEFAULT_SETTINGS, city: 'fes', hoff: 1, off: { asr: 3 }, look: 'night', alerts: { ...DEFAULT_SETTINGS.alerts, hour: false } });
    saveQuranOptions(store, { ...DEFAULT_QURAN_OPTIONS, size: 32, days: 60, tafsir: 'mukhtasar', tafsirSeen: true });
    saveTodayOptions(store, { autoAdvance: false, view: 'cards' });
    saveTasbihOptions(store, { phrase: 2, range: 33, vibrate: false, goal: 300 });
    const before = store.keys().map((k) => [k, JSON.stringify(store.get(k))]);
    open(b);
    for (const id of ['alerts', 'place', 'look', 'quran', 'wird', 'backup', 'help']) { fireEvent.click(screen.getByTestId(`st-go-${id}`)); back(); }
    expect(store.keys().map((k) => [k, JSON.stringify(store.get(k))])).toEqual(before);
  });

  it('the look changes at once, is saved, says so, and stays after the app opens again', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const b = memoryBackend();
    const store = open(b, 'look');
    tap('ليلي دائماً');
    expect(document.documentElement.dataset.look).toBe('night');
    expect(loadSettings(store).look).toBe('night');
    expect(screen.getByTestId('st-saved').textContent).toBe('حُفظ ✓');
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.getByTestId('st-saved').textContent).toBe('');
    cleanup();
    render(<App backend={b} />);
    expect(document.documentElement.dataset.look).toBe('night');
  });

  it('a save the phone refuses says so and stays on screen', () => {
    const b = memoryBackend();
    open(b, 'look');
    b.setItem = () => { throw new Error('full'); };
    tap('فاتح دائماً');
    expect(screen.getByRole('alert').textContent).toContain('لم يُحفظ التغيير');
  });

  it('the adhan of one prayer follows the same rule as Home\'s bell', () => {
    const store = open(undefined, 'alerts');
    tap('أذان العصر', 'switch');
    expect(loadSettings(store).rem).toMatchObject({ adhan: true, ap: { asr: false, fajr: true } });
    tap('تنبيه عند الأذان', 'switch');
    expect(screen.getByRole('switch', { name: 'أذان الفجر' }).getAttribute('aria-checked')).toBe('false');
    tap('أذان الفجر', 'switch');
    expect(loadSettings(store).rem).toMatchObject({ adhan: true, ap: { fajr: true, dhuhr: false } });
  });

  it('sound, tone and each kind of reminder keep the values the app had', () => {
    const store = open(undefined, 'alerts');
    tap('صوت الهاتف');
    expect(loadSettings(store).alerts.tone).toBe('phone');
    const kinds = screen.getByTestId('st-kinds');
    fireEvent.click(within(kinds).getByRole('switch', { name: 'ذكر الساعة', hidden: true }));
    expect(loadSettings(store).alerts).toMatchObject({ hour: false, ends: true, quiet: true });
    expect(kinds.textContent).toContain('6 من 7');
    tap('صوت التنبيه', 'switch');
    expect(loadSettings(store).rem.sound).toBe(false);
    expect(screen.queryByRole('button', { name: 'صوت الهاتف' })).toBeNull();
  });

  it('city, hijri day and minutes: saved, within their limits', () => {
    const store = open(undefined, 'place');
    fireEvent.change(screen.getByRole('combobox', { name: 'المدينة' }), { target: { value: 'tanger' } });
    expect(screen.getByTestId('st-here').textContent).toContain('طنجة');
    for (let i = 0; i < 5; i++) tap('يوم بعد');
    fireEvent.click(within(screen.getByTestId('st-minutes')).getByRole('button', { name: 'العصر بعد دقيقة', hidden: true }));
    expect(loadSettings(store)).toMatchObject({ city: 'tanger', hoff: 2, off: { asr: 1 } });
  });

  it('location is asked only by its switch; a refusal is explained and the city stays', async () => {
    const ask = vi.fn((_ok: unknown, no: (e: { code: number }) => void) => no({ code: 1 }));
    vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { geolocation: { getCurrentPosition: ask } }));
    try {
      const store = open(undefined, 'place');
      expect(ask).not.toHaveBeenCalled();
      tap('حسب موقعي تلقائياً', 'switch');
      await waitFor(() => expect(screen.getByTestId('st-place-why').textContent).toContain('لم يُسمح'));
      expect(ask).toHaveBeenCalledTimes(1);
      expect(loadSettings(store)).toMatchObject({ where: 'city', city: 'marrakech' });
    } finally { vi.unstubAllGlobals(); }
  });

  it('the mushaf options go to the record the mushaf reads, and the example shows the size', async () => {
    const store = open(undefined, 'quran');
    await waitFor(() => expect(screen.getByTestId('st-paper').querySelector('.st-ayah')).toBeTruthy());
    tap('تكبير الخط'); tap('ليلي'); tap('المختصر'); tap('60'); tap('سريع');
    tap('لفظ الجلالة بالأحمر', 'switch');
    expect(loadQuranOptions(store)).toEqual({ ...DEFAULT_QURAN_OPTIONS, size: 28, theme: 'night', tafsir: 'mukhtasar', days: 60, speed: 'fast', red: false });
    expect(screen.getByTestId('st-paper').querySelector<HTMLElement>('.st-ayah')!.style.fontSize).toBe('28px');
    expect(screen.getByTestId('st-paper').querySelector('.st-red')).toBeNull();
  });

  it('the wird and the tasbih options go to their own records', () => {
    const store = open(undefined, 'wird');
    tap('الانتقال التلقائي', 'switch'); tap('بطاقات');
    tap('الاهتزاز عند العدّ', 'switch'); tap('33'); tap('500');
    expect(loadTodayOptions(store)).toEqual({ autoAdvance: false, view: 'cards' });
    expect(loadTasbihOptions(store, 8)).toEqual({ phrase: 0, range: 33, vibrate: false, goal: 500 });
    expect(loadProgramme(store).hidden).toEqual([]);
  });
});
