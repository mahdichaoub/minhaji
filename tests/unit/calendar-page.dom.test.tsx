// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Calendar } from '../../src/screens/calendar/Calendar';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { saveMarks } from '../../src/storage/day-marks';
import { specialDays } from '../../src/content';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

// Tuesday 15 Dec 2026, 14:30, Marrakech: 5 Rajab 1448 with the default hijri correction (−1).
const TUE = new Date(2026, 11, 15, 14, 30);

function show({ store = createStore(memoryBackend()), now = TUE }: { store?: Store; now?: Date } = {}) {
  const go = vi.fn();
  const back = vi.fn();
  render(
    <BackProvider browserHistory={false}>
      <Calendar store={store} now={now} onNavigate={go} onBack={back} />
    </BackProvider>,
  );
  return { go, back, store };
}
const days = () => screen.getAllByRole('button', { pressed: false }).concat(screen.getAllByRole('button', { pressed: true }))
  .filter((b) => b.classList.contains('cal-d'));
const pressed = () => screen.getAllByRole('button', { pressed: true }).filter((b) => b.classList.contains('cal-d'));

describe('«التقويم وأوقات الصلاة» (S09)', () => {
  it('opens on today: the title, the hijri and Gregorian dates and a 7-day strip with today chosen in the middle', () => {
    show();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('التقويم وأوقات الصلاة');
    expect(screen.getByTestId('cal-hijri').textContent).toContain('رجب');
    expect(screen.getByTestId('cal-greg').textContent).toContain('15');
    expect(days()).toHaveLength(7);
    const on = pressed();
    expect(on).toHaveLength(1);
    expect(on[0]!.getAttribute('aria-label')).toContain('اليوم');
    expect(on[0]!.textContent).toContain('15');
  });

  it('today’s first card: the next prayer, the time left as v23 «N س M د» and the adhan time (R13)', () => {
    show();
    const card = screen.getByTestId('cal-next');
    expect(card.textContent).toContain('الصلاة القادمة: العصر');
    expect(card.textContent).toContain('· بعد');
    expect(screen.getByTestId('cal-left').textContent).toMatch(/^(\d+ س )?\d+ د$/);
    expect(card.textContent).toMatch(/الأذان \d\d:\d\d/);
    expect(card.textContent).toContain('مراكش');
  });

  it('today’s rows show each prayer’s mark and what is left of its tasks, and open «ورد اليوم» at that prayer', () => {
    const store = createStore(memoryBackend());
    saveMarks(store, TUE, { ff: true });
    const { go } = show({ store });
    expect(screen.getByTestId('cal-row-fajr').textContent).toContain('صُلّيت');
    expect(screen.getByTestId('cal-row-dhuhr').textContent).toContain('حان الآن');
    expect(screen.getByTestId('cal-row-sunrise').textContent).toContain('نهاية وقت الفجر');
    expect(screen.getByTestId('cal-row-fajr').textContent).toMatch(/باقي \d+ من \d+ في المهام|تمّت كل المهام/);
    expect(screen.getByTestId('cal-row-nawm').textContent).toContain('—');
    fireEvent.click(screen.getByTestId('cal-row-asr'));
    expect(go).toHaveBeenCalledWith('today:asr');
  });

  it('another day: its special days, the hijri note, times for that day and «العودة إلى اليوم»', () => {
    show();
    // Thursday 24 Dec 2026 = 14 Rajab: a white day and a Thursday. It is in next week's strip.
    fireEvent.click(screen.getByRole('button', { name: 'الأسبوع التالي' }));
    const thu = days().find((b) => b.getAttribute('aria-label')?.includes('24'))!;
    fireEvent.click(thu);
    expect(thu.getAttribute('aria-pressed')).toBe('true');
    const card = screen.getByTestId('cal-day');
    expect(card.textContent).toContain(specialDays.white_days!.t);
    expect(card.textContent).toContain(specialDays.thursday!.t);
    expect(card.textContent).toContain('التاريخ الهجري محسوب');
    expect(screen.queryByTestId('cal-next')).toBeNull();
    expect(screen.getByTestId('cal-row-fajr').tagName).toBe('DIV');
    fireEvent.click(screen.getByRole('button', { name: 'العودة إلى اليوم' }));
    expect(screen.getByTestId('cal-next')).toBeTruthy();
    expect(pressed()[0]!.getAttribute('aria-label')).toContain('اليوم');
  });

  it('a Friday shows «الجمعة» in place of the Dhuhr name, and a dot marks non-weekly special days', () => {
    show();
    const fri = days().find((b) => b.getAttribute('aria-label')?.includes('18'))!;
    fireEvent.click(fri);
    expect(screen.getByTestId('cal-row-dhuhr').textContent).toContain('الجمعة');
    expect(fri.querySelector('.cal-dot')).toBeNull();
  });

  it('a plain day says it has no special day', () => {
    show();
    const wed = days().find((b) => b.getAttribute('aria-label')?.includes('16'))!;
    fireEvent.click(wed);
    expect(screen.getByTestId('cal-day').textContent).toContain('لا مناسبة خاصة');
  });

  it('moving through the weeks and days saves nothing (no new record)', () => {
    const store = createStore(memoryBackend());
    const set = vi.spyOn(store, 'set');
    show({ store });
    fireEvent.click(screen.getByRole('button', { name: 'الأسبوع السابق' }));
    fireEvent.click(days()[0]!);
    fireEvent.click(screen.getByRole('button', { name: 'العودة إلى اليوم' }));
    expect(set).not.toHaveBeenCalled();
  });

  it('the head button opens «الصلاة والتنبيهات» (S10)', () => {
    const { go } = show();
    fireEvent.click(screen.getByRole('button', { name: 'ضبط الأوقات' }));
    expect(go).toHaveBeenCalledWith('programme:salat');
  });
});
