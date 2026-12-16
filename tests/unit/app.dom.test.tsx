// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { prayerTimes } from '../../src/core/prayer-times';
import { App, parsePage } from '../../src/App';
import { memoryBackend } from '../../src/storage/store';

afterEach(cleanup);

describe('App', () => {
  it('opens on Home (S04)', () => {
    render(<App backend={memoryBackend()} />);
    expect(screen.getByTestId('home')).toBeTruthy();
    expect(screen.getByText('السلام عليكم ورحمة الله')).toBeTruthy();
  });

  it('opens «تقدّمي» from the menu (S11)', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'تقدّمي' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('تقدّمي');
    expect(screen.getByRole('button', { name: 'القائمة' })).toBeTruthy();
    expect(screen.getByTestId('progress')).toBeTruthy();
  });

  it('opens «المكتبة» and «برنامجي» from the menu (S10)', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'المكتبة' }));
    expect(screen.getByTestId('library')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'القائمة' }));
    fireEvent.click(screen.getByRole('button', { name: 'برنامجي' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('برنامجي');
    expect(screen.getByTestId('programme')).toBeTruthy();
  });


  it('opens «التقويم وأوقات الصلاة» from the Home prayers card (S09)', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'التقويم ‹', hidden: true }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('التقويم وأوقات الصلاة');
    expect(screen.getByTestId('calendar')).toBeTruthy();
  });

  it('opens «عدّاد التسبيح» from Home (S06)', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'التسبيح' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('عدّاد التسبيح');
    expect(screen.getByTestId('tasbih')).toBeTruthy();
  });

  it('opens «المصحف» from Home, and a Quran link opens its surah (S07)', async () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'المصحف' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('المصحف');
    expect(await screen.findByTestId('quran-index')).toBeTruthy();
    expect(parsePage('quran:18:1')).toEqual({ id: 'quran', at: { s: 18, a: 1 } });
    expect(parsePage('quran:200:1')).toEqual({ id: 'quran' });
  });

  it('opens «الأربعون النووية» from Home, and «nawawi:<n>» opens one hadith (S08)', async () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'الأربعون' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('الأربعون النووية');
    expect(await screen.findByTestId('nawawi-index')).toBeTruthy();
    expect(parsePage('nawawi:7')).toEqual({ id: 'nawawi', hadith: 7 });
    expect(parsePage('nawawi:43')).toEqual({ id: 'nawawi' });
    expect(parsePage('nawawi')).toEqual({ id: 'nawawi' });
  });
});

describe('the look changes by itself at Maghrib and at Fajr (Mahdi, 16 Dec 2026)', () => {
  const look = () => document.documentElement.dataset.look;
  const sky = () => screen.getByTestId('home-sky').querySelector('svg')!.getAttribute('data-sky');
  afterEach(() => vi.useRealTimers());

  it('an open app turns to night at Maghrib and back to day at Fajr, with no tap', () => {
    const day = new Date(2026, 11, 16, 12, 0);
    const t = prayerTimes(day, 'marrakech');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(new Date(t.maghrib.getTime() - 60000));
    render(<App backend={memoryBackend()} />);
    expect(look()).toBe('light');
    expect(sky()).toBe('sun');
    act(() => { vi.advanceTimersByTime(2 * 60000); });
    expect(look()).toBe('night');
    expect(sky()).toBe('moon');
    // the next morning: still night just before Fajr, day from Fajr (not from sunrise)
    const next = prayerTimes(new Date(2026, 11, 17, 12, 0), 'marrakech');
    act(() => { vi.advanceTimersByTime(next.fajr.getTime() - 60000 - Date.now()); });
    expect(look()).toBe('night');
    act(() => { vi.advanceTimersByTime(2 * 60000); });
    expect(look()).toBe('light');
    expect(sky()).toBe('sun');
    expect(Date.now()).toBeLessThan(next.sunrise.getTime());
  });

  it('a phone that slept past Maghrib shows the night look as soon as the app is seen again', () => {
    const t = prayerTimes(new Date(2026, 11, 16, 12, 0), 'marrakech');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(new Date(t.maghrib.getTime() - 3600000));
    render(<App backend={memoryBackend()} />);
    expect(look()).toBe('light');
    // the timers stood still while the phone slept; only the clock moved on
    vi.setSystemTime(new Date(t.maghrib.getTime() + 600000));
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(look()).toBe('night');
  });

  it('a phone in dark mode still shows the day look at midday (Mahdi\'s picture, 16 Dec 2026 12:04)', () => {
    const was = window.matchMedia;
    window.matchMedia = ((q: string) => ({ matches: q.includes('dark'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as unknown as typeof window.matchMedia;
    try {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
      vi.setSystemTime(new Date(2026, 11, 16, 12, 4));
      render(<App backend={memoryBackend()} />);
      expect(look()).toBe('light');
      expect(sky()).toBe('sun');
    } finally { window.matchMedia = was; }
  });
});
