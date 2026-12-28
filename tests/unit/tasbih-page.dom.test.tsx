// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Tasbih } from '../../src/screens/tasbih/Tasbih';
import { BackProvider, installTapEffects } from '../../src/ui';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { loadTasbihDay, loadTasbihOptions, saveTasbihDay, saveTasbihOptions } from '../../src/storage/tasbih';
import { addPhrase, emptyTasbihDay, hourDhikrOf } from '../../src/core/tasbih';
import { adhkarLists } from '../../src/content';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

// Tuesday 15 Dec 2026 in Marrakech. 14:30 is hour 8 after Fajr; 12:40 is inside the Dhuhr block.
const TUE = new Date(2026, 11, 15, 14, 30);
const IN_PRAYER = new Date(2026, 11, 15, 12, 40);
const P = adhkarLists.tasbih;

function show({ now = TUE, store = createStore(memoryBackend()), hour = false }: { now?: Date; store?: Store; hour?: boolean } = {}) {
  const go = vi.fn();
  const back = vi.fn();
  render(
    <BackProvider browserHistory={false}>
      <Tasbih store={store} now={now} hour={hour} onNavigate={go} onBack={back} />
    </BackProvider>,
  );
  return { go, back, store };
}
const orb = () => screen.getByTestId('tb-orb');
const count = () => screen.getByTestId('tb-count').textContent;
const tapN = (n: number) => { for (let i = 0; i < n; i++) fireEvent.click(orb()); };

