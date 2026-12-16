// @vitest-environment jsdom
// «برنامج الوقت» (S30): under each time's acts, today's page shows that time's blocks of the minute plan as a timeline
// (v23 renderVList 1747 + tlHTML 607–630, «رتّب البرنامج» 3101). A tick marks a block; the time's list stays its own.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { periods } from '../../src/content';
import { buildPlan, canTick, DEFAULT_PLAN, planRowsOf, planSchedule } from '../../src/core/plan';
import { dayAndPeriod } from '../../src/core/day';
import { Today } from '../../src/screens/today/Today';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend } from '../../src/storage/store';
import { loadMarks } from '../../src/storage/day-marks';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const WED = new Date(2026, 11, 16, 14, 30);

function show() {
  const { day, times, period } = dayAndPeriod(WED, 'marrakech');
  const plan = buildPlan(day, times, DEFAULT_PLAN);
  const store = createStore(memoryBackend());
  const go = vi.fn();
  render(
    <BackProvider browserHistory={false}>
      <Today store={store} now={WED} schedule={planSchedule(periods, plan, day)} plan={plan} onNavigate={go} onBack={vi.fn()} />
    </BackProvider>,
  );
  return { store, go, plan, day, period };
}

describe('«برنامج الوقت» on today\'s page', () => {
  it('shows the time\'s plan blocks under its acts, and «رتّب البرنامج» opens «وقتي»', () => {
    const { go, plan, period } = show();
    const box = screen.getAllByTestId('plan-box')[0]!;
    expect(box.querySelector('h3')!.textContent).toContain('برنامج الوقت');
    expect(box.querySelectorAll('.tlb')).toHaveLength(planRowsOf(plan, period).length);
    fireEvent.click(within(box).getByRole('button', { name: 'رتّب البرنامج' }));
    expect(go).toHaveBeenCalledWith('programme:time');
  });

  it('a tick marks a block and saves it, and plan blocks are not rows of the time\'s list', () => {
    const { store, plan, day, period } = show();
    const box = screen.getAllByTestId('plan-box')[0]!;
    const b = planRowsOf(plan, period).find((x) => canTick(x));
    expect(b, 'a part of the plan at this time').toBeTruthy();
    if (!b) return;
    const ck = within(box).getByRole('checkbox', { name: b.t });
    fireEvent.click(ck);
    expect(loadMarks(store, day)[b.id]).toBe(true);
    expect(within(box).getByRole('checkbox', { name: b.t }).getAttribute('aria-checked')).toBe('true');
    expect(document.querySelector(`.tk-row[data-row="${b.id}"], li[data-row="${b.id}"]`)).toBeNull();
  });
});
