// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Quran } from '../../src/screens/quran/Quran';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend } from '../../src/storage/store';
import { loadLast, loadQuranOptions } from '../../src/storage/quran';
import { loadQuran } from '../../src/content';
import { ayahMs, pageAyat } from '../../src/core/quran-auto';

const Q = await loadQuran();
const P1 = pageAyat(Q, 1);
const TUE = new Date(2026, 11, 15, 14, 30);

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete (navigator as unknown as { wakeLock?: unknown }).wakeLock;
});

async function show() {
  const store = createStore(memoryBackend());
  render(
    <BackProvider browserHistory={false}>
      <Quran store={store} now={TUE} start={{ s: 1, a: 1 }} onNavigate={vi.fn()} onBack={vi.fn()} />
    </BackProvider>,
  );
  await screen.findByTestId('quran-page');
  return store;
}
const page = () => screen.getByTestId('quran-page');
const lit = () => [...page().querySelectorAll<HTMLElement>('.qp-ay.is-reading')].map((e) => `${e.dataset.s}:${e.dataset.a}`);
const tap = () => {
  const el = page().querySelector('[data-s="1"][data-a="2"]')!;
  fireEvent.pointerDown(el, { button: 0, clientX: 100, clientY: 100 });
  fireEvent.pointerUp(el, { clientX: 100, clientY: 100 });
};

describe('D-AUTO-1: automatic reading in the mushaf', () => {
  it('page by page stays as it is until the play button is pressed', async () => {
    await show();
    expect(lit()).toEqual([]);
    expect(screen.getByRole('button', { name: 'قراءة تلقائية' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('lights one ayah after another at the chosen speed and saves the place as it goes', async () => {
    const store = await show();
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'قراءة تلقائية' }));
    expect(lit()).toEqual(['1:1']);
    expect(page().querySelector('[aria-current="true"]')?.getAttribute('data-a')).toBe('1');
    act(() => { vi.advanceTimersByTime(ayahMs(P1[0]!.text, 'medium') - 50); });
    expect(lit()).toEqual(['1:1']);
    act(() => { vi.advanceTimersByTime(50); });
    expect(lit()).toEqual(['1:2']);
    expect(loadLast(store)).toMatchObject({ pg: 1, s: 1, a: 2 });
  });

  it('turns to the next page at the end of a page and goes on there', async () => {
    await show();
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'قراءة تلقائية' }));
    for (const a of P1) act(() => { vi.advanceTimersByTime(ayahMs(a.text, 'medium')); });
    expect(page().dataset.page).toBe('2');
    const first = pageAyat(Q, 2)[0]!;
    expect(lit()).toEqual([`${first.s}:${first.a}`]);
  });

  it('a tap on the page pauses, a second tap goes on', async () => {
    await show();
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'قراءة تلقائية' }));
    tap();
    expect(screen.getByRole('button', { name: 'متابعة القراءة' }).getAttribute('aria-pressed')).toBe('false');
    act(() => { vi.advanceTimersByTime(60000); });
    expect(lit()).toEqual(['1:1']);
    tap();
    act(() => { vi.advanceTimersByTime(ayahMs(P1[0]!.text, 'medium')); });
    expect(lit()).toEqual(['1:2']);
  });

  it('only the play button shows while reading: it pauses and goes on (Mahdi, 22:50)', async () => {
    await show();
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'قراءة تلقائية' }));
    expect(screen.queryByRole('group', { name: /سرعة/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'إيقاف مؤقت', pressed: true }));
    act(() => { vi.advanceTimersByTime(60000); });
    expect(lit()).toEqual(['1:1']);
    fireEvent.click(screen.getByRole('button', { name: 'متابعة القراءة' }));
    act(() => { vi.advanceTimersByTime(ayahMs(P1[0]!.text, 'medium')); });
    expect(lit()).toEqual(['1:2']);
  });

  it('D-EASY-11: while it reads, one button goes round the speeds, keeps the choice and changes the pace; paused, the letter size is back', async () => {
    const store = await show();
    expect(screen.queryByTestId('quran-speed')).toBeNull();
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'قراءة تلقائية' }));
    const speed = () => screen.getByRole('button', { name: /^سرعة القراءة/ });
    expect(speed().textContent).toBe('متوسط');
    expect(screen.queryByRole('button', { name: 'تكبير الخط' })).toBeNull();
    fireEvent.click(speed());
    expect(speed().textContent).toBe('سريع');
    expect(loadQuranOptions(store).speed).toBe('fast');
    act(() => { vi.advanceTimersByTime(ayahMs(P1[0]!.text, 'fast')); });
    expect(lit()).toEqual(['1:2']);
    fireEvent.click(speed());
    expect(speed().textContent).toBe('بطيء');
    fireEvent.click(screen.getByRole('button', { name: 'إيقاف مؤقت' }));
    expect(screen.queryByTestId('quran-speed')).toBeNull();
    expect(screen.getByRole('button', { name: 'تكبير الخط' })).toBeTruthy();
  });

  it('three speeds on the Quran main page: the choice is kept and changes the pace', async () => {
    const store = await show();
    fireEvent.click(screen.getByRole('button', { name: /افتح الفهرس/ }));
    const speeds = screen.getByRole('group', { name: 'سرعة القراءة التلقائية' });
    expect([...speeds.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['بطيء', 'متوسط', 'سريع']);
    fireEvent.click(screen.getByRole('button', { name: 'سريع' }));
    expect(loadQuranOptions(store).speed).toBe('fast');
    fireEvent.click(screen.getByRole('button', { name: /آخر قراءة/ }));
    await screen.findByTestId('quran-page');
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'قراءة تلقائية' }));
    const at = lit()[0]!;
    const first = P1.find((a) => `${a.s}:${a.a}` === at)!;
    act(() => { vi.advanceTimersByTime(ayahMs(first.text, 'fast')); });
    expect(lit()).not.toEqual([at]);
  });

  it('keeps the screen on while it reads and lets it sleep when paused', async () => {
    const release = vi.fn(() => Promise.resolve());
    const request = vi.fn(() => Promise.resolve({ release }));
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
    await show();
    fireEvent.click(screen.getByRole('button', { name: 'قراءة تلقائية' }));
    expect(request).toHaveBeenCalledWith('screen');
    await act(async () => { await Promise.resolve(); });
    fireEvent.click(screen.getByRole('button', { name: 'إيقاف مؤقت', pressed: true }));
    expect(release).toHaveBeenCalled();
  });

  it('stops when the reader goes back to the index', async () => {
    await show();
    fireEvent.click(screen.getByRole('button', { name: 'قراءة تلقائية' }));
    fireEvent.click(screen.getByRole('button', { name: /افتح الفهرس/ }));
    fireEvent.click(screen.getByRole('button', { name: /آخر قراءة/ }));
    expect(lit()).toEqual([]);
  });
});
