// @vitest-environment jsdom
// D-HOME-DUE-1: «المتبقي اليوم» on Home shows only the times that have come (the current time and the ones before it).
// Mahdi, 19 Dec 2026: at Dhuhr it shows what is missing up to Dhuhr, not the acts of Asr, Maghrib or Isha.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { RemainingCard } from '../../src/screens/home/DayCards';
import { unitsOn, unitDone, type DayMarks } from '../../src/core/today';
import { PERIODS, type PeriodId } from '../../src/core/day';

afterEach(cleanup);

const DAY = new Date(2026, 11, 15);
const units = unitsOn(DAY).filter((u) => !u.plan);

function show(period: PeriodId, marks: DayMarks = {}) {
  render(<RemainingCard units={units} marks={marks} period={period} onGo={vi.fn()} onList={vi.fn()} onGuide={vi.fn()} />);
  return screen.getByTestId('card-remaining');
}

/** Marks every act of the given times done. */
function allDone(times: readonly PeriodId[]): DayMarks {
  const m: DayMarks = {};
  for (const u of units) if (times.includes(u.period)) m[u.id] = u.target > 1 ? u.target : true;
  return m;
}

const shownTimes = (card: HTMLElement) => PERIODS.filter((p) => card.querySelector(`[data-testid="rem-${p}"]`));
const count = (card: HTMLElement) => Number(card.querySelector('.day-num')?.textContent ?? 'NaN');
const leftIn = (times: readonly PeriodId[], marks: DayMarks = {}) =>
  units.filter((u) => times.includes(u.period) && !unitDone(u, marks)).length;

describe('«المتبقي اليوم» shows only the times that have come (D-HOME-DUE-1)', () => {
  it('at Dhuhr: Dhuhr first, then Fajr; no Asr, Maghrib, Isha or night acts', () => {
    const card = show('dhuhr');
    expect(shownTimes(card).sort()).toEqual(['dhuhr', 'fajr'].sort());
    const order = Array.from(card.querySelectorAll('.rm-time')).map((e) => e.getAttribute('data-testid'));
    expect(order).toEqual(['rem-dhuhr', 'rem-fajr']);
    for (const p of ['asr', 'maghrib', 'isha', 'nawm'] as const) expect(card.querySelector(`[data-testid="rem-${p}"]`)).toBeNull();
  });

  it('at Dhuhr the count is what is left of Fajr and Dhuhr only, and equals the sum of the times shown (R07)', () => {
    const card = show('dhuhr');
    expect(count(card)).toBe(leftIn(['fajr', 'dhuhr']));
    const sum = Array.from(card.querySelectorAll('.rmp em')).reduce((a, e) => a + Number(e.textContent), 0);
    expect(sum).toBe(count(card));
  });

  it('at Fajr only Fajr shows', () => {
    expect(shownTimes(show('fajr'))).toEqual(['fajr']);
  });

  it('at Asr: Asr, then Fajr and Dhuhr marked «فات وقته»; nothing after Asr', () => {
    const card = show('asr');
    expect(shownTimes(card).sort()).toEqual(['asr', 'dhuhr', 'fajr'].sort());
    expect(within(card).getByTestId('rem-fajr').querySelector('.rmp')!.textContent).toContain('فات وقته');
    expect(within(card).getByTestId('rem-asr').querySelector('.rmp')!.textContent).toContain('الآن');
  });

  it('at night (after Isha) every time of the day can show', () => {
    expect(shownTimes(show('nawm'))).toEqual([...PERIODS]);
  });

  it('a time fully done does not show; Fajr done at Dhuhr leaves only Dhuhr', () => {
    const card = show('dhuhr', allDone(['fajr']));
    expect(shownTimes(card)).toEqual(['dhuhr']);
    expect(card.textContent).not.toContain('فاتتك أعمال من');
  });

  it('all done up to now but later times still open: a calm line, not «أتممت كل مهام اليوم»; the list and guide stay', () => {
    const card = show('dhuhr', allDone(['fajr', 'dhuhr']));
    expect(shownTimes(card)).toEqual([]);
    expect(card.textContent).not.toContain('أتممت كل مهام اليوم');
    expect(within(card).getByTestId('rem-due-done')).toBeTruthy();
    expect(within(card).getByRole('button', { name: 'قائمة ما لم أنجزه اليوم' })).toBeTruthy();
    expect(within(card).getByRole('button', { name: 'ابدأ الإرشاد خطوة بخطوة' })).toBeTruthy();
    expect(count(card)).toBe(0);
  });

  it('the whole day done still says «أتممت كل مهام اليوم»', () => {
    const card = show('dhuhr', allDone(PERIODS));
    expect(card.textContent).toContain('أتممت كل مهام اليوم');
    expect(within(card).queryByTestId('rem-due-done')).toBeNull();
  });

  it('the «فاتتك أعمال من» line names only times before now', () => {
    const card = show('asr');
    const line = within(card).getAllByTestId('alert').map((a) => a.textContent).find((t) => t?.includes('فاتتك')) ?? '';
    expect(line).not.toMatch(/المغرب|العشاء/);
  });
});
