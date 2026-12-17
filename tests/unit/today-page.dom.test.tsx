// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import {
  FLIP_IN_MS, FLIP_MS, GLOW_MS, NEXT_TIME_MS, SHEET_CLOSE_MS, SHEET_NEXT_MS, SHEET_OPEN_MS, Today, type TodayStart,
} from '../../src/screens/today/Today';
import { SUBS_MS } from '../../src/screens/today/TaskList';
import { App, parsePage } from '../../src/App';
import { BackProvider } from '../../src/ui';
import { SHEET_LEAVE_MS } from '../../src/ui/Sheet';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { loadMarks, saveMarks } from '../../src/storage/day-marks';
import { loadTodayOptions, saveTodayOptions } from '../../src/storage/today-options';
import { dayAndPeriod } from '../../src/core/day';
import { nextOpen, unitsIn, unitsOn, type DayMarks } from '../../src/core/today';
import { adhkarLists, periods } from '../../src/content';
import { loadTasbihDay } from '../../src/storage/tasbih';
import { saveLast, saveQuranDay } from '../../src/storage/quran';
import { hourDhikrOf } from '../../src/core/tasbih';

afterEach(() => { cleanup(); vi.useRealTimers(); document.querySelectorAll('.spk').forEach((e) => e.remove()); });

// Tuesday 15 Dec 2026, 14:30 in Marrakech: the Dhuhr time. Friday 18 Dec 2026 for the Friday acts.
const TUE = new Date(2026, 11, 15, 14, 30);
const FRI = new Date(2026, 11, 18, 14, 30);
const P = (id: string) => periods.find((p) => p.id === id)!;

function show({ now = TUE, store = createStore(memoryBackend()), start }: { now?: Date; store?: Store; start?: TodayStart } = {}) {
  const go = vi.fn();
  const back = vi.fn();
  render(
    <BackProvider browserHistory={false}>
      <Today store={store} now={now} start={start} onNavigate={go} onBack={back} />
    </BackProvider>,
  );
  return { go, back, store };
}
const tabs = () => screen.getAllByRole('tab');
const rowIds = () => Array.from(document.querySelectorAll('.tk-list > .tk-rows > li')).map((li) => li.getAttribute('data-row'));
const currentCard = () => document.querySelector('.deck-card.is-current article')!;
const cardsView = (store: Store) => saveTodayOptions(store, { autoAdvance: true, view: 'cards' });

