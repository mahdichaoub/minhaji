// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Home, nextPrayer } from '../../src/screens/home/Home';
import { duaOfDay, hadithOfDay } from '../../src/screens/home/DayCards';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend } from '../../src/storage/store';
import { loadMarks } from '../../src/storage/day-marks';
import { saveLast } from '../../src/storage/quran';
import { saveNawawiDay, saveNawawiLast, saveRead } from '../../src/storage/nawawi';
import { prayerTimes } from '../../src/core/prayer-times';
import { periods } from '../../src/content';

afterEach(() => { cleanup(); vi.useRealTimers(); });

// Tuesday 15 Dec 2026, 13:30 in Marrakech: the Dhuhr period.
const NOON = new Date(2026, 11, 15, 13, 30);

function show(now: Date = NOON, store = createStore(memoryBackend())) {
  const go = vi.fn();
  render(<BackProvider browserHistory={false}><Home store={store} onNavigate={go} now={now} /></BackProvider>);
  return { go, store };
}

describe('Home (S04)', () => {
  it('greets with the city and both dates, in Latin digits (R21)', () => {
    show();
    expect(screen.getByText('السلام عليكم ورحمة الله')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('مراكش');
    const date = document.querySelector('.home-date')!.textContent!;
    expect(date).toMatch(/15/);
    expect(date).not.toMatch(/[٠-٩]/);
  });

  it('R12: the «الآن» card opens on the period and its first act, the obligatory prayer first', () => {
    show();
    const card = screen.getByTestId('now-card');
    const dhuhr = periods.find((p) => p.id === 'dhuhr')!;
    expect(within(card).getByText(`الآن · وقت ${dhuhr.name}`)).toBeTruthy();
    expect(within(card).getByRole('heading', { level: 2 }).textContent).toBe(dhuhr.items.find((i) => i.id === 'zf')!.t);
    expect(card.textContent).toMatch(/باقي \d+ من \d+ في هذا الوقت/);
  });

  it('«تمّ» saves the act at once (R03) and shows the next one', () => {
    const { store } = show();
    const card = screen.getByTestId('now-card');
    const before = within(card).getByRole('heading', { level: 2 }).textContent;
    fireEvent.click(within(card).getByRole('button', { name: 'تمّ ✓' }));
    expect(loadMarks(store, NOON)).toEqual({ zf: true });
    expect(within(card).getByRole('heading', { level: 2 }).textContent).not.toBe(before);
  });

  it('R13: the next prayer in words, never «0 د»', () => {
    show();
    const t = prayerTimes(NOON, 'marrakech');
    const words = screen.getByTestId('next-prayer').textContent!;
    expect(words.startsWith('العصر')).toBe(true);
    expect(words).not.toMatch(/\b0 د/);
    show(new Date(t.asr.getTime() - 20000));
    expect(screen.getAllByTestId('next-prayer')[1]!.textContent).toBe('حان وقت العصر');
    expect(nextPrayer(new Date(2026, 11, 15, 23, 0), 'marrakech').prayer).toBe('fajr');
  });

  it('prayer circles toggle and save; the counts read «x/5» (the card is second in the deck, so read it hidden)', () => {
    const { store } = show();
    const fajr = screen.getByRole('button', { name: 'صلاة الفجر، اضغط إذا صلّيتها', hidden: true });
    fireEvent.click(fajr);
    expect(loadMarks(store, NOON)).toEqual({ ff: true });
    expect(screen.getByRole('button', { name: 'صلاة الفجر، تمّت', hidden: true }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('card-prayers').textContent).toContain('1/5 · في المسجد 0/5');
  });

  it('the prayers card has v23’s «التقويم ‹» button, which opens the calendar (S09)', () => {
    const { go } = show();
    fireEvent.click(screen.getByRole('button', { name: 'التقويم ‹', hidden: true }));
    expect(go).toHaveBeenCalledWith('calendar');
  });

  it('R07: «المتبقي اليوم» and the «الآن» card agree after a mark', () => {
    show();
    const rem = () => Number(screen.getByTestId('card-remaining').querySelector('.day-num')!.textContent);
    const left = rem();
    fireEvent.click(within(screen.getByTestId('now-card')).getByRole('button', { name: 'تمّ ✓' }));
    expect(rem()).toBe(left - 1);
  });

  it('the deck has the 5 day cards, and the dhikr and hadith come from the data files', async () => {
    show();
    for (const id of ['card-remaining', 'card-prayers', 'card-quran', 'card-hadith', 'card-dua']) expect(screen.getByTestId(id)).toBeTruthy();
    expect(screen.getByTestId('card-dua').textContent).toContain(duaOfDay(NOON).t!);
    await waitFor(() => expect(screen.getByTestId('card-hadith').getAttribute('aria-busy')).toBe('false'));
    expect(screen.getByTestId('card-hadith').textContent).toContain('إنما الأعمال بالنيات');
    expect(hadithOfDay([1, 2], NOON)).toBe(3);
  });

  it('MK1.1 (D-S17-1): Home has the tab bar and no pull-out menu; the tiles and tabs open pages', () => {
    const { go } = show();
    const bar = screen.getByRole('navigation', { name: 'الأقسام' });
    expect(within(bar).getAllByRole('button').map((b) => b.textContent)).toEqual(['الرئيسية', 'الورد', 'المسبحة', 'المزيد']);
    expect(within(bar).getByRole('button', { name: 'الرئيسية' }).getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('button', { name: 'القائمة' })).toBeNull();
    const tiles = screen.getByRole('navigation', { name: 'اختصارات' });
    expect(within(tiles).getAllByRole('button').map((b) => b.textContent)).toEqual(['الورد', 'الأذكار', 'المصحف', 'المسبحة', 'الأربعون', 'التقويم']);
    fireEvent.click(within(bar).getByRole('button', { name: 'الورد' }));
    fireEvent.click(within(bar).getByRole('button', { name: 'المزيد' }));
    fireEvent.click(within(tiles).getByRole('button', { name: 'المصحف' }));
    fireEvent.click(within(tiles).getByRole('button', { name: 'الأذكار' }));
    expect(go.mock.calls.map((c) => c[0])).toEqual(['today', 'more', 'quran', 'library']);
  });

  it('S07: the Quran card shows the last reading, the khatma and today’s pages, and opens the reader', () => {
    const store = createStore(memoryBackend());
    saveLast(store, { pg: 294, s: 18, a: 5, n: 'الكهف', t: 1 });
    const { go } = show(NOON, store);
    const card = screen.getByTestId('card-quran');
    expect(card.textContent).toContain('سورة الكهف');
    expect(card.textContent).toContain('الآية 5 · صفحة 294 · الختمة 0% · اليوم 0 من 21 صفحة');
    fireEvent.click(within(card).getByRole('button', { name: /أكمل القراءة/, hidden: true }));
    expect(go).toHaveBeenLastCalledWith('quran');
  });

  it('S08: the hadith card opens today’s hadith, offers the last one opened, and says when today’s is read', async () => {
    const store = createStore(memoryBackend());
    saveRead(store, [1, 2]);
    saveNawawiLast(store, 9);
    const { go } = show(NOON, store);
    const card = screen.getByTestId('card-hadith');
    await waitFor(() => expect(card.getAttribute('aria-busy')).toBe('false'));
    expect(card.textContent).toContain('الحديث 3 من 42 · قرأت 2');
    fireEvent.click(within(card).getByRole('button', { name: /اقرأ الحديث/, hidden: true }));
    fireEvent.click(within(card).getByRole('button', { name: 'تابع: الحديث 9', hidden: true }));
    expect(go.mock.calls.map((c) => c[0])).toEqual(['nawawi:3', 'nawawi:9']);
    cleanup();
    saveNawawiDay(store, NOON, 2);
    show(NOON, store);
    const again = screen.getByTestId('card-hadith');
    expect(again.textContent).toContain('قرأت حديث اليوم ✓');
    expect(again.textContent).toContain('الحديث 2 من 42');
  });

  it('R21: every button has a name', () => {
    show();
    for (const b of screen.getAllByRole('button')) expect((b.getAttribute('aria-label') ?? b.textContent ?? '').trim()).not.toBe('');
  });

  it('R18: one minute timer only, gone when Home closes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOON);
    const store = createStore(memoryBackend());
    const { unmount } = render(<BackProvider browserHistory={false}><Home store={store} onNavigate={() => {}} /></BackProvider>);
    expect(vi.getTimerCount()).toBe(1);
    act(() => { vi.advanceTimersByTime(61000); });
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
