// @vitest-environment jsdom
// S34 (D-SET-1), S35 step 5 (D-EASY-5): «الإعدادات»: every setting on one page with chips that jump to a section, the
// saved records keep their keys and values, and back goes one step at a time.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App, parsePage } from '../../src/App';
import { memoryBackend, createStore, type Backend, type Store } from '../../src/storage/store';
import { HOLD_AFTER_MS, HOLD_EVERY_MS } from '../../src/screens/settings/parts';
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
  tap('الإعدادات');
  if (section) fireEvent.click(screen.getByTestId(`st-go-${section}`));
  return createStore(backend);
}

describe('«الإعدادات»: finding the way', () => {
  const PARTS = [['adhan', 'الأذان'], ['reminders', 'التذكيرات'], ['phone', 'هاتفك'], ['place', 'المكان والأوقات'], ['look', 'المظهر'],
    ['backup', 'النسخة الاحتياطية'], ['about', 'حول التطبيق']] as const;

  it('one page holds the seven sections in order; each chip lights and goes to its own', () => {
    open();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('الإعدادات');
    const chips = within(screen.getByRole('navigation', { name: 'أقسام الإعدادات' })).getAllByRole('button');
    expect(chips.map((c) => c.textContent)).toEqual(PARTS.map(([, n]) => n));
    expect([...document.querySelectorAll('[data-sec]')].map((e) => (e as HTMLElement).dataset.sec)).toEqual(PARTS.map(([id]) => id));
    for (const [id, name] of PARTS) {
      expect(within(screen.getByTestId(`st-sec-${id}`)).getByRole('heading', { level: 2, name })).toBeTruthy();
      fireEvent.click(screen.getByTestId(`st-go-${id}`));
      expect(at()).toBe(id);
      expect(screen.getByTestId(`st-go-${id}`).getAttribute('aria-current')).toBe('true');
      expect(document.activeElement!.textContent).toBe(name);
    }
    back();
    expect(screen.getByTestId('home')).toBeTruthy();
  });

  it('the mushaf and the wird keep a page each; back returns to the section they were opened from', () => {
    open(undefined, 'look');
    for (const [id, name] of [['quran', 'إعدادات المصحف'], ['wird', 'الورد اليومي']] as const) {
      fireEvent.click(screen.getByTestId(`st-go-${id}`));
      expect(at()).toBe(id);
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(name);
      back();
      expect(at()).toBe('look');
    }
    back();
    expect(screen.getByTestId('home')).toBeTruthy();
  });

  it('D-WEATHER-1: «حول التطبيق» credits the weather service', () => {
    open(undefined, 'about');
    expect(screen.getByTestId('st-weather-credit').textContent).toContain('MET Norway (CC BY 4.0)');
  });

  it('an answer in «حول التطبيق» jumps to the setting it speaks of', () => {
    open(undefined, 'about');
    fireEvent.click(screen.getByRole('button', { name: 'اضبط التاريخ الهجري', hidden: true }));
    expect(at()).toBe('place');
    back();
    expect(screen.getByTestId('home')).toBeTruthy();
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
    expect(at()).toBe('look');
  });

  it('an unknown section opens the top', () => {
    expect(parsePage('settings:look')).toEqual({ id: 'settings', section: 'look' });
    expect(parsePage('settings:nope')).toEqual({ id: 'settings' });
  });
});