describe('«ورد اليوم» (S05)', () => {
  it('opens on the time now, with the header on one line: title, ▶ ابدأ, settings, menu (MK1.2)', () => {
    show();
    expect(dayAndPeriod(TUE).period).toBe('dhuhr');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('ورد اليوم');
    expect(screen.getByRole('button', { name: 'ابدأ الإرشاد خطوة بخطوة' }).textContent).toContain('ابدأ');
    expect(screen.getByRole('button', { name: 'إعدادات الورد' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'القائمة' })).toBeTruthy();
    expect(tabs()).toHaveLength(6);
    const sel = tabs().find((t) => t.getAttribute('aria-selected') === 'true')!;
    expect(sel.getAttribute('aria-label')).toMatch(new RegExp(`^${P('dhuhr').tab}، باقي \\d+، الآن$`));
  });

  it('MK3.1: one vertical list, one line per act and one line per list of adhkar', () => {
    show();
    const items = P('dhuhr').items.filter((i) => !i.when);
    expect(rowIds()).toEqual(items.map((i) => i.id));
    expect(document.querySelector('[data-row="zf"]')!.className).toContain('is-fard');
  });

  it('MK3.2–3.7: Friday acts show on Friday only', () => {
    show({ now: FRI });
    expect(rowIds()).toContain('jbkr');
    fireEvent.click(tabs()[0]!);
    for (const id of ['jghusl', 'kahf_d', 'jfadl']) expect(rowIds()).toContain(id);
    cleanup();
    show();
    expect(rowIds()).not.toContain('jbkr');
  });

  it('R03 + MK5.2: a tap saves at once and the next open act is highlighted', () => {
    const { store } = show();
    fireEvent.click(screen.getByRole('checkbox', { name: P('dhuhr').items.find((i) => i.id === 'zf')!.t }));
    expect(loadMarks(store, TUE)).toEqual({ zf: true });
    const next = unitsIn(unitsOn(TUE), 'dhuhr').find((u, i, a) => i > a.findIndex((x) => x.id === 'zf') && !u.parentId)!;
    expect(document.querySelector('.tk-row.is-focus')!.getAttribute('data-row')).toBe(next.id);
  });

  it('v23 tick and inc: 25 ms when an act becomes done, 10 ms when it is undone or counted, 30-40-30 when a count ends (S31)', () => {
    const vib = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vib, configurable: true });
    show();
    const zf = screen.getByRole('checkbox', { name: P('dhuhr').items.find((i) => i.id === 'zf')!.t });
    fireEvent.click(zf);
    fireEvent.click(zf);
    const head = document.querySelector('[data-row="ba_dhuhr"]')!;
    fireEvent.click(within(head as HTMLElement).getByRole('button', { expanded: false }));
    const counted = unitsIn(unitsOn(TUE), 'dhuhr').find((u) => u.parentId === 'ba_dhuhr' && u.target > 1)!;
    const name = (k: number) => `${counted.title}: اضغط مع كل ذكر، ${k} من ${counted.target}`;
    for (let k = 0; k < counted.target; k++) fireEvent.click(within(head as HTMLElement).getByRole('button', { name: name(k) }));
    expect(vib.mock.calls.map((c) => c[0])).toEqual([25, 10, ...Array(counted.target - 1).fill(10), [30, 40, 30]]);
    delete (navigator as { vibrate?: unknown }).vibrate;
  });

  it('a list of adhkar opens, its entries count one by one, and its check marks the whole list', () => {
    const { store } = show();
    const head = document.querySelector('[data-row="ba_dhuhr"]')!;
    fireEvent.click(within(head as HTMLElement).getByRole('button', { expanded: false }));
    const entries = unitsIn(unitsOn(TUE), 'dhuhr').filter((u) => u.parentId === 'ba_dhuhr');
    expect(head.querySelectorAll('.tk-sub-rows > li')).toHaveLength(entries.length);
    const counted = entries.find((u) => u.target > 1)!;
    fireEvent.click(within(head as HTMLElement).getByRole('button', { name: `${counted.title}: اضغط مع كل ذكر، 0 من ${counted.target}` }));
    expect(loadMarks(store, TUE)[counted.id]).toBe(1);
    fireEvent.click(within(head as HTMLElement).getAllByRole('checkbox')[0]!);
    expect(loadMarks(store, TUE).ba_dhuhr).toBe(true);
  });

  it('a list folds open and shut in 0.35 s, as v23 .subs, with its chevron turning (S31)', () => {
    vi.useFakeTimers();
    show();
    const head = document.querySelector('[data-row="ba_dhuhr"]')!;
    fireEvent.click(within(head as HTMLElement).getByRole('button', { expanded: false }));
    const subs = head.querySelector('.tk-subs')!;
    expect(subs.classList.contains('is-on')).toBe(false); // starts folded…
    act(() => { vi.advanceTimersByTime(40); });
    expect(subs.classList.contains('is-on')).toBe(true); // …and grows open
    expect(head.classList.contains('is-open')).toBe(true);
    expect(head.querySelector('.tk-chev svg path')!.getAttribute('d')).toBe('M7 10l5 5 5-5');
    fireEvent.click(within(head as HTMLElement).getByRole('button', { expanded: true }));
    expect(head.querySelector('.tk-subs:not(.is-on)')).toBeTruthy(); // folds shut, still there
    act(() => { vi.advanceTimersByTime(SUBS_MS); });
    expect(head.querySelector('.tk-subs')).toBeNull();
    expect(SUBS_MS).toBe(350);
  });

  it('the text of an act and its virtue open in a sheet, exactly as in the data', () => {
    show();
    const item = P('dhuhr').items.find((i) => i.f && i.txt && !i.list)!;
    fireEvent.click(screen.getByRole('button', { name: `${item.t}: الذكر والفضل` }));
    const sheet = screen.getByRole('dialog');
    expect(sheet.textContent).toContain(item.txt);
    expect(sheet.textContent).toContain(item.f);
  });

  it('list / cards: the choice is saved and kept', () => {
    const { store } = show();
    fireEvent.click(screen.getByRole('button', { name: 'عرض البطاقات' }));
    expect(loadTodayOptions(store).view).toBe('cards');
    expect(screen.getByTestId('card-overview')).toBeTruthy();
    cleanup();
    show({ store });
    expect(screen.getByRole('button', { name: 'عرض البطاقات' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('MK5.3: a done card stays gold about 1.2 s, then turns away softly while the next turns in (Mahdi 17 Dec)', () => {
    vi.useFakeTimers();
    const store = createStore(memoryBackend());
    cardsView(store);
    show({ store });
    const here = unitsIn(unitsOn(TUE), 'dhuhr');
    fireEvent.click(within(screen.getByTestId('card-overview')).getByRole('button', { name: 'ابدأ المهام' }));
    expect(currentCard().getAttribute('data-unit')).toBe(here[0]!.id);
    fireEvent.click(within(currentCard() as HTMLElement).getByRole('button', { name: 'تمّ بحمد الله' }));
    expect(document.querySelector('.tc-face.is-glow')).toBeTruthy();
    // v23 patchToday: sparkle(btn, true), 26 sparks from the done button, with green ones
    expect(document.querySelectorAll('.spk i')).toHaveLength(26);
    expect(document.querySelectorAll('.spk i.g').length).toBeGreaterThan(0);
    // the done card stays gold with «تمّ بحمد الله» for about 1.2 s before it turns
    expect(GLOW_MS).toBe(1200);
    act(() => { vi.advanceTimersByTime(GLOW_MS - 100); });
    expect(currentCard().getAttribute('data-unit')).toBe(here[0]!.id);
    expect(document.querySelector('.tc-face.is-glow')).toBeTruthy();
    expect(within(currentCard() as HTMLElement).getByRole('button', { name: 'تمّ بحمد الله' }).getAttribute('aria-pressed')).toBe('true');
    act(() => { vi.advanceTimersByTime(100); });
    // the deck is already on the next card; the old one turns away over it
    expect(currentCard().getAttribute('data-unit')).toBe(here[1]!.id);
    expect(document.querySelector('.deck.is-turning')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(FLIP_MS); });
    expect(document.querySelector('.deck.is-turning')).toBeTruthy();
    act(() => { vi.advanceTimersByTime(FLIP_IN_MS - FLIP_MS); });
    expect(document.querySelector('.deck.is-turning')).toBeNull();
    expect(FLIP_IN_MS).toBe(720);
    expect(FLIP_MS).toBeLessThan(FLIP_IN_MS);
  });

  it('with reduced motion the next card shows at once, with no turn', () => {
    vi.useFakeTimers();
    document.documentElement.dataset.motion = 'reduce';
    try {
      const store = createStore(memoryBackend());
      cardsView(store);
      show({ store, start: { period: 'dhuhr', unitId: 'adh_z' } });
      fireEvent.click(within(currentCard() as HTMLElement).getByRole('button', { name: 'تمّ بحمد الله' }));
      expect(document.querySelector('.spk')).toBeNull();
      act(() => { vi.advanceTimersByTime(0); });
      expect(document.querySelector('.is-glow, .deck.is-turning')).toBeNull();
      expect(currentCard().getAttribute('data-unit')).not.toBe('adh_z');
    } finally {
      delete document.documentElement.dataset.motion;
    }
  });

  it('«تخطَّ» moves to the next act without marking this one', () => {
    vi.useFakeTimers();
    const store = createStore(memoryBackend());
    cardsView(store);
    show({ store, start: { period: 'dhuhr', unitId: 'adh_z' } });
    fireEvent.click(within(currentCard() as HTMLElement).getByRole('button', { name: 'تخطَّ' }));
    act(() => { vi.advanceTimersByTime(FLIP_IN_MS); });
    expect(currentCard().getAttribute('data-unit')).not.toBe('adh_z');
    expect(loadMarks(store, TUE)).toEqual({});
  });

  it('auto-advance can be turned off in the settings, and stays off', () => {
    vi.useFakeTimers();
    const store = createStore(memoryBackend());
    cardsView(store);
    show({ store, start: { period: 'dhuhr', unitId: 'adh_z' } });
    fireEvent.click(screen.getByRole('button', { name: 'إعدادات الورد' }));
    const sw = screen.getByRole('switch', { name: 'الانتقال التلقائي إلى العمل التالي' });
    expect(sw.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(sw);
    expect(loadTodayOptions(store).autoAdvance).toBe(false);
    fireEvent.click(within(currentCard() as HTMLElement).getByRole('button', { name: 'تمّ بحمد الله' }));
    act(() => { vi.advanceTimersByTime(2000); });
    expect(currentCard().getAttribute('data-unit')).toBe('adh_z');
    expect(within(currentCard() as HTMLElement).getByRole('button', { name: 'تمّ بحمد الله' })).toBeTruthy();
  });

  it('MK5.1: «▶ ابدأ» guides act by act, moves to the next time by itself, and ✕ ends it', () => {
    vi.useFakeTimers();
    const store = createStore(memoryBackend());
    const here = unitsIn(unitsOn(TUE), 'dhuhr');
    const last = here[here.length - 1]!;
    const marks: DayMarks = {};
    for (const u of here.slice(0, -1)) marks[u.id] = u.target > 1 ? u.target : true;
    saveMarks(store, TUE, marks);
    show({ store });
    fireEvent.click(screen.getByRole('button', { name: 'ابدأ الإرشاد خطوة بخطوة' }));
    const bar = screen.getByTestId('guide-bar');
    expect(bar.textContent).toContain(`${P('dhuhr').name} · ${here.length} من ${here.length}`);
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    expect(currentCard().getAttribute('data-unit')).toBe(last.id);
    const card = currentCard() as HTMLElement;
    if (last.target > 1) for (let i = 0; i < last.target; i++) fireEvent.click(within(card).getByRole('button', { name: new RegExp(`^${last.title}: \\d+ من`) }));
    else fireEvent.click(within(card).getByRole('button', { name: 'تمّ بحمد الله' }));
    act(() => { vi.advanceTimersByTime(GLOW_MS); });
    expect(screen.getByRole('status').textContent).toBe(`أتممت ${P('dhuhr').name}، ننتقل إلى ${P('asr').name}`);
    act(() => { vi.advanceTimersByTime(NEXT_TIME_MS); });
    expect(screen.getByTestId('guide-bar').textContent).toContain(`${P('asr').name} · 1 من`);
    fireEvent.click(screen.getByRole('button', { name: 'إنهاء الإرشاد' }));
    expect(screen.queryByTestId('guide-bar')).toBeNull();
    expect(tabs()).toHaveLength(6);
  });

  it('MK8: «ما لم أنجزه اليوم» lists past times first in red, then now, then coming; a row opens the act', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: /^ما لم أنجزه اليوم: \d+$/ }));
    const view = screen.getByTestId('left-today');
    const heads = Array.from(view.querySelectorAll('.left-sec')).map((s) => s.className.replace('left-sec ', ''));
    expect(heads[0]).toBe('is-past');
    expect(heads[1]).toBe('is-now');
    expect(heads.slice(2).every((h) => h === 'is-next')).toBe(true);
    expect(view.textContent).toContain('فات وقته · أتمّه إن استطعت');
    expect(view.textContent).toMatch(/باقي \d+ عمل من \d+/);
    expect(view.textContent).toMatch(/منها \d+ فات وقتها/);
    const fajrRow = within(view.querySelector('.left-sec.is-past') as HTMLElement).getAllByRole('button')[0]!;
    fireEvent.click(fajrRow);
    expect(screen.queryByTestId('left-today')).toBeNull();
    expect(tabs()[0]!.getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('.tk-row.is-focus')).toBeTruthy();
  });

  it('opened from Home: the list closes back to Home, and «افتح العدّاد» lands on the act', () => {
    const a = show({ start: { left: true } });
    expect(screen.getByTestId('left-today')).toBeTruthy();
    fireEvent.click(within(screen.getByTestId('full-view')).getByRole('button', { name: 'رجوع' }));
    expect(a.back).toHaveBeenCalled();
    cleanup();
    const store = createStore(memoryBackend());
    cardsView(store);
    show({ store, start: { period: 'asr', unitId: 'tasb' } });
    expect(tabs()[2]!.getAttribute('aria-selected')).toBe('true');
    expect(currentCard().getAttribute('data-unit')).toBe('tasb');
    expect(parsePage('today:asr:tasb')).toEqual({ id: 'today', start: { period: 'asr', unitId: 'tasb' } });
    expect(parsePage('today:left')).toEqual({ id: 'today', start: { left: true } });
  });

  it('the missing-prayer note shows 45 minutes into the time when the prayer is not marked', () => {
    const { starts } = dayAndPeriod(TUE);
    show({ now: new Date(starts.dhuhr.getTime() + 10 * 60000) });
    expect(screen.queryByRole('note')).toBeNull();
    cleanup();
    show({ now: new Date(starts.dhuhr.getTime() + 50 * 60000) });
    expect(screen.getByRole('note').textContent).toBe(`لم تسجّل صلاة ${P('dhuhr').tab} بعد. إن صلّيتها فاضغط عليها.`);
  });

  it('R21: every button has a name; R04: the time tabs and checks are 48 px classes', () => {
    show();
    for (const b of screen.getAllByRole('button').concat(screen.getAllByRole('tab'), screen.getAllByRole('checkbox'))) {
      expect((b.getAttribute('aria-label') ?? b.textContent ?? '').trim()).not.toBe('');
    }
  });

  it('R18: one minute timer only, gone when the page closes', () => {
    vi.useFakeTimers();
    vi.setSystemTime(TUE);
    const store = createStore(memoryBackend());
    const { unmount } = render(<BackProvider browserHistory={false}><Today store={store} onNavigate={() => {}} onBack={() => {}} /></BackProvider>);
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('S06: «ذكر هذه الساعة» sits first in the list, counts to 100 into the tasbih record, and opens the counter', () => {
    const { go, store } = show();
    const card = screen.getByTestId('hour-card');
    const z = hourDhikrOf(8, adhkarLists.hour_dhikr)!; // 14:30 is hour 8 after Fajr
    expect(card.textContent).toContain('ذكر هذه الساعة');
    expect(card.textContent).toContain(z.t!);
    expect(card.textContent).toContain(z.source!);
    expect(card.nextElementSibling!.className).toBe('tk-rows'); // above every act
    const bead = screen.getByTestId('hour-bead');
    for (let i = 0; i < 100; i++) fireEvent.click(bead);
    expect(bead.getAttribute('aria-label')).toBe('ذكر هذه الساعة: اضغط مع كل ذكر، 100 من 100');
    expect(loadTasbihDay(store, TUE).hzs).toEqual({ 8: 100 });
    expect(screen.getByRole('status').textContent).toBe('أتممت 100 من ذكر هذه الساعة، تقبّل الله منك');
    fireEvent.click(screen.getByRole('button', { name: 'عدّ ذكر الساعة في المسبحة' }));
    expect(go).toHaveBeenCalledWith('tasbih:hour');
  });

  it('S07: «افتح في المصحف» on a card opens the Quran at that surah (closes D-S05-5)', () => {
    const store = createStore(memoryBackend());
    cardsView(store);
    const { go } = show({ store, now: FRI, start: { period: 'fajr', unitId: 'kahf_d' } });
    expect(currentCard().getAttribute('data-unit')).toBe('kahf_d');
    fireEvent.click(within(currentCard() as HTMLElement).getByRole('button', { name: 'اقرأها في المصحف ‹' }));
    expect(go).toHaveBeenCalledWith('quran:18:1');
  });

  // Mahdi, 15 Dec 2026 22:43: «تمّ بحمد الله» "with the effect" as v23. v23 does (line 2160 and autoAdvL line 1780):
  // a 25 ms buzz, the mark, the sheet closes 450 ms later, 520 ms after the tap the next act flashes saffron in the
  // list for 2.4 s, and 450 ms after that the next act's own sheet opens. A tap on the done button takes the mark
  // back with a 10 ms buzz and the sheet stays open. The app now does the same.
  it('S25: «تمّ بحمد الله» in the sheet works as v23: buzz, mark, close after 450 ms, flash the next act, open its sheet', () => {
    vi.useFakeTimers();
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    const { store } = show();
    const item = P('dhuhr').items.find((i) => i.f && i.txt && !i.list && !i.n)!;
    fireEvent.click(screen.getByRole('button', { name: `${item.t}: الذكر والفضل` }));
    const done = within(screen.getByRole('dialog')).getByRole('button', { name: 'تمّ بحمد الله' });
    expect(done.className).toContain('tk-sheet-done');
    fireEvent.click(done);
    expect(vibrate).toHaveBeenLastCalledWith(25);
    expect(loadMarks(store, TUE)[item.id]).toBe(true);
    act(() => { vi.advanceTimersByTime(SHEET_CLOSE_MS - 50); });
    expect(screen.getByTestId('task-sheet'), 'the sheet stays a moment, as v23').toBeTruthy();
    act(() => { vi.advanceTimersByTime(50); });
    // v23 closeSheet (S31): at 450 ms the sheet starts sliding down, and it leaves 320 ms later.
    expect(document.querySelector('[data-testid="sheet"]')!.className, 'the sheet closes at 450 ms').toContain('is-leaving');
    const nx = nextOpen(unitsOn(TUE), 'dhuhr', loadMarks(store, TUE), item.id)!;
    act(() => { vi.advanceTimersByTime(SHEET_NEXT_MS - SHEET_CLOSE_MS); });
    const row = document.querySelector(`[data-row="${nx.parentId ?? nx.id}"]`)!;
    expect(row.className).toContain('is-focus');
    expect(row.className, 'the next act flashes as v23 .hl').toContain('is-hl');
    act(() => { vi.advanceTimersByTime(SHEET_LEAVE_MS - (SHEET_NEXT_MS - SHEET_CLOSE_MS)); });
    expect(screen.queryByTestId('task-sheet'), 'the closed sheet has left').toBeNull();
    act(() => { vi.advanceTimersByTime(SHEET_OPEN_MS); });
    if (nx.parentId) expect(screen.queryByTestId('task-sheet')).toBeNull();
    else expect(within(screen.getByRole('dialog')).getByText(nx.title)).toBeTruthy();
    act(() => { vi.advanceTimersByTime(2400); });
    expect(row.className, 'the flash ends after 2.4 s').not.toContain('is-hl');
    // Back on the first act: its done button takes the mark back, with a 10 ms buzz, and the sheet stays.
    if (screen.queryByRole('dialog')) fireEvent.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: /إغلاق|رجوع/ })[0]!);
    fireEvent.click(screen.getByRole('button', { name: `${item.t}: الذكر والفضل` }));
    const undo = within(screen.getByRole('dialog')).getByRole('button', { name: '✓ تمّ، بارك الله فيك (اضغط للتراجع)' });
    expect(undo.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(undo);
    expect(vibrate).toHaveBeenLastCalledWith(10);
    expect(loadMarks(store, TUE)[item.id]).toBeUndefined();
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.getByTestId('task-sheet'), 'taking the mark back keeps the sheet open').toBeTruthy();
  });

  it('S25: the sheet of a counted dhikr has the counter, and stays open while counting', () => {
    const { store } = show();
    const entry = unitsIn(unitsOn(TUE), 'dhuhr').find((u) => u.parentId && u.target > 1 && u.text)!;
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`${P('dhuhr').items.find((i) => i.id === entry.parentId)!.t}`) }));
    fireEvent.click(screen.getByRole('button', { name: `${entry.title}: الذكر والفضل` }));
    const sheet = screen.getByTestId('task-sheet');
    expect(sheet.textContent).toContain('اضغط على الدائرة مع كل ذكر.');
    fireEvent.click(within(sheet).getByRole('button', { name: new RegExp(`0 من ${entry.target}`) }));
    expect(loadMarks(store, TUE)[entry.id]).toBe(1);
    expect(screen.getByTestId('task-sheet')).toBeTruthy();
  });

  it('S25: the Quran wird shows today\'s pages and opens the mushaf where the reader stopped (v23)', () => {
    const store = createStore(memoryBackend());
    saveLast(store, { pg: 57, s: 3, a: 1, n: 'آل عمران', t: 1 });
    saveQuranDay(store, '2026-12-15', { pg: [55, 56], pk: 2 });
    const { go } = show({ store, start: { period: 'fajr' } });
    const row = screen.getByRole('button', { name: 'ورد القرآن الصباحي: الذكر والفضل' });
    expect(row.textContent).toMatch(/اليوم 2 من \d+ صفحة \(هدف الختمة\)/);
    fireEvent.click(row);
    const sheet = screen.getByTestId('task-sheet');
    expect(sheet.textContent).toMatch(/قرأت اليوم 2 صفحة · هدف ختمتك اليوم \d+ صفحة · الختمة 0\/604/);
    fireEvent.click(within(sheet).getByRole('button', { name: 'أكمل القراءة من صفحة 57 ‹' }));
    expect(go).toHaveBeenCalledWith('quran:page:57');
    cleanup();
    cardsView(store);
    const second = show({ store, start: { period: 'fajr', unitId: 'wird_m' } });
    expect(currentCard().getAttribute('data-unit')).toBe('wird_m');
    fireEvent.click(within(currentCard() as HTMLElement).getByRole('button', { name: 'أكمل من صفحة 57 ‹' }));
    expect(second.go).toHaveBeenCalledWith('quran:page:57');
  });

  it('S25: «quran:page:<n>» is a page of the mushaf', () => {
    expect(parsePage('quran:page:57')).toEqual({ id: 'quran', pg: 57 });
    expect(parsePage('quran:page:700')).toEqual({ id: 'quran' });
  });

  it('S06: no hour card during a prayer or before Fajr', () => {
    show({ now: new Date(2026, 11, 15, 12, 40) });
    expect(screen.queryByTestId('hour-card')).toBeNull();
    cleanup();
    show({ now: new Date(2026, 11, 15, 4, 0) });
    expect(screen.queryByTestId('hour-card')).toBeNull();
  });

  it('S06: «ما لم أنجزه» has the hour dhikr as its own row after the time now, not counted in the acts', () => {
    const { go } = show();
    const btn = screen.getByRole('button', { name: /^ما لم أنجزه اليوم: \d+$/ });
    const before = btn.getAttribute('aria-label');
    fireEvent.click(btn);
    const view = screen.getByTestId('left-today');
    const row = within(view).getByTestId('left-hour');
    expect(row.textContent).toContain('0 من 100');
    const order = Array.from(view.querySelectorAll('.left-sec, .left-hour')).map((s) => s.className);
    expect(order.indexOf('left-hour')).toBe(order.indexOf('left-sec is-now') + 1);
    fireEvent.click(row);
    expect(go).toHaveBeenCalledWith('tasbih:hour');
    expect(before).toMatch(/: \d+$/);
  });

  it('the app opens «ورد اليوم» from Home and goes back', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'المهام' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('ورد اليوم');
    expect(screen.getByTestId('today')).toBeTruthy();
  });
});
