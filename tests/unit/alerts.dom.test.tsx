// @vitest-environment jsdom
// S12: the alerts on screen: the bell and its sheet, the card on Home and «تقدّمي», and the pop-up message.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Home } from '../../src/screens/home/Home';
import { Progress } from '../../src/screens/progress/Progress';
import { AlertToast } from '../../src/screens/alerts/AlertToast';
import { DEFAULT_SETTINGS, saveSettings } from '../../src/storage/programme';
import { DEFAULT_ADHAN } from '../../src/core/adhan';
import { BackProvider } from '../../src/ui';
import { periods } from '../../src/content';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { saveMarks } from '../../src/storage/day-marks';
import { prayerTimes } from '../../src/core/prayer-times';
import { addDays } from '../../src/core/time';

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });

// Tuesday 15 Dec 2026, Marrakech.
const DAY = new Date(2026, 11, 15);
const T = prayerTimes(DAY, 'marrakech');
const plus = (d: Date, min: number) => new Date(d.getTime() + min * 60000);
const all5 = { ff: true, zf: true, af: true, mf: true, if: true } as const;

/** Two full days, then yesterday with only Fajr marked. */
function missedYesterday(): Store {
  const store = createStore(memoryBackend());
  saveMarks(store, addDays(DAY, -2), { ...all5 });
  saveMarks(store, addDays(DAY, -1), { ff: true });
  return store;
}

const wrap = (el: React.ReactElement) => render(<BackProvider browserHistory={false}>{el}</BackProvider>);