describe('«الإعدادات»: the saved values', () => {
  it('opening every section and page changes no saved record', () => {
    const b = memoryBackend();
    const store = createStore(b);
    saveSettings(store, { ...DEFAULT_SETTINGS, city: 'fes', hoff: 1, off: { asr: 3 }, look: 'night', alerts: { ...DEFAULT_SETTINGS.alerts, hour: false } });
    saveQuranOptions(store, { ...DEFAULT_QURAN_OPTIONS, size: 32, days: 60, tafsir: 'mukhtasar', tafsirSeen: true });
    saveTodayOptions(store, { autoAdvance: false, view: 'cards' });
    saveTasbihOptions(store, { phrase: 2, range: 33, vibrate: false, goal: 300 });
    const before = store.keys().map((k) => [k, JSON.stringify(store.get(k))]);
    open(b);
    for (const id of ['reminders', 'phone', 'place', 'backup', 'about', 'look', 'quran']) fireEvent.click(screen.getByTestId(`st-go-${id}`));
    back();
    fireEvent.click(screen.getByTestId('st-go-wird'));
    back();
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
    const store = open(undefined, 'adhan');
    tap('أذان العصر', 'switch');
    expect(loadSettings(store).rem).toMatchObject({ adhan: true, ap: { asr: false, fajr: true } });
    tap('تنبيه عند الأذان', 'switch');
    expect(screen.getByRole('switch', { name: 'أذان الفجر' }).getAttribute('aria-checked')).toBe('false');
    tap('أذان الفجر', 'switch');
    expect(loadSettings(store).rem).toMatchObject({ adhan: true, ap: { fajr: true, dhuhr: false } });
  });

  it('sound, tone and each kind of reminder keep the values the app had', () => {
    const store = open(undefined, 'reminders');
    tap('صوت الهاتف');
    expect(loadSettings(store).alerts.tone).toBe('phone');
    const kinds = screen.getByTestId('st-kinds');
    fireEvent.click(within(kinds).getByRole('switch', { name: 'ذكر الساعة', hidden: true }));
    expect(loadSettings(store).alerts).toMatchObject({ hour: true, ends: true, quiet: true }); // off at first for someone new (D-EASY-8)
    fireEvent.click(within(kinds).getByRole('switch', { name: 'لم تسجّل الصلاة' }));
    // the quiet night is no kind of reminder: a row of its own
    expect(within(kinds).getAllByRole('switch')).toHaveLength(6);
    fireEvent.click(within(screen.getByTestId('st-quiet')).getByRole('switch', { name: 'لا تذكيرات ليلاً' }));
    expect(loadSettings(store).alerts).toMatchObject({ hour: true, ends: false, quiet: false });
    // vibrate only keeps the sound chosen before, and the list always shows one choice
    tap('اهتزاز فقط');
    expect(loadSettings(store)).toMatchObject({ rem: { sound: false }, alerts: { tone: 'phone' } });
    const lit = () => within(screen.getByTestId('st-sound')).getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent);
    expect(lit()).toEqual(['اهتزاز فقطبلا صوت']);
    tap('نغمة منهاجي');
    expect(loadSettings(store)).toMatchObject({ rem: { sound: true }, alerts: { tone: 'chime' } });
    expect(lit()).toEqual(['نغمة منهاجي']);
  });

  it('city, hijri day and minutes: saved, within their limits', () => {
    const store = open(undefined, 'place');
    fireEvent.change(screen.getByRole('combobox', { name: 'المدينة' }), { target: { value: 'tanger' } });
    expect(screen.getByTestId('st-here').textContent).toContain('طنجة');
    for (let i = 0; i < 5; i++) tap('يوم بعد');
    fireEvent.click(within(screen.getByTestId('st-minutes')).getByRole('button', { name: 'العصر بعد دقيقة', hidden: true }));
    expect(loadSettings(store)).toMatchObject({ city: 'tanger', hoff: 2, off: { asr: 1 } });
    // one block: the place, today's times, the hijri day and the minutes; a change of minutes shows in the times above
    const block = screen.getByTestId('st-place');
    for (const id of ['st-here', 'st-times', 'st-hijri', 'st-minutes']) expect(within(block).getByTestId(id)).toBeTruthy();
    expect(within(screen.getByTestId('st-off-asr')).getByText(/^\d\d:\d\d$/).textContent).toBe(within(screen.getByTestId('st-times')).getByText('العصر').nextElementSibling!.textContent);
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

describe('holding − or + (D-EASY-10)', () => {
  const minute = (n: string) => within(screen.getByTestId('st-minutes')).getByRole('button', { name: n, hidden: true });
  const asr = (s: Store) => loadSettings(s).off.asr ?? 0;
  const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
  const slow = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  afterEach(() => { vi.useRealTimers(); });

  it('a tap is one minute; a hold goes on, and stops when the finger lifts', () => {
    const store = open(undefined, 'place');
    slow();
    const plus = minute('العصر بعد دقيقة');
    fireEvent.pointerDown(plus, { button: 0 }); wait(100); fireEvent.pointerUp(plus); fireEvent.click(plus);
    wait(3000);
    expect(asr(store)).toBe(1);
    fireEvent.pointerDown(plus, { button: 0 });
    for (let i = 0; i < 10; i++) wait(i ? HOLD_EVERY_MS : HOLD_AFTER_MS);
    fireEvent.pointerUp(plus); fireEvent.click(plus);
    wait(3000);
    expect(asr(store)).toBe(11);
    // a tap after a hold counts again
    fireEvent.pointerDown(plus, { button: 0 }); fireEvent.pointerUp(plus); fireEvent.click(plus);
    expect(asr(store)).toBe(12);
  });

  it('it stops at the limit, when the finger slides away, and when the page closes', () => {
    const store = open(undefined, 'place');
    slow();
    const minus = minute('العصر قبل دقيقة');
    fireEvent.pointerDown(minus, { button: 0 });
    for (let i = 0; i < 70; i++) wait(i ? HOLD_EVERY_MS : HOLD_AFTER_MS);
    expect(asr(store)).toBe(-60);
    const plus = minute('العصر بعد دقيقة');
    fireEvent.pointerDown(plus, { button: 0 }); wait(HOLD_AFTER_MS); fireEvent.pointerCancel(plus); wait(3000);
    expect(asr(store)).toBe(-59);
    fireEvent.pointerDown(plus, { button: 0 });
    cleanup(); wait(3000);
    expect(asr(store)).toBe(-59);
  });
});
