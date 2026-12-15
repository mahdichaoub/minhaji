// «حديث اليوم من الأربعين النووية» as a task (item 2, v23 `nw_day`, reference 1711, 2159, 2742, 2888, 2949–2950).
// Its hadith is v23 `nwToday`: the one read as today's, otherwise the first one not read yet. Ticking it reads
// that hadith as today's (v23 2159: `o.nwn`, and it joins the read list); unticking forgets today's hadith only.
import { HADITHS, hadithOfDay } from '../../core/nawawi';
import { NAWAWI_DAY_ID } from '../../core/programme';
import type { Unit } from '../../core/today';
import { loadNawawiDay, loadRead, saveNawawiDay, saveRead } from '../../storage/nawawi';
import type { Store } from '../../storage/store';

export const isNawawiDay = (u: Pick<Unit, 'id'>): boolean => u.id === NAWAWI_DAY_ID;

/** Today's hadith number (v23 `o.nwn || nwToday()`). */
export function nawawiOfDay(store: Store, day: Date): number {
  return hadithOfDay(loadRead(store), day, HADITHS, loadNawawiDay(store, day));
}

/** v23 2159: the task ticked reads today's hadith as today's; unticked, today has no hadith read. */
export function setNawawiDay(store: Store, day: Date, on: boolean): boolean {
  if (!on) return saveNawawiDay(store, day, null).ok;
  const n = nawawiOfDay(store, day);
  const read = loadRead(store);
  const a = read.includes(n) ? { ok: true } : saveRead(store, [...read, n]);
  return saveNawawiDay(store, day, n).ok && a.ok;
}

/** The row's line under the title (v23 1711: «الحديث n: title»). */
export const nawawiLine = (n: number, title?: string): string => `الحديث ${n}${title ? `: ${title}` : ''}`;
