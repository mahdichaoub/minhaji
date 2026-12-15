/**
 * Your own order of acts (step S22, v23 `sortSlots` and `S.ord`, `reference/v23/index.html` 3011–3018, 3146):
 * `ord[period]` is the order of a time's rows (an act, or a list as one row),
 * `ord['g:' + listId]` the order of a list's entries. A saved order moves only the acts it names;
 * new acts keep their own place. Pure.
 */
import type { Unit } from './today';

export type Order = Record<string, string[]>;

/** v23 `sortSlots`: the named items take the named order, in the places named items held; the rest stay put. */
export function sortSlots<T>(arr: readonly T[], ord: readonly string[] | undefined, key: (x: T) => string): T[] {
  if (!ord || !ord.length || arr.length < 2) return arr.slice();
  const pos = new Map(ord.map((id, i) => [id, i] as const));
  const ix: number[] = [];
  arr.forEach((x, i) => { if (pos.has(key(x))) ix.push(i); });
  if (ix.length < 2) return arr.slice();
  const ks = ix.map((i) => arr[i]!).sort((a, b) => pos.get(key(a))! - pos.get(key(b))!);
  const out = arr.slice();
  ix.forEach((i, j) => { out[i] = ks[j]!; });
  return out;
}

const rowKey = (u: Unit): string => u.parentId ?? u.id;
export const groupKey = (listId: string): string => `g:${listId}`;

/** The day's units with your order: rows within each time, entries within each list. */
export function orderUnits(units: readonly Unit[], ord: Order): Unit[] {
  if (!Object.keys(ord).length) return units.slice();
  const out: Unit[] = [];
  let i = 0;
  while (i < units.length) {
    const period = units[i]!.period;
    const rows: Unit[][] = [];
    for (; i < units.length && units[i]!.period === period; i++) {
      const u = units[i]!;
      const last = rows[rows.length - 1];
      if (u.parentId && last && last[0]!.parentId === u.parentId) last.push(u);
      else rows.push([u]);
    }
    for (const row of sortSlots(rows, ord[period], (r) => rowKey(r[0]!))) {
      const gid = row[0]!.parentId;
      out.push(...(gid ? sortSlots(row, ord[groupKey(gid)], (u) => u.id) : row));
    }
  }
  return out;
}

/** A copy of `ord` with one list of keys saved. */
export const withOrder = (ord: Order, key: string, ids: readonly string[]): Order => ({ ...ord, [key]: [...ids] });
