// @vitest-environment jsdom
// D-HOME-DUE-1: Home shows only the times that have come. Mahdi, 19 Dec 2026: at Dhuhr it shows what is missing up to
// Dhuhr, not the acts of Asr, Maghrib or Isha. D-HOME-3 (his pick, 23 Dec 2026) splits that in two: the card holds the
// time now, 3 acts at a time, and the earlier times wait in one quiet folded line under it.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { EarlierActs, RemainingCard } from '../../src/screens/home/DayCards';
import { unitsOn, unitDone, type DayMarks } from '../../src/core/today';
import { PERIODS, type PeriodId } from '../../src/core/day';

afterEach(cleanup);

const DAY = new Date(2026, 11, 15);
const units = unitsOn(DAY).filter((u) => !u.plan);

function show(period: PeriodId, marks: DayMarks = {}) {
  const go = vi.fn(), tick = vi.fn(), list = vi.fn(), guide = vi.fn();
  render(
    <>
      <RemainingCard units={units} marks={marks} period={period} onGo={go} onGuide={guide} onTick={tick} />
      <EarlierActs units={units} marks={marks} period={period} onGo={go} onList={list} />
    </>,
  );
  return { card: screen.getByTestId('card-remaining'), go, tick, list, guide };
}

/** Marks every act of the given times done. */
function allDone(times: readonly PeriodId[]): DayMarks {
  const m: DayMarks = {};
  for (const u of units) if (times.includes(u.period)) m[u.id] = u.target > 1 ? u.target : true;
  return m;
}

const earlier = () => screen.queryByTestId('home-earlier');
const unfold = () => fireEvent.click(within(earlier()!).getByRole('button', { expanded: false }));
const shownTimes = () => PERIODS.filter((p) => screen.queryByTestId(`rem-${p}`));
const numbers = (el: Element | null | undefined) => (el?.textContent?.match(/\d+/g) ?? []).map(Number);
const of = (p: PeriodId) => units.filter((u) => u.period === p);

describe('Home shows only the times that have come (D-HOME-DUE-1, D-HOME-3)', () => {
  it('at Dhuhr the card is Dhuhr\'s alone; Fajr waits folded; no Asr, Maghrib, Isha or night acts', () => {
    const { card } = show('dhuhr');
    expect(within(card).getByRole('heading', { level: 2 }).textContent).toBe('أعمال الظهر');
    expect(shownTimes()).toEqual([]);
    unfold();
    expect(shownTimes()).toEqual(['fajr']);
  });

  it('the card counts this time only, «done من all», and the folded line counts what is left of each earlier time (R07)', () => {
    const marks = { [of('dhuhr')[0]!.id]: true, [of('fajr')[0]!.id]: true } as DayMarks;
    const { card } = show('dhuhr', marks);
    expect(numbers(card.querySelector('.day-count'))).toEqual([1, of('dhuhr').length]);
    expect(card.querySelector('[role="progressbar"]')!.getAttribute('aria-valuenow')).toBe('1');
    unfold();
    expect(numbers(screen.getByTestId('rem-fajr'))).toEqual([of('fajr').filter((u) => !unitDone(u, marks)).length]);
  });

  it('at Fajr nothing came before: no folded line', () => {
    show('fajr');
    expect(earlier()).toBeNull();
  });

  it('at Asr: Fajr and Dhuhr in the fold, in the order of the day, with no «فات وقته»; nothing after Asr', () => {
    const { go } = show('asr');
    unfold();
    expect(shownTimes()).toEqual(['fajr', 'dhuhr']);
    expect(document.body.textContent).not.toContain('فات وقته');
    expect(document.body.textContent).not.toContain('فاتتك');
    fireEvent.click(screen.getByTestId('rem-dhuhr'));
    expect(go).toHaveBeenCalledWith('today:dhuhr');
  });

  it('at night (after Isha) every earlier time of the day can show', () => {
    show('nawm');
    unfold();
    expect(shownTimes()).toEqual(PERIODS.filter((p) => p !== 'nawm'));
  });

  it('the fold opens and closes, and its last button opens the whole list of the day', () => {
    const { list } = show('dhuhr');
    unfold();
    fireEvent.click(screen.getByRole('button', { name: 'قائمة ما لم أنجزه اليوم' }));
    expect(list).toHaveBeenCalledTimes(1);
    fireEvent.click(within(earlier()!).getByRole('button', { expanded: true }));
    expect(shownTimes()).toEqual([]);
  });

  it('an earlier time fully done does not show; with none left the line goes', () => {
    show('asr', allDone(['fajr']));
    unfold();
    expect(shownTimes()).toEqual(['dhuhr']);
    cleanup();
    show('dhuhr', allDone(['fajr']));
    expect(earlier()).toBeNull();
  });

  it('all done up to now but later times still open: a calm line, not «أتممت كل مهام اليوم»; the way to all and the guide stay', () => {
    const { card } = show('dhuhr', allDone(['fajr', 'dhuhr']));
    expect(card.querySelectorAll('.rmr')).toHaveLength(0);
    expect(card.textContent).not.toContain('أتممت كل مهام اليوم');
    expect(within(card).getByTestId('rem-due-done')).toBeTruthy();
    expect(within(card).getByRole('button', { name: 'عرض كل أعمال الظهر' })).toBeTruthy();
    expect(within(card).getByRole('button', { name: 'ابدأ الإرشاد خطوة بخطوة' })).toBeTruthy();
  });

  it('this time done with an earlier one still open: it says this time is done, never that nothing is left', () => {
    const { card } = show('dhuhr', allDone(['dhuhr']));
    expect(within(card).getByTestId('rem-now-done').textContent).toContain('أتممت أعمال الظهر');
    expect(within(card).queryByTestId('rem-due-done')).toBeNull();
    expect(earlier()).toBeTruthy();
  });

  it('the whole day done still says «أتممت كل مهام اليوم»', () => {
    const { card } = show('dhuhr', allDone(PERIODS));
    expect(card.textContent).toContain('أتممت كل مهام اليوم');
    expect(within(card).queryByTestId('rem-due-done')).toBeNull();
    expect(earlier()).toBeNull();
  });
});

