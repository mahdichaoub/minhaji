// «الأربعون النووية» (step S08): the index with today's hadith and the progress n / 42, and one hadith at a time,
// spread over cards that each fit the screen, «قرأتُ هذا الحديث» on the last one.
// Kept from v23 (reference/v23/index.html 2844–2860 and 2932–2951). The texts come only from src/content/nawawi.json.
// Every change is saved at once (R03).
import { useEffect, useRef, useState } from 'react';
import { dayAndPeriod } from '../../core/day';
import type { CityId } from '../../core/prayer-times';
import { HADITHS, hadithOfDay, toggleRead } from '../../core/nawawi';
import { dayKey } from '../../core/time';
import { loadNawawi, type Hadith } from '../../content';
import type { Store } from '../../storage/store';
import { NAWAWI_DAY_ID } from '../../core/programme';
import { loadMarks, saveMarks } from '../../storage/day-marks';
import { loadProgramme } from '../../storage/programme';
import { loadNawawiDay, loadRead, saveNawawiDay, saveNawawiLast, saveRead } from '../../storage/nawawi';
import { PageShell, useBackLayer } from '../../ui';
import { HadithCards } from './HadithCards';
import './nawawi.css';

export const TOAST_MS = 3500;

function buzz(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch {
    /* some browsers refuse; nothing to do */
  }
}

export function Nawawi({
  store,
  onNavigate,
  onBack,
  start,
  city = 'marrakech',
  now: fixedNow,
}: {
  store: Store;
  onNavigate: (page: string) => void;
  onBack: () => void;
  /** open this hadith (1–42) at once */
  start?: number;
  city?: CityId;
  /** For tests; otherwise the time now. */
  now?: Date;
}) {
  useBackLayer(true, onBack);
  const now = fixedNow ?? new Date();
  const worshipDay = dayAndPeriod(now, city).day;
  const todayKey = dayKey(worshipDay);

  const [list, setList] = useState<Hadith[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [read, setRead] = useState<number[]>(() => loadRead(store));
  const [dayN, setDayN] = useState<number | null>(() => loadNawawiDay(store, todayKey));
  const [view, setView] = useState<'index' | 'read'>(() => (start ? 'read' : 'index'));
  const [n, setN] = useState(() => (start && start >= 1 && start <= HADITHS ? start : 1));
  const [saveFailed, setSaveFailed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const saved = (r: { ok: boolean }) => { if (!r.ok) setSaveFailed(true); };

  // Back from a hadith goes to the index first (R14), then Home.
  useBackLayer(view === 'read', () => setView('index'));

  useEffect(() => {
    let live = true;
    loadNawawi()
      .then((l) => { if (live) setList(l); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);

  // The hadith opened from a link is kept as the last one, like one opened from the index.
  useEffect(() => { if (start && start >= 1 && start <= HADITHS) saved(saveNawawiLast(store, start)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const count = list?.length || HADITHS;
  const today = hadithOfDay(read, worshipDay, count, dayN);

  const open = (x: number) => {
    const m = Math.min(count, Math.max(1, x));
    setN(m);
    setView('read');
    saved(saveNawawiLast(store, m));
  };

  /** v23 2949–2950: today's hadith read or unread ticks or unticks the «حديث اليوم» task (`o.nw_day`). */
  const markDayTask = (on: boolean) => {
    if (on && !loadProgramme(store).nw.on) return;
    const m = { ...loadMarks(store, worshipDay) };
    if (on) m[NAWAWI_DAY_ID] = true; else delete m[NAWAWI_DAY_ID];
    saved(saveMarks(store, worshipDay, m));
  };

  const toggle = (x: number) => {
    const r = toggleRead(read, x, count);
    setRead(r.read);
    saved(saveRead(store, r.read));
    if (r.event === 'unread') {
      if (dayN === x) { setDayN(null); saved(saveNawawiDay(store, todayKey, null)); markDayTask(false); }
      return;
    }
    // The hadith read as today's stays today's hadith for the rest of the worship day (v23 `nwn`).
    // v23 2950: it also ticks «حديث اليوم» in today's tasks when that task is on.
    if (!dayN && x === today) { setDayN(x); saved(saveNawawiDay(store, todayKey, x)); markDayTask(true); }
    if (r.event === 'all') {
      buzz([30, 60, 30]);
      setToast('أتممت الأربعين النووية كاملة، بارك الله فيك');
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
    } else buzz(25);
  };

  const h = list?.find((x) => x.n === n);
  const allRead = read.length >= count;

  return (
    <PageShell title={view === 'read' ? `الحديث ${n}` : 'الأربعون النووية'} page="nawawi" onNavigate={onNavigate}>
      <div className={`nw ${view === 'read' ? 'is-read' : 'is-index'}`} data-testid="nawawi" data-view={view}>
        {saveFailed && <p className="nw-warn" role="alert">لم يُحفظ آخر تغيير. تأكّد من مساحة الهاتف.</p>}
        {failed && <p className="nw-warn" role="alert">تعذّر فتح الأحاديث الآن. أغلق الصفحة وافتحها مرة أخرى.</p>}
        {!list && !failed && <p className="nw-loading" role="status">جارٍ فتح الأحاديث…</p>}

        {list && view === 'read' && h && (
          <HadithCards
            key={n}
            hadith={h}
            count={count}
            read={read.includes(n)}
            onToggle={() => toggle(n)}
            onPrev={() => open(n - 1)}
            onNext={() => open(n + 1)}
            onIndex={() => setView('index')}
          />
        )}

        {list && view === 'index' && (
          <div className="nw-index" data-testid="nawawi-index">
            <section className="card nw-progress" aria-labelledby="nw-p">
              <div className="nw-ph">
                <h2 id="nw-p">تقدّمك في الأربعين</h2>
                <span className="num" data-testid="nawawi-count">{read.length} / {count}</span>
              </div>
              <div className="nw-pbar" aria-hidden="true"><i style={{ width: `${(read.length / count) * 100}%` }} /></div>
              <p>جمعها الإمام النووي رحمه الله: اثنان وأربعون حديثاً من أصول الدين. اقرأ حديثاً كل يوم.</p>
            </section>

            <button type="button" className="nw-today" data-testid="nawawi-today" onClick={() => open(today)}>
              <small>{allRead ? 'راجع' : dayN ? 'حديث اليوم ✓' : 'حديث اليوم'}</small>
              <b><span className="num">{today}.</span> {list[today - 1]?.ti}</b>
              <span className="nw-go">اقرأ الحديث ←</span>
            </button>

            <ul className="nw-list" aria-label="الأحاديث">
              {list.map((x) => {
                const done = read.includes(x.n);
                return (
                  <li key={x.n}>
                    <button type="button" className={`nw-row${done ? ' is-done' : ''}`} onClick={() => open(x.n)}>
                      <span className="nw-n num">{x.n}</span>
                      <span className="nw-t">
                        <b>{x.ti}</b>
                        <small>{done ? '✓ قرأته' : 'لم تقرأه بعد'}</small>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {toast && <p className="nw-toast" role="status">{toast}</p>}
      </div>
    </PageShell>
  );
}