describe('«عدّاد التسبيح» (S06, v23 layout in S20)', () => {
  it('opens on «سبحان الله», range 100, goal 1000, with the page title, the stopwatch and the stats button', () => {
    const { go } = show();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('عدّاد التسبيح');
    expect(count()).toBe('000');
    expect(screen.getByTestId('tb-say').textContent).toBe(P[0]);
    expect(screen.getByTestId('tb-time').textContent).toBe('00:00:00');
    expect(orb().getAttribute('aria-label')).toBe(`${P[0]}: 0 من 100، اضغط مع كل ذكر`);
    expect(screen.getByTestId('tb-goal').textContent).toContain('هدف اليوم: 0 من 1000');
    fireEvent.click(screen.getByRole('button', { name: 'الإحصاءات' }));
    expect(go).toHaveBeenCalledWith('progress');
  });

  it('counts every tap, however fast, and saves each one at once (R03)', () => {
    const { store } = show();
    tapN(50);
    expect(count()).toBe('050');
    expect(loadTasbihDay(store, TUE).tsb).toEqual({ 0: 50 });
    expect(screen.getByTestId('tb-total').textContent).toBe(`«${P[0]}» اليوم: 50 · كل الأيام: 50`);
  });

  it('finishes a set: back to 0, the set number goes up, a short message', () => {
    const store = createStore(memoryBackend());
    saveTasbihOptions(store, { phrase: 0, range: 33, vibrate: true, goal: 1000 });
    show({ store });
    tapN(33);
    expect(count()).toBe('000');
    expect(screen.getByTestId('tb-set').textContent).toBe('2');
    expect(screen.getByRole('status').textContent).toBe(`أتممت 33 من «${P[0]}»، تقبّل الله منك`);
  });

  it('vibrates on each tap and longer at the end of a set, only while the switch is on', () => {
    const vib = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vib, configurable: true });
    const store = createStore(memoryBackend());
    saveTasbihOptions(store, { phrase: 0, range: 33, vibrate: true, goal: 1000 });
    show({ store });
    tapN(33);
    expect(vib).toHaveBeenCalledTimes(33);
    expect(vib).toHaveBeenLastCalledWith([60, 80, 60]);
    const sw = screen.getByRole('button', { name: 'الاهتزاز' });
    expect(sw.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(sw);
    expect(sw.getAttribute('aria-pressed')).toBe('false');
    tapN(3);
    expect(vib).toHaveBeenCalledTimes(33);
    expect(loadTasbihOptions(store, P.length).vibrate).toBe(false);
  });

  it('reset starts the set from zero without losing the day’s count', () => {
    const { store } = show();
    tapN(7);
    fireEvent.click(screen.getByRole('button', { name: 'ابدأ العدّ من الصفر' }));
    expect(count()).toBe('000');
    expect(loadTasbihDay(store, TUE).tsb[0]).toBe(7);
    expect(screen.getByTestId('tb-goal').textContent).toContain('هدف اليوم: 7 من 1000');
    tapN(2);
    expect(count()).toBe('002');
  });

  it('range and goal buttons go round their values and are saved', () => {
    const { store } = show();
    const range = () => screen.getByRole('button', { name: /^المدى \d+، اضغط للتغيير$/ });
    fireEvent.click(range());
    expect(range().getAttribute('aria-label')).toBe('المدى 1000، اضغط للتغيير');
    fireEvent.click(range());
    expect(range().getAttribute('aria-label')).toBe('المدى 33، اضغط للتغيير');
    const goal = () => screen.getByRole('button', { name: /^هدف اليوم \d+، اضغط للتغيير$/ });
    fireEvent.click(goal());
    expect(goal().getAttribute('aria-label')).toBe('هدف اليوم 3000، اضغط للتغيير');
    expect(screen.getByRole('status').textContent).toBe('هدف التسبيح اليومي: 3000');
    expect(loadTasbihOptions(store, P.length)).toMatchObject({ range: 33, goal: 3000 });
  });

  it('says when the day’s goal is reached and marks today in the week', () => {
    const store = createStore(memoryBackend());
    saveTasbihOptions(store, { phrase: 0, range: 33, vibrate: false, goal: 100 });
    show({ store });
    tapN(100);
    expect(screen.getByRole('status').textContent).toBe('بلغت هدف اليوم: 100 ذكر، تقبّل الله منك 🤍');
    const week = screen.getByTestId('tb-week');
    const days = week.querySelectorAll('li');
    expect(days).toHaveLength(7);
    expect(days[6]!.className).toContain('is-today');
    expect(days[6]!.className).toContain('is-met');
    expect(week.textContent).toContain('أيام متتالية بلغت فيها هدفك: 1');
  });

  it('counts the other days in «كل الأيام» and the week', () => {
    const store = createStore(memoryBackend());
    let d = emptyTasbihDay();
    for (let i = 0; i < 1000; i++) d = addPhrase(d, 0);
    saveTasbihDay(store, new Date(2026, 11, 14, 12), d);
    show({ store });
    tapN(1);
    expect(screen.getByTestId('tb-total').textContent).toBe(`«${P[0]}» اليوم: 1 · كل الأيام: 1001`);
    expect(screen.getByTestId('tb-week').querySelectorAll('li')[5]!.className).toContain('is-met');
  });

  it('the phrase chips show the hour dhikr first, then the 8 phrases; a pick is kept', () => {
    const { store } = show();
    const chips = screen.getByRole('group', { name: 'اختر الذكر' });
    const btns = within(chips).getAllByRole('button');
    expect(btns).toHaveLength(9);
    expect(btns[0]!.textContent).toContain('ذكر الساعة');
    fireEvent.click(btns[3]!);
    expect(orb().getAttribute('aria-label')).toBe(`${P[2]}: 0 من 100، اضغط مع كل ذكر`);
    expect(loadTasbihOptions(store, P.length).phrase).toBe(2);
  });

  it('hour mode counts the hour dhikr of this hour to 100 (from «ورد اليوم»)', () => {
    const { store } = show({ hour: true });
    const z = hourDhikrOf(8, adhkarLists.hour_dhikr)!;
    const hourChip = within(screen.getByRole('group', { name: 'اختر الذكر' })).getAllByRole('button')[0]!;
    expect(hourChip.textContent).toContain('ذكر الساعة');
    expect(hourChip.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('tb-say').textContent).toBe(z.t);
    expect(orb().getAttribute('aria-label')).toBe(`${z.t}: 0 من 100، اضغط مع كل ذكر`);
    tapN(100);
    expect(screen.getByRole('status').textContent).toBe('أتممت 100 من ذكر هذه الساعة، تقبّل الله منك');
    const rec = loadTasbihDay(store, TUE);
    expect(rec.hzs).toEqual({ 8: 100 });
    expect(rec.hz).toBe(100);
    expect(screen.getByTestId('tb-total').textContent).toBe('ذكر هذه الساعة: 100 من 100 · ذكر الساعات اليوم: 100');
  });

  it('during a prayer there is no hour dhikr: hour mode falls back to the phrase', () => {
    show({ now: IN_PRAYER, hour: true });
    expect(orb().getAttribute('aria-label')).toBe(`${P[0]}: 0 من 100، اضغط مع كل ذكر`);
    const chips = screen.getByRole('group', { name: 'اختر الذكر' });
    expect(within(chips).queryByText(/ذكر الساعة/)).toBeNull();
    expect(within(chips).getAllByRole('button')).toHaveLength(P.length);
  });
});