describe('the 3 acts of the card (D-HOME-3)', () => {
  it('shows the first 3 open acts; the name opens the act, the circle ticks a simple act', () => {
    const { card, go, tick } = show('dhuhr');
    const rows = card.querySelectorAll('.rmr');
    expect(rows).toHaveLength(3);
    const first = of('dhuhr')[0]!;
    fireEvent.click(within(card).getByRole('button', { name: first.title }));
    expect(go).toHaveBeenCalledWith(`today:dhuhr:${first.id}`);
    fireEvent.click(within(card).getByRole('button', { name: `تمّ: ${first.title}` }));
    expect(tick).toHaveBeenCalledTimes(1);
    expect(tick.mock.calls[0]![0].id).toBe(first.id);
  });

  it('a list or a counted act has no tick (it is not done in one tap): the whole row opens it', () => {
    const lone = allDone([]);
    const list = of('dhuhr').find((u) => u.parentId)!;
    for (const u of of('dhuhr')) if (u.parentId !== list.parentId) lone[u.id] = u.target > 1 ? u.target : true;
    const { card, go } = show('dhuhr', lone);
    expect(card.querySelectorAll('.rmr')).toHaveLength(1);
    expect(card.querySelector('.rmk')).toBeNull();
    fireEvent.click(card.querySelector('.rmr button')!);
    expect(go.mock.calls[0]![0]).toBe(`today:dhuhr:${list.id}`);
  });

  it('a tick made here stays in its place, marked, so a wrong tap can be taken back', () => {
    const first = of('dhuhr')[0]!;
    const props = { units, period: 'dhuhr' as const, onGo: vi.fn(), onGuide: vi.fn(), onTick: vi.fn() };
    const { rerender } = render(<RemainingCard {...props} marks={{}} />);
    fireEvent.click(screen.getByRole('button', { name: `تمّ: ${first.title}` }));
    rerender(<RemainingCard {...props} marks={{ [first.id]: true }} />);
    const circle = screen.getByRole('button', { name: `تمّ: ${first.title}` });
    expect(circle.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(circle);
    expect(props.onTick).toHaveBeenCalledTimes(2);
  });
});
