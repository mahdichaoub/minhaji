// @vitest-environment jsdom
// «وقتي» (S30), the third tab of «برنامجي», as v23 setTime + editorHTML (reference/v23/index.html 1952–1964, 3078–3160).
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { Programme } from '../../src/screens/programme/Programme';
import { PLNEW_MS, TimeTab } from '../../src/screens/programme/TimeTab';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { DEFAULT_SETTINGS, type Settings } from '../../src/storage/programme';
import { loadPlan, PLAN_KEY } from '../../src/storage/plan';

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });
const WED = new Date(2026, 11, 16, 9);

function showTab(store: Store = createStore(memoryBackend())) {
  function Host() {
    const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
    return <Programme store={store} settings={s} onSettings={setS} now={WED} tab="time" onNavigate={vi.fn()} onBack={vi.fn()} />;
  }
  render(<BackProvider browserHistory={false}><Host /></BackProvider>);
  return store;
}
function show(store: Store = createStore(memoryBackend())) {
  render(<BackProvider browserHistory={false}><TimeTab store={store} city="marrakech" offsets={{}} now={WED} onSaveFailed={vi.fn()} /></BackProvider>);
  return store;
}
const rows = () => [...document.querySelectorAll<HTMLElement>('.plz > .plr')];

describe('«وقتي» tab', () => {
  it('is the third tab of «برنامجي», a flat page with v23\'s three sections', () => {
    showTab();
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent);
    expect(tabs).toEqual(['أذكاري وبرنامجي', 'الصلاة والتنبيهات', 'وقتي']);
    expect(screen.getByRole('tab', { name: 'وقتي' }).getAttribute('aria-selected')).toBe('true');
    const page = screen.getByTestId('pg-time');
    expect([...page.querySelectorAll('h2')].map((h) => h.textContent)).toEqual(['يومي', 'تقسيم وقتي', 'يومك بالدقيقة']);
  });

  it('shows the 6 parts with their minutes, and the total against the day\'s free time', () => {
    show();
    for (const id of ['din', 'ahl', 'sport', 'read', 'nafs', 'proj']) expect(screen.getByTestId(`tgt-${id}`)).toBeTruthy();
    const tot = screen.getByTestId('pg-tot').textContent!;
    expect(tot).toMatch(/المجموع: \d+ د/);
    expect(tot).toMatch(/الوقت المتاح اليوم: \d+ د/);
  });

  it('a slider is saved when let go (v23 `change`), and the pieces follow', () => {
    const store = show();
    const range = within(screen.getByTestId('tgt-sport')).getByRole('slider') as HTMLInputElement;
    fireEvent.input(range, { target: { value: '90' } });
    fireEvent.change(range, { target: { value: '90' } });
    expect(loadPlan(store).tgt['sport']).toBe(90);
    expect(store.get(PLAN_KEY)).toBeTruthy();
  });

  it('«قسّم» makes two pieces and the new one flashes green for 1.2 s', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const store = show();
    const n = rows().length;
    const split = screen.getAllByRole('button', { name: /^قسّم / }).find((b) => !(b as HTMLButtonElement).disabled)!;
    act(() => { fireEvent.click(split); });
    expect(rows()).toHaveLength(n + 1);
    const lit = document.querySelectorAll('.plr.plnew');
    expect(lit).toHaveLength(1);
    expect(loadPlan(store).pcs?.length).toBe(n + 1);
    // that part now has two pieces, so each shows «✕»
    expect(within(lit[0] as HTMLElement).getByRole('button', { name: 'احذف هذا الجزء' })).toBeTruthy();
    act(() => { vi.advanceTimersByTime(PLNEW_MS + 10); });
    expect(document.querySelectorAll('.plr.plnew')).toHaveLength(0);
  });

  it('− and + change a piece by 5 minutes, «✕» removes a split piece, «↺ توزيع تلقائي» goes back', () => {
    const store = show();
    const first = rows()[0]!;
    const box = within(first).getByRole('spinbutton') as HTMLInputElement;
    const d = Number(box.value);
    fireEvent.click(within(first).getByRole('button', { name: 'زد 5 دقائق' }));
    expect(Number((within(rows()[0]!).getByRole('spinbutton') as HTMLInputElement).value)).toBe(d + 5);
    fireEvent.click(within(rows()[0]!).getByRole('button', { name: 'أنقص 5 دقائق' }));
    expect(Number((within(rows()[0]!).getByRole('spinbutton') as HTMLInputElement).value)).toBe(d);
    const n = rows().length;
    fireEvent.click(within(rows()[0]!).getByRole('button', { name: /^قسّم / }));
    expect(rows()).toHaveLength(n + 1);
    fireEvent.click(screen.getAllByRole('button', { name: 'احذف هذا الجزء' })[0]!);
    expect(rows()).toHaveLength(n);
    fireEvent.click(screen.getByRole('button', { name: '↺ توزيع تلقائي' }));
    expect(loadPlan(store).pcs).toBeUndefined();
    expect(screen.queryByRole('button', { name: '↺ توزيع تلقائي' })).toBeNull();
  });

  it('typing a duration saves it on leaving the box', () => {
    const store = show();
    const box = within(rows()[0]!).getByRole('spinbutton') as HTMLInputElement;
    fireEvent.change(box, { target: { value: '25' } });
    fireEvent.blur(box);
    expect(loadPlan(store).pcs?.find((p) => p.id === rows()[0]!.dataset['row'])?.d).toBe(25);
  });

  it('work hours: the switch shows the hours and the days, and a day chip turns on and off', () => {
    const store = show();
    const sw = screen.getByRole('switch', { name: 'عمل بأوقات ثابتة' });
    if (sw.getAttribute('aria-checked') !== 'true') fireEvent.click(sw);
    expect(loadPlan(store).work.on).toBe(true);
    const days = within(screen.getByRole('group', { name: 'أيام العمل' })).getAllByRole('button');
    expect(days.map((b) => b.textContent)).toEqual(['إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت', 'أحد']);
    const fri = days[4]!;
    const was = fri.getAttribute('aria-pressed') === 'true';
    fireEvent.click(fri);
    expect(loadPlan(store).work.days.includes(5)).toBe(!was);
  });

  it('dragging a piece from ⠿ lifts it at once and dropping it under the next time moves it there', () => {
    // jsdom draws nothing: give each child of the list a 50 px box by its place, moved by its own translateY
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const list = this.parentElement;
      const i = list ? [...list.children].indexOf(this) : 0;
      const shift = Number.parseFloat((this.style.transform.match(/translateY\((-?[\d.]+)px/) ?? [])[1] ?? '0');
      const top = 100 + i * 50 + shift;
      return { top, bottom: top + 46, height: 46, left: 0, right: 360, width: 360, x: 0, y: top, toJSON: () => ({}) } as DOMRect;
    });
    const store = show();
    const list = document.querySelector<HTMLElement>('.plz')!;
    const kids = [...list.children] as HTMLElement[];
    const row = rows()[0]!;
    const id = row.dataset['row']!;
    const i = kids.indexOf(row);
    // the next zone header after this row
    const nextHead = kids.findIndex((k, j) => j > i && k.classList.contains('plh'));
    expect(nextHead).toBeGreaterThan(i);
    const toZone = kids[nextHead]!.dataset['z'];
    const pointer = (type: string, el: Element, y: number) =>
      el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: 20, clientY: y, button: 0 }));
    const y0 = 100 + i * 50 + 20;
    act(() => pointer('pointerdown', row.querySelector('.plg')!, y0));
    expect(row.classList.contains('is-lifted')).toBe(true);
    const y1 = 100 + nextHead * 50 + 40;
    act(() => pointer('pointermove', document.body, y1));
    act(() => pointer('pointerup', document.body, y1));
    expect(loadPlan(store).pcs?.find((p) => p.id === id)?.z).toBe(toZone);
  });

  it('«اليوم كاملاً» shows the whole day with the prayers', () => {
    show();
    const full = document.querySelector('details.plfull')!;
    expect(full.querySelector('summary')!.textContent).toBe('اليوم كاملاً مع الصلوات والعمل');
    expect(full.querySelectorAll('.tlb').length).toBeGreaterThan(5);
  });
});
