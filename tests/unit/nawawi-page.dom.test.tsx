// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Nawawi } from '../../src/screens/nawawi/Nawawi';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { loadNawawiDay, loadNawawiLast, loadRead, saveRead } from '../../src/storage/nawawi';
import { loadMarks } from '../../src/storage/day-marks';
import { loadProgramme, saveProgramme } from '../../src/storage/programme';
import { NAWAWI_DAY_ID, setNawawiDaily } from '../../src/core/programme';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

// Tuesday 15 Dec 2026, 14:30, Marrakech.
const TUE = new Date(2026, 11, 15, 14, 30);
const KEY = '2026-12-15';

function show({ store = createStore(memoryBackend()), start }: { store?: Store; start?: number } = {}) {
  const go = vi.fn();
  const back = vi.fn();
  render(
    <BackProvider browserHistory={false}>
      <Nawawi store={store} now={TUE} {...(start ? { start } : {})} onNavigate={go} onBack={back} />
    </BackProvider>,
  );
  return { go, back, store };
}
const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const doneBtn = () => screen.getByRole('button', { name: /قرأتُ هذا الحديث|قرأته، بارك الله فيك/ });

describe('«الأربعون النووية» (S08)', () => {
  it('MK9.2: a fresh start opens the index with hadith 1 as today’s, the 42 rows and 0 / 42', async () => {
    show();
    const index = await screen.findByTestId('nawawi-index');
    expect(title()).toBe('الأربعون النووية');
    expect(screen.getByTestId('nawawi-count').textContent).toBe('0 / 42');
    expect(screen.getByTestId('nawawi-today').textContent).toContain('1. إنما الأعمال بالنيات');
    expect(within(screen.getByRole('list', { name: 'الأحاديث' })).getAllByRole('button')).toHaveLength(42);
    expect(index.textContent).toContain('لم تقرأه بعد');
  });

  it('opens today’s hadith on its first card, with the title, the number and the text from the data file', async () => {
    const { store } = show();
    await screen.findByTestId('nawawi-index');
    fireEvent.click(screen.getByTestId('nawawi-today'));
    expect(title()).toBe('الحديث 1');
    const card = screen.getAllByTestId('nw-card')[0]!;
    expect(card.textContent).toContain('إنما الأعمال بالنيات');
    expect(card.textContent).toContain('الحديث 1 من 42 · الأربعون النووية');
    expect(card.textContent).toContain('إنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ');
    expect(loadNawawiLast(store)?.n).toBe(1);
  });

  it('«قرأتُ هذا الحديث» marks it read and today’s; a second press takes both back', async () => {
    const { store } = show({ start: 1 });
    await screen.findByTestId('nw-card');
    fireEvent.click(doneBtn());
    expect(loadRead(store)).toEqual([1]);
    expect(loadNawawiDay(store, KEY)).toBe(1);
    expect(doneBtn().textContent).toBe('✓ قرأته، بارك الله فيك، اضغط للتراجع');
    expect(doneBtn().getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(doneBtn());
    expect(loadRead(store)).toEqual([]);
    expect(loadNawawiDay(store, KEY)).toBeNull();
  });

  it('after today’s hadith is read it stays today’s, with a ✓, and the row says «✓ قرأته»', async () => {
    show({ start: 1 });
    await screen.findByTestId('nw-card');
    fireEvent.click(doneBtn());
    fireEvent.click(screen.getByRole('button', { name: 'الفهرس' }));
    expect(screen.getByTestId('nawawi-today').textContent).toContain('حديث اليوم ✓');
    expect(screen.getByTestId('nawawi-today').textContent).toContain('1. إنما الأعمال بالنيات');
    expect(screen.getByTestId('nawawi-count').textContent).toBe('1 / 42');
    const row = within(screen.getByRole('list', { name: 'الأحاديث' })).getAllByRole('button')[0]!;
    expect(row.textContent).toContain('✓ قرأته');
  });

  it('S26: reading today’s hadith ticks «حديث اليوم» in today’s tasks; unreading unticks it (v23 2949–2950)', async () => {
    const { store } = show({ start: 1 });
    await screen.findByTestId('nw-card');
    fireEvent.click(doneBtn());
    expect(loadMarks(store, TUE)[NAWAWI_DAY_ID]).toBe(true);
    fireEvent.click(doneBtn());
    expect(loadMarks(store, TUE)[NAWAWI_DAY_ID]).toBeUndefined();
  });

  it('S26: with the daily task off, reading today’s hadith ticks nothing', async () => {
    const store = createStore(memoryBackend());
    saveProgramme(store, setNawawiDaily(loadProgramme(store), { on: false }));
    show({ store, start: 1 });
    await screen.findByTestId('nw-card');
    fireEvent.click(doneBtn());
    expect(loadNawawiDay(store, KEY)).toBe(1);
    expect(loadMarks(store, TUE)[NAWAWI_DAY_ID]).toBeUndefined();
  });

  it('reading another hadith does not make it today’s', async () => {
    const { store } = show({ start: 5 });
    await screen.findByTestId('nw-card');
    fireEvent.click(doneBtn());
    expect(loadRead(store)).toEqual([5]);
    expect(loadNawawiDay(store, KEY)).toBeNull();
  });

  it('previous and next move between hadiths and are kept as the last one; back goes to the index (R14)', async () => {
    const { store, back } = show({ start: 1 });
    await screen.findByTestId('nw-card');
    expect((screen.getByRole('button', { name: 'السابق' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'التالي' }));
    expect(title()).toBe('الحديث 2');
    expect(loadNawawiLast(store)?.n).toBe(2);
    act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
    expect(back).not.toHaveBeenCalled();
  });

  it('the last hadith has no «التالي»; reading the 42nd says the Forty are complete', async () => {
    const store = createStore(memoryBackend());
    saveRead(store, Array.from({ length: 41 }, (_, i) => i + 1));
    show({ store, start: 42 });
    await screen.findByTestId('nw-card');
    expect((screen.getByRole('button', { name: 'التالي' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(doneBtn());
    expect(screen.getByRole('status').textContent).toBe('أتممت الأربعين النووية كاملة، بارك الله فيك');
    fireEvent.click(screen.getByRole('button', { name: 'الفهرس' }));
    expect(screen.getByTestId('nawawi-today').textContent).toContain('راجع');
  });

  it('a row opens its hadith', async () => {
    show();
    await screen.findByTestId('nawawi-index');
    fireEvent.click(screen.getByRole('button', { name: /^18\s*اتق الله حيثما كنت/ }));
    expect(title()).toBe('الحديث 18');
  });

  it('R21: every button has a name and the digits are Latin', async () => {
    show();
    const index = await screen.findByTestId('nawawi-index');
    for (const b of screen.getAllByRole('button')) expect((b.getAttribute('aria-label') ?? b.textContent ?? '').trim()).not.toBe('');
    expect(index.textContent).not.toMatch(/[٠-٩]/);
  });
});