describe('alerts on Home (S12)', () => {
  it('with Fajr marked and no past days, the bell has nothing to show and there is no alert card', () => {
    const store = createStore(memoryBackend());
    saveMarks(store, DAY, { ff: true });
    wrap(<Home store={store} now={plus(T.dhuhr, 5)} onNavigate={vi.fn()} />);
    const bell = screen.getByTestId('alert-bell');
    expect(bell.getAttribute('aria-label')).toBe('التنبيهات');
    expect(screen.queryByTestId('alert-card')).toBeNull();
    fireEvent.click(bell);
    expect(screen.getByText('لا تنبيهات الآن، ثبّتك الله 🤍')).toBeTruthy();
  });

  it('S27 (v23 remBox): missed prayers yesterday show on top of the first card, and in the bell', () => {
    const store = missedYesterday();
    saveMarks(store, DAY, { ff: true });
    wrap(<Home store={store} now={plus(T.dhuhr, 5)} onNavigate={vi.fn()} />);
    const cards = Array.from(document.querySelectorAll('.deck-card'));
    expect(cards.length).toBe(4); // D-HOME-3: the acts card stands alone above the deck
    expect(screen.getByTestId('card-remaining').contains(screen.getByTestId('rem-alerts'))).toBe(true);
    expect(within(screen.getByTestId('card-remaining')).getAllByTestId('alert')).toHaveLength(1); // the first one; the bell has them all
    const card = screen.getByTestId('rem-alerts');
    expect(card.textContent).toContain('لم تُسجَّل أمس');
    expect(card.textContent).toContain('صلاة الظهر');
    expect(screen.getByTestId('alert-bell').getAttribute('aria-label')).toMatch(/^التنبيهات: [1-9]/);
  });

  it('a prayer not marked an hour after its adhan offers «سجّلها الآن», which opens it', () => {
    const store = createStore(memoryBackend());
    saveMarks(store, DAY, { ff: true });
    const go = vi.fn();
    wrap(<Home store={store} now={plus(T.dhuhr, 70)} onNavigate={go} />);
    fireEvent.click(screen.getByTestId('alert-bell'));
    const row = screen.getAllByTestId('alert').find((r) => r.textContent!.includes('لم تسجّل صلاة الظهر'))!;
    expect(row).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'سجّلها الآن' }).at(-1)!);
    expect(go).toHaveBeenCalledWith('today:dhuhr');
  });

  it('marking the prayer that cleared the alert keeps the prayers card on show; v23 «افتحها» opens the prayer', () => {
    const store = createStore(memoryBackend());
    const go = vi.fn();
    wrap(<Home store={store} now={plus(T.dhuhr, 5)} onNavigate={go} />);
    const alerts = screen.getByTestId('rem-alerts');
    expect(alerts.textContent).toContain('صلاة الفجر');
    fireEvent.click(within(alerts).getAllByRole('button', { name: 'افتحها', hidden: true })[0]!);
    expect(go).toHaveBeenCalledWith('today:fajr');
    const current = () => document.querySelector('.deck-card.is-current')!;
    expect(current().querySelector('[data-testid="card-prayers"]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'صلاة الفجر، اضغط إذا صلّيتها' }));
    expect(screen.queryByText(/لم تسجّل صلاة الفجر/)).toBeNull();
    expect(current().querySelector('[data-testid="card-prayers"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'صلاة الفجر، تمّت' }).getAttribute('aria-pressed')).toBe('true');
  });
});

describe('alerts on «تقدّمي» (S12)', () => {
  it('keeps the faith score first and puts the alert card second', () => {
    const store = missedYesterday();
    wrap(<Progress store={store} now={plus(T.dhuhr, 5)} onNavigate={vi.fn()} onBack={vi.fn()} />);
    const cards = Array.from(document.querySelectorAll('.deck-card'));
    expect(cards[0]!.querySelector('[data-testid="pr-score"]')).toBeTruthy();
    expect(cards[1]!.querySelector('[data-testid="alert-card"]')).toBeTruthy();
  });
});

describe('the pop-up message (S12)', () => {
  it('shows at the adhan with the time, and «حسناً» closes it', () => {
    const at = plus(T.asr, 1);
    wrap(<AlertToast store={createStore(memoryBackend())} city="marrakech" offsets={{}} hijriOffset={0}
      schedule={periods} now={at} since={plus(T.asr, -1).getTime()} />);
    const toast = screen.getByTestId('alert-toast');
    expect(toast.textContent).toContain('حان الآن أذان العصر');
    fireEvent.click(screen.getByRole('button', { name: 'حسناً' }));
    expect(screen.queryByTestId('alert-toast')).toBeNull();
  });

  it('S24: no pop-up at the adhan of a prayer whose bell is off (v23 evToday), but the others still come', () => {
    const store = createStore(memoryBackend());
    saveSettings(store, { ...DEFAULT_SETTINGS, rem: { ...DEFAULT_ADHAN, ap: { ...DEFAULT_ADHAN.ap, asr: false } } });
    wrap(<AlertToast store={store} city="marrakech" offsets={{}} hijriOffset={0}
      schedule={periods} now={plus(T.asr, 1)} since={plus(T.asr, -1).getTime()} />);
    expect(screen.queryByTestId('alert-toast')).toBeNull();
    cleanup();
    wrap(<AlertToast store={store} city="marrakech" offsets={{}} hijriOffset={0}
      schedule={periods} now={plus(T.maghrib, 1)} since={plus(T.maghrib, -1).getTime()} />);
    expect(screen.getByTestId('alert-toast').textContent).toContain('أذان المغرب');
  });

  it('stays quiet when nothing is due', () => {
    const at = plus(T.asr, 40);
    wrap(<AlertToast store={createStore(memoryBackend())} city="marrakech" offsets={{}} hijriOffset={0}
      schedule={periods} now={at} since={plus(T.asr, 30).getTime()} />);
    expect(screen.queryByTestId('alert-toast')).toBeNull();
  });

  it('hides by itself after 20 seconds', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const at = plus(T.maghrib, 1);
    wrap(<AlertToast store={createStore(memoryBackend())} city="marrakech" offsets={{}} hijriOffset={0}
      schedule={periods} now={at} since={plus(T.maghrib, -1).getTime()} />);
    expect(screen.getByTestId('alert-toast')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(20001); });
    expect(screen.queryByTestId('alert-toast')).toBeNull();
  });
});
