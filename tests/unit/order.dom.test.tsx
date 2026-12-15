// @vitest-environment jsdom
// Hold to reorder (S22): v23's sortSlots, the saved order, and the 0.6 s hold on the today list.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { orderUnits, sortSlots, withOrder } from '../../src/core/order';
import { unitsIn, unitsOn } from '../../src/core/today';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { loadOrder, ORDER_KEY, saveOrder } from '../../src/storage/order';
import { V23_REST_KEY } from '../../src/storage/backup';
import { Today } from '../../src/screens/today/Today';
import { BackProvider, HOLD_MS } from '../../src/ui';

afterEach(() => { cleanup(); vi.useRealTimers(); });

const TUE = new Date(2026, 11, 15, 14, 30);

describe('sortSlots (v23)', () => {
  const id = (x: string) => x;
  it('moves only the named items, in the places they held', () => {
    expect(sortSlots(['a', 'b', 'c', 'd'], ['c', 'a'], id)).toEqual(['c', 'b', 'a', 'd']);
  });
  it('keeps new items in their own place and ignores unknown names', () => {
    expect(sortSlots(['a', 'new', 'b'], ['b', 'gone', 'a'], id)).toEqual(['b', 'new', 'a']);
  });
  it('changes nothing with no order or one named item', () => {
    expect(sortSlots(['a', 'b'], undefined, id)).toEqual(['a', 'b']);
    expect(sortSlots(['a', 'b'], ['b'], id)).toEqual(['a', 'b']);
  });
});

describe('orderUnits', () => {
  const day = unitsOn(TUE);
  it('reorders the rows of one time and keeps a list together', () => {
    const z = unitsIn(day, 'dhuhr');
    const rows = [...new Set(z.map((u) => u.parentId ?? u.id))];
    expect(rows.length).toBeGreaterThan(2);
    const ord = withOrder({}, 'dhuhr', [rows[rows.length - 1]!, rows[0]!]);
    const got = unitsIn(orderUnits(day, ord), 'dhuhr');
    const gotRows = [...new Set(got.map((u) => u.parentId ?? u.id))];
    expect(gotRows[0]).toBe(rows[rows.length - 1]);
    expect(gotRows[gotRows.length - 1]).toBe(rows[0]);
    expect(got).toHaveLength(z.length);
    // the other times are untouched
    expect(unitsIn(orderUnits(day, ord), 'fajr')).toEqual(unitsIn(day, 'fajr'));
  });
  it('reorders the entries of a list by `g:<list>`', () => {
    const list = day.filter((u) => u.parentId);
    const gid = list[0]!.parentId!;
    const ids = list.filter((u) => u.parentId === gid).map((u) => u.id);
    expect(ids.length).toBeGreaterThan(1);
    const got = orderUnits(day, withOrder({}, `g:${gid}`, [...ids].reverse())).filter((u) => u.parentId === gid).map((u) => u.id);
    expect(got).toEqual([...ids].reverse());
  });
});

describe('saved order', () => {
  it('is saved under order.v1 and read back', () => {
    const s = createStore(memoryBackend());
    expect(loadOrder(s)).toEqual({});
    saveOrder(s, { z: ['b', 'a'] });
    expect(loadOrder(s)).toEqual({ z: ['b', 'a'] });
    expect(s.get(ORDER_KEY)).toEqual({ z: ['b', 'a'] });
  });
  it('uses the order kept from a v23 backup until the first change', () => {
    const s = createStore(memoryBackend());
    s.set(V23_REST_KEY, { ord: { z: ['x', 'y'], bad: 3 } });
    expect(loadOrder(s)).toEqual({ z: ['x', 'y'] });
    saveOrder(s, { z: ['y'] });
    expect(loadOrder(s)).toEqual({ z: ['y'] });
  });
});

/** jsdom draws nothing: give each row a 60 px box by its place in its list. */
function boxes() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const list = this.parentElement;
    const i = list ? [...list.children].indexOf(this) : 0;
    const shift = Number.parseFloat((this.style.transform.match(/translateY\((-?[\d.]+)px/) ?? [])[1] ?? '0');
    const top = 100 + i * 60 + (this.matches('li[data-row]') ? shift : 0);
    return { top, bottom: top + 56, height: 56, left: 0, right: 360, width: 360, x: 0, y: top, toJSON: () => ({}) } as DOMRect;
  });
}
const rowIds = () => Array.from(document.querySelectorAll('.tk-list > .tk-rows > li')).map((li) => li.getAttribute('data-row'));
const pointer = (type: string, el: Element, y: number) => {
  const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: 100, clientY: y, button: 0 });
  el.dispatchEvent(e);
};

function show(store: Store) {
  render(
    <BackProvider browserHistory={false}>
      <Today store={store} now={TUE} onNavigate={vi.fn()} onBack={vi.fn()} />
    </BackProvider>,
  );
}

describe('hold to reorder on the today list', () => {
  it('a 0.6 s hold lifts the row, dragging moves it, letting go saves the new order', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(TUE);
    boxes();
    const store = createStore(memoryBackend());
    show(store);
    expect(screen.getByText('اضغط مطوّلاً على أي عمل واسحبه لتغيير الترتيب')).toBeTruthy();
    const before = rowIds();
    const first = document.querySelector(`.tk-list > .tk-rows > li[data-row="${before[0]}"]`)!;
    const title = first.querySelector('.tk-body')!;
    act(() => pointer('pointerdown', title, 120));
    act(() => { vi.advanceTimersByTime(HOLD_MS - 50); });
    expect(first.classList.contains('is-holding')).toBe(true);
    expect(first.classList.contains('is-lifted')).toBe(false);
    act(() => { vi.advanceTimersByTime(60); });
    expect(first.classList.contains('is-lifted')).toBe(true);
    // drag down past the second row's middle
    act(() => pointer('pointermove', document.body, 120 + 70));
    act(() => pointer('pointerup', document.body, 190));
    const after = rowIds();
    expect(after[0]).toBe(before[1]);
    expect(after[1]).toBe(before[0]);
    expect((loadOrder(store)['dhuhr'] ?? []).slice(0, 2)).toEqual([before[1], before[0]]);
    expect(screen.queryByText('اضغط مطوّلاً على أي عمل واسحبه لتغيير الترتيب')).toBeNull();
  });

  it('moving more than 8 px before 0.6 s is a scroll: nothing lifts', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(TUE);
    boxes();
    const store = createStore(memoryBackend());
    show(store);
    const first = document.querySelector('.tk-list > .tk-rows > li')!;
    act(() => pointer('pointerdown', first, 120));
    act(() => pointer('pointermove', document.body, 135));
    act(() => { vi.advanceTimersByTime(HOLD_MS + 100); });
    expect(first.classList.contains('is-lifted')).toBe(false);
    act(() => pointer('pointerup', document.body, 135));
    expect(store.get(ORDER_KEY)).toBeUndefined();
  });
});
