/**
 * Your own order of acts (step S22): `order.v1`, saved with a version number (R03).
 * Before your first change, the order kept from a v23 backup (`v23.rest` → `ord`) is used, as v23 kept it.
 * Shape (Mahdi's OK, 15 Dec 2026, "Merge and build it"): `{ [timeId | 'g:' + listId]: string[] }`.
 */
import type { Order } from '../core/order';
import { V23_REST_KEY } from './backup';
import type { SaveResult, Store } from './store';

export const ORDER_KEY = 'order.v1';
/** Shown once: the hint under the list stops after your first change (v23 `manhaj.oh`). */
export const ORDER_HINT_KEY = 'order.hint';

function clean(v: unknown): Order {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out: Order = {};
  for (const [k, ids] of Object.entries(v as Record<string, unknown>)) {
    if (Array.isArray(ids)) out[k] = ids.filter((x): x is string => typeof x === 'string');
  }
  return out;
}

export function loadOrder(store: Store): Order {
  const own = store.get<unknown>(ORDER_KEY);
  if (own !== undefined) return clean(own);
  const rest = store.get<Record<string, unknown>>(V23_REST_KEY);
  return clean(rest && typeof rest === 'object' ? rest['ord'] : undefined);
}

export const saveOrder = (store: Store, ord: Order): SaveResult => store.set(ORDER_KEY, ord);
export const orderHintSeen = (store: Store): boolean => store.get<boolean>(ORDER_HINT_KEY) === true;
export const markOrderHintSeen = (store: Store): SaveResult => store.set(ORDER_HINT_KEY, true);
