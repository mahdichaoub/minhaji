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
    fireEvent.click(within(card).getByRole('button', { name: 'تمّ بحمد الله' }));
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
    expect(screen.getByTestId('card-prayers').textContent).toContain('1/5 · المسجد 0/5');
  });

  it('S24: v23 prayer rows: done, now, in how long, not logged; each row has its time', () => {
    show();
    const row = (k: string) => screen.getByTestId(`pr-${k}`);
    expect(row('fajr').className).toContain('miss');
    expect(row('fajr').textContent).toContain('لم تُسجَّل');
    expect(row('dhuhr').className).toContain('cur');
    expect(row('dhuhr').textContent).toContain('الوقت الآن');
    expect(row('asr').className).toContain('nx');
    expect(row('asr').textContent).toMatch(/بعد (\d+ س )?\d+ د/);
    expect(row('isha').className).toContain('up');
    const t = prayerTimes(NOON, 'marrakech');
    const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    expect(row('maghrib').textContent).toContain(hm(t.maghrib));
  });

  it('S24: a bell per prayer, as v23 toggleAdh: off for one, the message, and back on', () => {
    const store = createStore(memoryBackend());
    const rem = { adhan: true, ap: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true }, sound: true };
    const onRem = vi.fn();
    render(<BackProvider browserHistory={false}><Home store={store} onNavigate={vi.fn()} now={NOON} rem={rem} onRem={onRem} /></BackProvider>);
    const bell = screen.getByRole('button', { name: 'تنبيه أذان العصر', hidden: true });
    expect(bell.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(bell);
    expect(onRem).toHaveBeenCalledWith({ ...rem, ap: { ...rem.ap, asr: false } });
    expect(screen.getByTestId('celebrate').textContent).toBe('أُوقف تنبيه أذان العصر');
  });

  it('S24: without onRem (tests, gallery) the bells do not show', () => {
    show();
    expect(screen.queryByRole('button', { name: 'تنبيه أذان العصر', hidden: true })).toBeNull();
  });

  it('the prayers card has v23’s «التقويم ‹» button, which opens the calendar (S09)', () => {
    const { go } = show();
    fireEvent.click(screen.getByRole('button', { name: 'التقويم ‹', hidden: true }));
    expect(go).toHaveBeenCalledWith('calendar');
  });

  it('R07: the acts card and the «الآن» card agree, before and after a mark', () => {
    show();
    const card = () => (screen.getByTestId('card-remaining').querySelector('.day-count')!.textContent!.match(/\d+/g) ?? []).map(Number);
    const now = () => (screen.getByTestId('now-card').querySelector('.now-s')!.textContent!.match(/\d+/g) ?? []).map(Number);
    const agree = () => { const [done, all] = card(), [left, total] = now(); expect([all! - done!, all]).toEqual([left, total]); };
    agree();
    const done = card()[0]!;
    fireEvent.click(within(screen.getByTestId('now-card')).getByRole('button', { name: 'تمّ بحمد الله' }));
    expect(card()[0]).toBe(done + 1);
    agree();
  });

  it('D-HOME-3: a tick in the acts card is saved at once and can be taken back', () => {
    const { store } = show();
    const circle = () => within(screen.getByTestId('card-remaining')).getAllByRole('button', { name: /^تمّ: / })[0]!;
    fireEvent.click(circle());
    expect(Object.keys(loadMarks(store, NOON))).toHaveLength(1);
    expect(circle().getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(circle());
    expect(loadMarks(store, NOON)).toEqual({});
  });

  it('D-HOME-3: «تابع القراءة» goes back to the ayah in one tap; with no last reading it does not show', () => {
    show();
    expect(screen.queryByTestId('home-resume')).toBeNull();
    cleanup();
    const store = createStore(memoryBackend());
    saveLast(store, { pg: 12, s: 2, a: 77, n: 'البقرة', t: 1 });
    const { go } = show(NOON, store);
    const row = screen.getByTestId('home-resume');
    expect(row.textContent).toContain('تابع القراءة · صفحة 12');
    expect(row.textContent).toContain('سورة البقرة · الآية 77');
    fireEvent.click(row);
    expect(go).toHaveBeenLastCalledWith('quran:2:77');
    cleanup();
    saveLast(store, { pg: 12, s: 0, a: 0, n: '', t: 1 }); // an old record that knows the page only
    const again = show(NOON, store);
    fireEvent.click(screen.getByTestId('home-resume'));
    expect(again.go).toHaveBeenLastCalledWith('quran:page:12');
  });

  it('Home has the 5 day cards (the acts, then 4 in the deck), and the dhikr and hadith come from the data files', async () => {
    show();
    for (const id of ['card-remaining', 'card-prayers', 'card-quran', 'card-hadith', 'card-dua']) expect(screen.getByTestId(id)).toBeTruthy();
    expect(document.querySelectorAll('.deck-card')).toHaveLength(4);
    expect(screen.getByTestId('card-remaining').closest('.deck-card')).toBeNull();
    expect(screen.getByTestId('card-dua').textContent).toContain(duaOfDay(NOON).t!);
    await waitFor(() => expect(screen.getByTestId('card-hadith').getAttribute('aria-busy')).toBe('false'));
    expect(screen.getByTestId('card-hadith').textContent).toContain('إنما الأعمال بالنيات');
    expect(hadithOfDay([1, 2], NOON)).toBe(3);
  });

  it('MK1.1: Home has the bottom bar and no pull-out menu; the icons and bar open pages', () => {
    const { go } = show();
    const bar = screen.getByRole('navigation', { name: 'الأقسام' });
    expect(within(bar).getAllByRole('button')).toHaveLength(5);
    expect(screen.queryByRole('button', { name: 'القائمة' })).toBeNull();
    fireEvent.click(within(bar).getByRole('button', { name: 'مهامي' }));
    fireEvent.click(screen.getByRole('button', { name: 'المصحف' }));
    expect(go.mock.calls.map((c) => c[0])).toEqual(['today', 'quran']);
  });

  it('S07: the Quran card shows the last reading, the khatma and today’s pages, and opens the reader', () => {
    const store = createStore(memoryBackend());
    saveLast(store, { pg: 294, s: 18, a: 5, n: 'الكهف', t: 1 });
    const { go } = show(NOON, store);
    const card = screen.getByTestId('card-quran');
    expect(card.textContent).toContain('سورة الكهف');
    // S27: v23 line 2863: «↻ تابع» with the surah, ayah and page on top; the line under the title starts at the page.
    expect(card.querySelector('.rsm')!.textContent).toBe('↻ تابع: سورة الكهف · الآية 5 · ص 294');
    expect(card.querySelector('.lr-s')!.textContent).toBe('صفحة 294 · الختمة 0% · اليوم 0 من 21 صفحة');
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
    fireEvent.click(within(card).getByRole('button', { name: 'تابع من الحديث 9', hidden: true }));
    expect(card.querySelector('.rsm')!.textContent).toBe('↻ تابع: الحديث 9');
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
    // the ring's fill waits two frames on show (v23 #nowRing), then only the minute timer stays
    act(() => { vi.advanceTimersByTime(200); });
    expect(vi.getTimerCount()).toBe(1);
    act(() => { vi.advanceTimersByTime(61000); });
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Home as v23 (S27)', () => {
  it('v23 .lsky: the sun by day and the moon after Maghrib, beside the bell; the night sky header', () => {
    show();
    expect(screen.getByTestId('home-sky').querySelector('svg')!.getAttribute('data-sky')).toBe('sun');
    expect(document.querySelector('.home-hero')!.getAttribute('data-sky')).toBe('day');
    cleanup();
    show(new Date(2026, 11, 15, 21, 15));
    expect(screen.getByTestId('home-sky').querySelector('svg')!.getAttribute('data-sky')).toBe('moon');
    expect(document.querySelector('.home-hero')!.classList.contains('is-night')).toBe(true);
  });

  it("Mahdi's pick «Glowing sun and moon» (D-SKY-1): a sun with 12 rays and a shine by day, a crescent and two stars at night", () => {
    show(new Date(2026, 11, 15, 12, 30));
    const sun = screen.getByTestId('home-sky').querySelector('svg')!;
    expect(sun.querySelector('.lsky-ray')!.getAttribute('d')!.match(/M/g)).toHaveLength(12);
    expect(sun.querySelector('.lsky-gold')).not.toBeNull();
    expect(sun.querySelector('.lsky-shine')).not.toBeNull();
    cleanup();
    show(new Date(2026, 11, 15, 21, 15));
    const moon = screen.getByTestId('home-sky').querySelector('svg')!;
    expect(moon.querySelector('.lsky-moon')).not.toBeNull();
    expect(moon.querySelectorAll('.lsky-tw')).toHaveLength(2);
    expect(screen.getByTestId('home-sky').getAttribute('aria-hidden')).toBe('true');
  });

  it('v23 #nowRing and .nxln: the ring has no number, and the next prayer line ends with its adhan time', () => {
    show();
    const card = screen.getByTestId('now-card');
    expect(card.textContent).not.toMatch(/%/);
    const t = prayerTimes(new Date(2026, 11, 15), 'marrakech');
    const hm = `${String(t.asr.getHours()).padStart(2, '0')}:${String(t.asr.getMinutes()).padStart(2, '0')}`;
    expect(screen.getByTestId('next-adhan').textContent).toBe(`الأذان ${hm}`);
    expect(card.querySelector('.now-ring')!.getAttribute('aria-label')).toMatch(/^أنجزت 0 من \d+$/);
  });

  it('v23 nav.qa: 4 filled squares, each with its own two colours', () => {
    show();
    const tiles = Array.from(document.querySelectorAll('.home-icons button'));
    expect(tiles.map((b) => b.textContent)).toEqual(['المصحف', 'الأربعون', 'التسبيح', 'التقويم']);
    for (const b of tiles) expect((b as HTMLElement).style.getPropertyValue('--c1')).not.toBe('');
  });

  it('D-TILES-1: each square shows its own picture; the name under it stays its label', () => {
    show();
    const tiles = Array.from(document.querySelectorAll('.home-icons button'));
    const pics = tiles.map((b) => b.querySelector<HTMLImageElement>('.home-orb img')!);
    expect(new Set(pics.map((p) => p.getAttribute('src'))).size).toBe(4);
    for (const p of pics) { expect(p.getAttribute('alt')).toBe(''); expect(p.getAttribute('aria-hidden')).toBe('true'); }
    expect(screen.getByRole('button', { name: 'المصحف' })).toBe(tiles[0]);
  });

  it('D-HOME-3: 4 cards in the deck, no alerts card of their own; the first alert sits on top of the acts card', () => {
    show(new Date(2026, 11, 15, 21, 15));
    expect(document.querySelectorAll('.deck-card').length).toBe(4);
    expect(screen.queryByTestId('alert-card')).toBeNull();
    const first = screen.getByTestId('card-remaining');
    expect(within(first).getAllByTestId('alert').length).toBeGreaterThan(0);
  });

  it('D-HOME-3: the acts card: «عرض الكل» opens this time, «▶ ابدأ» the guide, a row its act; at most 3 rows', () => {
    const { go } = show();
    const card = screen.getByTestId('card-remaining');
    fireEvent.click(within(card).getByRole('button', { name: 'عرض كل أعمال الظهر' }));
    fireEvent.click(within(card).getByRole('button', { name: 'ابدأ الإرشاد خطوة بخطوة' }));
    expect(go.mock.calls.map((c) => c[0])).toEqual(['today:dhuhr', 'today:guide']);
    const rows = card.querySelectorAll('.rmr');
    expect(rows.length).toBe(3);
    expect(card.querySelector('.rmr.fd')).toBeTruthy();
    go.mockClear();
    fireEvent.click(rows[0]!.querySelector('.rmt')!);
    expect(go.mock.calls[0]![0]).toMatch(/^today:dhuhr:.+/);
  });

  it('D-HOME-3: the earlier times wait in one folded line, and «القائمة» in it opens the whole list', () => {
    const { go } = show();
    const line = screen.getByTestId('home-earlier');
    expect(line.textContent).toBe('أعمال سبقت اليوم، أكملها إن شئت');
    fireEvent.click(within(line).getByRole('button'));
    fireEvent.click(within(line).getByRole('button', { name: 'قائمة ما لم أنجزه اليوم' }));
    expect(go).toHaveBeenLastCalledWith('today:left');
  });

  it('v23 lfadl: the dhikr’s virtue opens its whole text and source in a sheet', () => {
    show();
    const card = screen.getByTestId('card-dua');
    const x = duaOfDay(NOON);
    if (!x.f) return;
    fireEvent.click(card.querySelector('.dcf')!);
    const sheet = screen.getByRole('dialog', { hidden: true });
    expect(sheet.textContent).toContain(x.t!);
  });
});
