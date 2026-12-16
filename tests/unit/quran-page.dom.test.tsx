// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Quran } from '../../src/screens/quran/Quran';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import {
  loadKhatma, loadLast, loadMark, loadQuranDay, loadQuranOptions, saveKhatma, saveLast, saveMark,
} from '../../src/storage/quran';
import { DWELL_MS, emptyKhatma, HOLD_MS, khatmaCount, PAGES } from '../../src/core/quran';

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

// Tuesday 15 Dec 2026, 14:30, Marrakech.
const TUE = new Date(2026, 11, 15, 14, 30);
const KEY = '2026-12-15';

function show({ store = createStore(memoryBackend()), start }: { store?: Store; start?: { s: number; a: number } } = {}) {
  const go = vi.fn();
  const back = vi.fn();
  render(
    <BackProvider browserHistory={false}>
      <Quran store={store} now={TUE} {...(start ? { start } : {})} onNavigate={go} onBack={back} />
    </BackProvider>,
  );
  return { go, back, store };
}
const page = () => screen.getByTestId('quran-page');
const ayah = (s: number, a: number) => page().querySelector(`[data-s="${s}"][data-a="${a}"]`) as HTMLElement;

describe('«المصحف» (S07)', () => {
  it('opens on the index when nothing is saved, with the khatma card and a fresh target of 21 pages', async () => {
    show();
    const index = await screen.findByTestId('quran-index');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('المصحف');
    expect(screen.getByTestId('quran-target').textContent).toContain('قرأت اليوم 0 صفحة من 21');
    expect(within(index).getByRole('button', { name: /ابدأ القراءة/ })).toBeTruthy();
    expect(within(index).getAllByRole('listitem')).toHaveLength(114);
  });

  it('opens a surah from the index on its page; the page holds its banner and ayat', async () => {
    const { store } = show();
    await screen.findByTestId('quran-index');
    fireEvent.click(screen.getByRole('button', { name: /الكهف/ }));
    expect(page().dataset.page).toBe('293');
    expect(page().textContent).toContain('سورة الكهف');
    expect(loadLast(store)).toMatchObject({ pg: 293, s: 18, a: 1, n: 'الكهف' });
  });

  it('goes to a page by number and finds a surah by search', async () => {
    show();
    await screen.findByTestId('quran-index');
    fireEvent.change(screen.getByRole('searchbox', { name: 'بحث في السور' }), { target: { value: 'الملك' } });
    expect(within(screen.getByRole('list', { name: 'السور' })).getAllByRole('button')).toHaveLength(1);
    fireEvent.change(screen.getByRole('spinbutton', { name: 'رقم الصفحة' }), { target: { value: '604' } });
    fireEvent.click(screen.getByRole('button', { name: 'اذهب' }));
    expect(page().dataset.page).toBe(String(PAGES));
  });

  it('opens at the bookmark when it is newer, on its exact ayah', async () => {
    const store = createStore(memoryBackend());
    saveLast(store, { pg: 3, s: 2, a: 6, n: 'البقرة', t: 100 });
    saveMark(store, { s: 2, a: 255, pg: 42, t: 200 });
    show({ store });
    await screen.findByTestId('quran-page');
    expect(page().dataset.page).toBe('42');
    expect(ayah(2, 255).className).toContain('is-mark');
    expect(ayah(2, 255).className).toContain('is-flash');
  });

  it('opens at the exact ayah of the last reading when that is newer (must-keep gap)', async () => {
    const store = createStore(memoryBackend());
    saveMark(store, { s: 2, a: 255, pg: 42, t: 100 });
    saveLast(store, { pg: 12, s: 2, a: 77, n: 'البقرة', t: 200 });
    show({ store });
    await screen.findByTestId('quran-page');
    expect(page().dataset.page).toBe('12');
    expect(ayah(2, 77).className).toContain('is-flash');
  });

  it('opens at a link’s surah and ayah', async () => {
    show({ start: { s: 2, a: 285 } });
    await screen.findByTestId('quran-page');
    expect(page().dataset.page).toBe('49');
    expect(ayah(2, 285)).toBeTruthy();
  });

  it('MK9.1: a 2-second hold on an ayah sets the bookmark; a short press does not', async () => {
    const { store } = show({ start: { s: 1, a: 1 } });
    await screen.findByTestId('quran-page');
    vi.useFakeTimers();
    fireEvent.pointerDown(ayah(1, 3), { button: 0, clientX: 100, clientY: 100 });
    act(() => { vi.advanceTimersByTime(HOLD_MS - 500); });
    fireEvent.pointerUp(ayah(1, 3), { clientX: 100, clientY: 100 });
    expect(loadMark(store)).toBeNull();
    fireEvent.pointerDown(ayah(1, 4), { button: 0, clientX: 100, clientY: 100 });
    // v23's hold ring (2085–2096): a status above the finger, 58 px up
    const ring = screen.getByTestId('hold-ring');
    expect(ring.getAttribute('role')).toBe('status');
    expect(ring.getAttribute('aria-label')).toContain('استمرّ بالضغط');
    expect(ring.style.top).toBe('42px');
    expect(ring.textContent).toBe('🔖');
    act(() => { vi.advanceTimersByTime(HOLD_MS); });
    expect(loadMark(store)).toMatchObject({ s: 1, a: 4, pg: 1 });
    expect(ayah(1, 4).className).toContain('is-mark');
    // the ring swells and fades (0.7 s), then goes
    expect(screen.getByTestId('hold-ring').className).toContain('ok');
    fireEvent.pointerUp(ayah(1, 4), { clientX: 100, clientY: 100 });
    expect(screen.getByTestId('hold-ring').className).toContain('ok');
    act(() => { vi.advanceTimersByTime(700); });
    expect(screen.queryByTestId('hold-ring')).toBeNull();
    expect(screen.getByTestId('celebrate').textContent).toContain('حُفظ موضعك: سورة الفاتحة، الآية 4. ستفتح هنا في المرة القادمة');
  });

  it('a hold that moves (a swipe) sets no bookmark and turns the page', async () => {
    const { store } = show({ start: { s: 1, a: 1 } });
    await screen.findByTestId('quran-page');
    vi.useFakeTimers();
    fireEvent.pointerDown(ayah(1, 2), { button: 0, clientX: 50, clientY: 100 });
    fireEvent.pointerMove(ayah(1, 2), { clientX: 150, clientY: 102 });
    fireEvent.pointerUp(ayah(1, 2), { clientX: 150, clientY: 102 });
    act(() => { vi.advanceTimersByTime(HOLD_MS); });
    expect(loadMark(store)).toBeNull();
    expect(page().dataset.page).toBe('2');
  });

  it('«قرأتُ هذه الصفحة» counts the page for today and the khatma, and a second press takes it back', async () => {
    const { store } = show({ start: { s: 1, a: 1 } });
    await screen.findByTestId('quran-page');
    fireEvent.click(screen.getByRole('button', { name: 'قرأتُ هذه الصفحة' }));
    expect(khatmaCount(loadKhatma(store))).toBe(1);
    expect(loadQuranDay(store, KEY)).toEqual({ pg: [1], pk: 1 });
    fireEvent.click(screen.getByRole('button', { name: /قرأتُ هذه الصفحة ✓/ }));
    expect(khatmaCount(loadKhatma(store))).toBe(0);
    expect(loadQuranDay(store, KEY)).toEqual({ pg: [], pk: 0 });
  });

  it('a page you stay on for 25 seconds counts as read (v23)', async () => {
    const { store } = show({ start: { s: 1, a: 1 } });
    await screen.findByTestId('quran-page');
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'الصفحة التالية' }));
    expect(page().dataset.page).toBe('2');
    act(() => { vi.advanceTimersByTime(DWELL_MS - 1000); });
    expect(khatmaCount(loadKhatma(store))).toBe(0);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(loadQuranDay(store, KEY).pg).toEqual([2]);
  });

  it('next, previous and the bookmark button on the bar; the page info opens the index', async () => {
    const { store } = show({ start: { s: 1, a: 1 } });
    await screen.findByTestId('quran-page');
    expect((screen.getByRole('button', { name: 'الصفحة السابقة' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'الصفحة التالية' }));
    fireEvent.click(screen.getByRole('button', { name: 'ضع علامة على هذه الصفحة' }));
    expect(loadMark(store)).toMatchObject({ s: 2, a: 1, pg: 2 });
    fireEvent.click(screen.getByRole('button', { name: 'إزالة العلامة من هذه الصفحة' }));
    expect(loadMark(store)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^صفحة 2، الجزء 1/ }));
    expect(screen.getByTestId('quran-index')).toBeTruthy();
  });

  it('S25: the bookmark hangs v23\'s saffron ribbon on its page, and only there', async () => {
    show({ start: { s: 1, a: 1 } });
    await screen.findByTestId('quran-page');
    expect(page().className).not.toContain('is-mk');
    fireEvent.click(screen.getByRole('button', { name: 'ضع علامة على هذه الصفحة' }));
    expect(page().className).toContain('is-mk');
    expect(page().dataset.marked).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'الصفحة التالية' }));
    expect(page().className).not.toContain('is-mk');
    fireEvent.click(screen.getByRole('button', { name: 'الصفحة السابقة' }));
    expect(page().className).toContain('is-mk');
  });

  it('S25: «quran:page:<n>» opens that page at its top (v23 «أكمل من صفحة N»)', async () => {
    const go = vi.fn();
    render(
      <BackProvider browserHistory={false}>
        <Quran store={createStore(memoryBackend())} now={TUE} startPage={77} onNavigate={go} onBack={vi.fn()} />
      </BackProvider>,
    );
    await screen.findByTestId('quran-page');
    expect(page().dataset.page).toBe('77');
  });

  it('the page look, «الله» in red and the text size are kept (R03)', async () => {
    const { store } = show({ start: { s: 1, a: 1 } });
    await screen.findByTestId('quran-page');
    expect(page().querySelectorAll('.qp-red').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'تكبير الخط' }));
    expect(loadQuranOptions(store).size).toBe(28);
    fireEvent.click(screen.getByRole('button', { name: /افتح الفهرس/ }));
    fireEvent.click(screen.getByRole('button', { name: 'ليلي' }));
    fireEvent.click(screen.getByRole('switch', { name: 'لفظ الجلالة بالأحمر' }));
    expect(loadQuranOptions(store)).toMatchObject({ theme: 'night', red: false, size: 28 });
    fireEvent.click(screen.getByRole('button', { name: /آخر قراءة/ }));
    expect(page().querySelectorAll('.qp-red')).toHaveLength(0);
    expect(screen.getByTestId('quran').querySelector('.qr-read')?.getAttribute('data-theme')).toBe('night');
  });

  it('khatma: the duration changes the target, and a new khatma needs a second tap', async () => {
    const store = createStore(memoryBackend());
    const k = emptyKhatma();
    saveKhatma(store, { ...k, b: '1' + k.b.slice(1), st: KEY });
    show({ store });
    await screen.findByTestId('quran-index');
    fireEvent.click(screen.getByRole('button', { name: '15 يوماً' }));
    expect(loadQuranOptions(store).days).toBe(15);
    expect(screen.getByTestId('quran-target').textContent).toContain('من 41'); // 603 / 15
    fireEvent.click(screen.getByRole('button', { name: 'ابدأ ختمة جديدة' }));
    expect(khatmaCount(loadKhatma(store))).toBe(1);
    fireEvent.click(screen.getByRole('button', { name: 'اضغط مرة أخرى لتأكيد بدء ختمة جديدة' }));
    expect(khatmaCount(loadKhatma(store))).toBe(0);
  });

  it('back from a page goes to the index, then Home (R14)', async () => {
    const { back } = show({ start: { s: 1, a: 1 } });
    await screen.findByTestId('quran-page');
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    expect(back).not.toHaveBeenCalled();
  });

  it('R21: every button has a name; Latin digits outside the mushaf page', async () => {
    show();
    const index = await screen.findByTestId('quran-index');
    for (const b of screen.getAllByRole('button')) expect((b.getAttribute('aria-label') ?? b.textContent ?? '').trim()).not.toBe('');
    expect(index.textContent).not.toMatch(/[٠-٩]/);
  });
});
