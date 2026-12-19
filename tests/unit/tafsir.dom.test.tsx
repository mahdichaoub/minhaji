// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Quran } from '../../src/screens/quran/Quran';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend } from '../../src/storage/store';
import { loadMark, loadQuranOptions, saveQuranOptions, DEFAULT_QURAN_OPTIONS } from '../../src/storage/quran';
import { loadQuran, loadTafsir } from '../../src/content';
import { HOLD_MS } from '../../src/core/quran';

// D-TAFSIR-1: a short tap on an ayah opens its tafsir; the 2-second hold still sets the bookmark; while the automatic
// reading runs a tap still pauses it. The chosen tafsir is kept, and Previous / Next follow the ayat across pages.
const TUE = new Date(2026, 11, 15, 14, 30);
const MUY = await loadTafsir('muyassar');
const MUK = await loadTafsir('mukhtasar');
const Q = await loadQuran();

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function show(seed?: Partial<typeof DEFAULT_QURAN_OPTIONS>) {
  const store = createStore(memoryBackend());
  if (seed) saveQuranOptions(store, { ...DEFAULT_QURAN_OPTIONS, ...seed });
  render(
    <BackProvider browserHistory={false}>
      <Quran store={store} now={TUE} start={{ s: 1, a: 1 }} onNavigate={vi.fn()} onBack={vi.fn()} />
    </BackProvider>,
  );
  await screen.findByTestId('quran-page');
  return store;
}
const page = () => screen.getByTestId('quran-page');
const ayah = (s: number, a: number) => page().querySelector(`[data-s="${s}"][data-a="${a}"]`)!;
const tap = (s: number, a: number) => {
  const el = ayah(s, a);
  fireEvent.pointerDown(el, { button: 0, clientX: 100, clientY: 100 });
  fireEvent.pointerUp(el, { clientX: 100, clientY: 100 });
  fireEvent.click(el);
};
const sheet = () => screen.queryByRole('dialog');