describe('one press, one pulse (Mahdi, 16 Dec 2026: the button sparkled twice)', () => {
  it('the Press button gets only its own pulse, never the general tap bounce (v23 line 2622 leaves .tsorb out)', () => {
    installTapEffects();
    show();
    const stats = screen.getByRole('button', { name: 'الإحصاءات' });
    fireEvent.pointerDown(stats);
    expect(stats.classList.contains('tapfx')).toBe(true); // other buttons still bounce
    fireEvent.pointerDown(orb());
    expect(orb().classList.contains('tapfx')).toBe(false);
    fireEvent.click(orb());
    expect(orb().classList.contains('is-pulse')).toBe(true);
  });

  it('another animation ending on the button does not cut the pulse short', () => {
    show();
    fireEvent.click(orb());
    // jsdom has no AnimationEvent, so React listens for the webkit name there; a real phone sends animationend.
    const end = (name: string) => {
      const ev = new Event(typeof AnimationEvent === 'undefined' ? 'webkitAnimationEnd' : 'animationend', { bubbles: true });
      Object.defineProperty(ev, 'animationName', { value: name });
      fireEvent(orb(), ev);
    };
    end('tapfx');
    expect(orb().classList.contains('is-pulse')).toBe(true);
    end('tb-pulse');
    expect(orb().classList.contains('is-pulse')).toBe(false);
  });
});

// D-HOUR-HOLD-1 (Mahdi, 28 Dec 2026: at its time, the hour dhikr «pushes you to another dhikr»)
describe('the hour dhikr stays the one you came for', () => {
  const HZ = adhkarLists.hour_dhikr;
  const at = (h: number, m: number) => new Date(2026, 11, 15, h, m);
  const say = () => screen.getByTestId('tb-say').textContent;
  const chip = () => within(screen.getByTestId('tb-chips')).getAllByRole('button')[0]!;
  function page(now: Date, hour: boolean | number, store = createStore(memoryBackend())) {
    const el = (n: Date) => (
      <BackProvider browserHistory={false}>
        <Tasbih store={store} now={n} hour={hour} onNavigate={() => {}} onBack={() => {}} />
      </BackProvider>
    );
    const r = render(el(now));
    return { store, later: (n: Date) => r.rerender(el(n)) };
  }

  it('an alert opened after its hour still shows its own dhikr, and counts for its own hour', () => {
    const { store } = page(at(14, 30), 7); // hour 8 runs now
    expect(say()).toBe(hourDhikrOf(7, HZ)!.t);
    tapN(3);
    expect(loadTasbihDay(store, TUE).hzs).toEqual({ 7: 3 });
  });

  it('an alert opened inside a prayer\'s time shows its own dhikr, not a tasbih phrase', () => {
    page(IN_PRAYER, 5);
    expect(say()).toBe(hourDhikrOf(5, HZ)!.t);
  });

  it('an alert left from another day (its hour has not come today) opens on the hour now', () => {
    page(at(14, 30), 15);
    expect(say()).toBe(hourDhikrOf(8, HZ)!.t);
  });

  it('a new hour does not change the dhikr while it is being counted; the chip goes to the new one', () => {
    const { store, later } = page(at(14, 30), true);
    tapN(40);
    later(at(16, 0)); // two hours on, outside the prayer times
    expect(say()).toBe(hourDhikrOf(8, HZ)!.t);
    tapN(1);
    expect(loadTasbihDay(store, TUE).hzs).toEqual({ 8: 41 });
    fireEvent.click(chip());
    expect(say()).not.toBe(hourDhikrOf(8, HZ)!.t);
    expect(chip().getAttribute('aria-pressed')).toBe('true');
    expect(count()).toBe('000');
  });

  it('the start of a prayer does not change the dhikr while it is being counted', () => {
    const { later } = page(at(12, 10), true);
    const before = say();
    tapN(5);
    later(IN_PRAYER);
    expect(say()).toBe(before);
    expect(count()).toBe('005');
  });

  it('with nothing counted, or the hundred done, the page follows the hour as before', () => {
    const { later } = page(at(14, 30), true);
    later(at(16, 0));
    const next = say();
    expect(next).not.toBe(hourDhikrOf(8, HZ)!.t);
    tapN(100);
    expect(say()).toBe(next);
    later(at(17, 0));
    expect(say()).not.toBe(next);
  });
});
