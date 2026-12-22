/**
 * What this phone was asked (S35, D-EASY-2, D-EASY-3): `ask.v1` `{ later, notify }`.
 * `later`: when «لاحقاً» was tapped on the adhan banner or question; `notify`: the notification question was shown.
 * It is about this phone only, so it is never in a backup file and a restore leaves it alone (storage/backup).
 */
import type { SaveResult, Store } from './store';

export const ASK_KEY = 'ask.v1';
export interface Ask { later?: number; notify?: true }

export function loadAsk(store: Store): Ask {
  const v = store.get<unknown>(ASK_KEY);
  const o = v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  return {
    ...(typeof o.later === 'number' && Number.isFinite(o.later) ? { later: o.later } : {}),
    ...(o.notify === true ? { notify: true as const } : {}),
  };
}
export const saveAsk = (store: Store, a: Ask): SaveResult => store.set(ASK_KEY, a);