describe('D-TAFSIR-1: tafsir from an ayah in the mushaf', () => {
  it('a tap on an ayah opens its tafsir (Al-Muyassar by default), with the ayah, the source and the version', async () => {
    await show();
    expect(sheet()).toBeNull();
    tap(1, 2);
    const d = await screen.findByRole('dialog', { name: 'تفسير الآية 2 · سورة الفاتحة' });
    expect((await within(d).findByTestId('tafsir-text')).textContent).toBe(MUY.s[0]![1]);
    expect(d.textContent).toContain(Q.s[0]!.v[1]!);
    expect(d.textContent).toContain('مجمع الملك فهد لطباعة المصحف الشريف');
    expect(d.textContent).toContain('QuranEnc.com');
    expect(d.textContent).toContain(`الإصدار ${MUY.version}`);
    expect(within(d).getByRole('button', { name: 'الميسّر' }).getAttribute('aria-pressed')).toBe('true');
    // the tapped ayah is lit on the page
    expect(ayah(1, 2).classList.contains('is-reading')).toBe(true);
  });

  it('with a mouse it opens on the click; pointerup alone opens nothing (19 Dec, 04:43)', async () => {
    await show();
    const el = ayah(1, 2);
    fireEvent.pointerDown(el, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(el, { clientX: 100, clientY: 100 });
    expect(sheet()).toBeNull();
    fireEvent.click(el);
    expect(await screen.findByRole('dialog')).toBeTruthy();
    // a click with no tap before it (a swipe's end, a hold) opens nothing
    cleanup();
    await show();
    fireEvent.click(ayah(1, 3));
    expect(sheet()).toBeNull();
  });

  it('on a phone it opens when the finger lifts, and the phone\'s own click is cancelled (19 Dec, 10:22)', async () => {
    await show();
    const el = ayah(1, 2);
    fireEvent.pointerDown(el, { button: 0, clientX: 100, clientY: 100, pointerType: 'touch' });
    fireEvent.pointerUp(el, { clientX: 100, clientY: 100, pointerType: 'touch' });
    const end = fireEvent.touchEnd(el);
    expect(end).toBe(false); // preventDefault: no click follows to land on the new sheet's dimmed area
    expect(await screen.findByRole('dialog', { name: 'تفسير الآية 2 · سورة الفاتحة' })).toBeTruthy();
  });

  const FAKE: Parameters<typeof vi.useFakeTimers>[0] = { toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] };
  it('a longer still press (0.8 s) opens the tafsir too; at 1.5 s it is a hold let go early and opens nothing', async () => {
    const store = await show();
    vi.useFakeTimers(FAKE);
    const press = (a: number, ms: number) => {
      const el = ayah(1, a);
      fireEvent.pointerDown(el, { button: 0, clientX: 100, clientY: 100, pointerType: 'touch' });
      act(() => { vi.advanceTimersByTime(ms); });
      fireEvent.pointerUp(el, { clientX: 102, clientY: 101, pointerType: 'touch' });
      return fireEvent.touchEnd(el);
    };
    expect(press(6, 1500)).toBe(true); // nothing prevented, nothing opened
    expect(sheet()).toBeNull();
    press(5, 800);
    vi.useRealTimers();
    expect(await screen.findByRole('dialog', { name: 'تفسير الآية 5 · سورة الفاتحة' })).toBeTruthy();
    expect(loadMark(store)).toBeNull();
  });

  it('a finger that comes down to stop a scrolling page opens nothing', async () => {
    await show();
    fireEvent.scroll(page().querySelector('.qp-body')!);
    const el = ayah(1, 2);
    fireEvent.pointerDown(el, { button: 0, clientX: 100, clientY: 100, pointerType: 'touch' });
    fireEvent.pointerUp(el, { clientX: 100, clientY: 100, pointerType: 'touch' });
    expect(fireEvent.touchEnd(el)).toBe(true);
    fireEvent.click(el);
    expect(sheet()).toBeNull();
  });

  it('a press the browser cancels (it became a scroll) opens nothing', async () => {
    await show();
    const el = ayah(1, 2);
    fireEvent.pointerDown(el, { button: 0, clientX: 100, clientY: 100, pointerType: 'touch' });
    fireEvent.pointerCancel(el);
    expect(fireEvent.touchEnd(el)).toBe(true);
    fireEvent.click(el);
    expect(sheet()).toBeNull();
  });

  it('the chips switch the tafsir, and the choice is kept for next time', async () => {
    const store = await show();
    tap(1, 2);
    const d = await screen.findByRole('dialog');
    fireEvent.click(within(d).getByRole('button', { name: 'المختصر' }));
    await vi.waitFor(() => expect(within(d).getByTestId('tafsir-text').textContent).toBe(MUK.s[0]![1]));
    expect(d.textContent).toContain('مركز تفسير للدراسات القرآنية');
    expect(loadQuranOptions(store).tafsir).toBe('mukhtasar');
  });

  it('Previous and Next walk the ayat, across a surah, and the mushaf turns to the new page', async () => {
    await show();
    tap(1, 7);
    const d = await screen.findByRole('dialog', { name: 'تفسير الآية 7 · سورة الفاتحة' });
    fireEvent.click(within(d).getByRole('button', { name: 'الآية التالية' }));
    await screen.findByRole('dialog', { name: 'تفسير الآية 1 · سورة البقرة' });
    await vi.waitFor(() => expect(screen.getByTestId('tafsir-text').textContent).toBe(MUY.s[1]![0]));
    expect(page().dataset.page).toBe('2');
    fireEvent.click(screen.getByRole('button', { name: 'الآية السابقة' }));
    await screen.findByRole('dialog', { name: 'تفسير الآية 7 · سورة الفاتحة' });
    expect(page().dataset.page).toBe('1');
  });

  it('the first ayah of the Quran has no previous ayah', async () => {
    await show();
    tap(1, 1);
    const d = await screen.findByRole('dialog');
    expect((within(d).getByRole('button', { name: 'الآية السابقة' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('closing the sheet leaves the page as it was', async () => {
    await show();
    tap(1, 3);
    const d = await screen.findByRole('dialog');
    fireEvent.click(within(d).getByRole('button', { name: 'إغلاق' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(page().dataset.page).toBe('1');
  });

  it('the 2-second hold still sets the bookmark and opens no tafsir', async () => {
    const store = await show();
    vi.useFakeTimers();
    const el = ayah(1, 4);
    fireEvent.pointerDown(el, { button: 0, clientX: 100, clientY: 100 });
    act(() => { vi.advanceTimersByTime(HOLD_MS + 10); });
    fireEvent.pointerUp(el, { clientX: 100, clientY: 100 });
    fireEvent.click(el); // a real hold ends in a click too
    expect(loadMark(store)).toMatchObject({ s: 1, a: 4 });
    expect(sheet()).toBeNull();
  });

  it('a swipe turns the page and opens no tafsir', async () => {
    await show();
    const el = ayah(1, 2);
    fireEvent.pointerDown(el, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(el, { clientX: 220, clientY: 104 });
    fireEvent.click(el);
    expect(page().dataset.page).toBe('2');
    expect(sheet()).toBeNull();
  });

  it('while the automatic reading runs, a tap pauses it and opens no tafsir', async () => {
    await show();
    fireEvent.click(screen.getByRole('button', { name: 'قراءة تلقائية' }));
    tap(1, 2);
    expect(screen.getByRole('button', { name: 'متابعة القراءة' })).toBeTruthy();
    expect(sheet()).toBeNull();
  });

  it('a one-line hint shows until the first tafsir is opened, then never again', async () => {
    const store = await show();
    expect(screen.getByTestId('tafsir-tip').textContent).toContain('اضغط على أي آية لتقرأ تفسيرها');
    tap(1, 2);
    await screen.findByRole('dialog');
    expect(screen.queryByTestId('tafsir-tip')).toBeNull();
    expect(loadQuranOptions(store).tafsirSeen).toBe(true);
    cleanup();
    await show({ tafsirSeen: true });
    expect(screen.queryByTestId('tafsir-tip')).toBeNull();
  });

  it('the Quran main page lets you choose the tafsir a tap opens', async () => {
    const store = createStore(memoryBackend());
    render(
      <BackProvider browserHistory={false}>
        <Quran store={store} now={TUE} onNavigate={vi.fn()} onBack={vi.fn()} />
      </BackProvider>,
    );
    const box = await screen.findByTestId('quran-tafsir');
    expect(within(box).getByRole('button', { name: 'الميسّر' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(within(box).getByRole('button', { name: 'المختصر' }));
    expect(within(box).getByRole('button', { name: 'المختصر' }).getAttribute('aria-pressed')).toBe('true');
    expect(loadQuranOptions(store).tafsir).toBe('mukhtasar');
  });
});
