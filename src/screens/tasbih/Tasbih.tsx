// «عدّاد التسبيح» (step S06): a counter that fits one screen (R12), sets of 33/100/1000, a daily goal,
// the last 7 days and the streak, and the hour dhikr as a category (must-keep, v23).
// Kept from v23 (reference/v23/index.html 1126–1146 view, 2497–2520 logic, 2564 week). Every tap counts and is saved at once (R03).
// v23's seconds stopwatch is left out (R18: no timer under one minute).
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { dayAndPeriod } from '../../core/day';
import type { CityId, PrayerOffsets } from '../../core/prayer-times';

const NO_OFFSETS: PrayerOffsets = {};
import {
  addHour, addPhrase, dayTotal, GOALS, HOUR_TARGET, hourCount, hourDhikrOf, hourSlot, nextOf, RANGES, setDone, setKey, setOf,
  weekOf, type TasbihDay,
} from '../../core/tasbih';
import { dayKey } from '../../core/time';
import { adhkarLists } from '../../content';
import type { Store } from '../../storage/store';
import {
  loadTasbihDay, loadTasbihOptions, saveTasbihDay, saveTasbihOptions, tasbihDayKeys, type TasbihOptions,
} from '../../storage/tasbih';
import { Button, IconButton, PageShell, Sheet, useBackLayer } from '../../ui';
import './tasbih.css';

/** v23's string of 33 beads (tsBeads): their places on a circle of radius 46 in a 120 box, the first at the top. */
const BEADS = 33;
const BEAD_SPOTS: [string, string][] = Array.from({ length: BEADS }, (_, i) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / BEADS;
  return [(60 + 46 * Math.cos(a)).toFixed(2), (60 + 46 * Math.sin(a)).toFixed(2)];
});

export const TOAST_MS = 3500;
const PHRASES = adhkarLists.tasbih;
const HOURS = adhkarLists.hour_dhikr;

/** The clock, once a minute (one timer, none while hidden: R18). */
function useMinute(fixed?: Date): Date {
  const [now, setNow] = useState(() => fixed ?? new Date());
  useEffect(() => {
    if (fixed) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const arm = () => {
      clearTimeout(t);
      if (document.hidden) return;
      const d = new Date();
      t = setTimeout(() => { setNow(new Date()); arm(); }, 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50);
    };
    const onShow = () => { if (!document.hidden) setNow(new Date()); arm(); };
    arm();
    document.addEventListener('visibilitychange', onShow);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', onShow); };
  }, [fixed]);
  return fixed ?? now;
}

function buzz(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch {
    /* some browsers refuse; nothing to do */
  }
}

export function Tasbih({
  store,
  onNavigate,
  onBack,
  hour: startHour = false,
  city = 'marrakech',
  offsets = NO_OFFSETS,
  now: fixedNow,
}: {
  store: Store;
  onNavigate: (page: string) => void;
  onBack: () => void;
  /** open on the hour dhikr (from «ورد اليوم» or «ما لم أنجزه») */
  hour?: boolean;
  city?: CityId;
  /** Minutes added to each prayer time («الصلاة والتنبيهات», S10). */
  offsets?: PrayerOffsets;
  /** For tests; otherwise the minute clock. */
  now?: Date;
}) {
  useBackLayer(true, onBack);
  const now = useMinute(fixedNow);
  const { day, times } = dayAndPeriod(now, city, offsets);
  const todayKey = dayKey(day);
  const slot = hourSlot(now, times);

  const [opts, setOpts] = useState<TasbihOptions>(() => loadTasbihOptions(store, PHRASES.length));
  const [rec, setRec] = useState<TasbihDay>(() => loadTasbihDay(store, day));
  const recRef = useRef(rec);
  recRef.current = rec;
  useEffect(() => { const d = loadTasbihDay(store, day); recRef.current = d; setRec(d); }, [todayKey, store]);
  const [hourMode, setHourMode] = useState(startHour);
  const mode: 'hour' | number = hourMode && slot != null ? 'hour' : opts.phrase;
  const [picker, setPicker] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(toastTimer.current), []);
  const say = (s: string) => {
    setToast(s);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  };

  // The other days, read once: «كل الأيام» and the week.
  const others = useMemo(() => {
    const m = new Map<string, number>();
    for (const k of tasbihDayKeys(store)) if (k !== todayKey) m.set(k, dayTotal(loadTasbihDay(store, k)));
    return m;
  }, [store, todayKey]);
  const beadId = 'bd' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const total = dayTotal(rec);
  const allDays = [...others.values()].reduce((a, n) => a + n, 0) + total;
  const week = weekOf(day, (k) => (k === todayKey ? total : others.get(k) ?? 0), opts.goal);

  const range = mode === 'hour' ? HOUR_TARGET : opts.range;
  const count = mode === 'hour' ? hourCount(rec, slot) : rec.tsb[String(mode)] ?? 0;
  const key = setKey(mode, slot);
  const { inSet, set } = setOf(count, rec.off[key] ?? 0, range);
  const name = mode === 'hour' ? (hourDhikrOf(slot!, HOURS)?.t ?? '') : PHRASES[mode] ?? '';

  const save = (d: TasbihDay) => {
    recRef.current = d;
    setRec(d);
    setSaveFailed(!saveTasbihDay(store, day, d).ok);
  };
  const setOption = (o: Partial<TasbihOptions>) => {
    const next = { ...opts, ...o };
    setOpts(next);
    if (!saveTasbihOptions(store, next).ok) setSaveFailed(true);
  };

  /** One tap on the orb: every tap counts, however fast (v23 gap), and is saved at once. */
  const tap = () => {
    const before = recRef.current;
    const b4 = dayTotal(before);
    let d: TasbihDay;
    let hourReached = false;
    if (mode === 'hour' && slot != null) {
      const r = addHour(before, slot);
      d = r.day;
      hourReached = r.reached;
    } else d = addPhrase(before, mode as number);
    save(d);
    const c = mode === 'hour' ? hourCount(d, slot) : d.tsb[String(mode)] ?? 0;
    const finished = setDone(c, d.off[key] ?? 0, range);
    if (opts.vibrate) buzz(finished ? [60, 80, 60] : 8);
    if (hourReached) say(`أتممت ${HOUR_TARGET} من ذكر هذه الساعة، تقبّل الله منك`);
    else if (finished) say(`أتممت ${range} من «${name}»، تقبّل الله منك`);
    if (b4 < opts.goal && dayTotal(d) >= opts.goal) say(`بلغت هدف اليوم: ${opts.goal} ذكر، تقبّل الله منك`);
  };

  const reset = () => {
    const d = recRef.current;
    save({ ...d, off: { ...d.off, [key]: count } });
  };

  const pick = (m: 'hour' | number) => {
    setPicker(false);
    if (m === 'hour') setHourMode(true);
    else { setHourMode(false); setOption({ phrase: m }); }
  };

  return (
    <PageShell
      title="عدّاد التسبيح"
      page="tasbih"
      onNavigate={onNavigate}
      actions={<IconButton icon="progress" label="الإحصاءات" onClick={() => onNavigate('progress')} />}
    >
      <div className={`tb ${mode === 'hour' ? 'is-hour' : ''}`} data-testid="tasbih">
        {saveFailed && <p className="tb-warn" role="alert">لم يُحفظ آخر تغيير. تأكّد من مساحة الهاتف.</p>}
        <p className="tb-meta">
          <span>المجموعة: <b data-testid="tb-set">{set}</b></span>
          <span>المدى: <b>{range}</b></span>
        </p>
        <button type="button" className="tb-phrase" onClick={() => setPicker(true)} aria-label={`الذكر: ${name}، اضغط للاختيار`}>
          {mode === 'hour' && <small>ذكر هذه الساعة</small>}
          <span>{name}</span>
          <i aria-hidden="true">▾</i>
        </button>
        <div className="tb-orb-box">
          {/* v23's beaded ring (reference line 1134 and tsBeads, line 2613): 33 beads that slide one bead per tap, the
              set's progress around them, and the count in the middle. The press button under it does the counting. */}
          <div className={`tb-dial ${inSet === 0 && count > 0 ? 'is-full' : ''}`} data-testid="tb-dial">
            <svg className="tb-beads" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
              <defs>
                <radialGradient id={beadId} cx="35%" cy="30%" r="75%">
                  <stop offset="0" className="tb-bead-hi" />
                  <stop offset=".38" className="tb-bead-mid" />
                  <stop offset="1" className="tb-bead-lo" />
                </radialGradient>
              </defs>
              <circle className="tb-thread" cx="60" cy="60" r="46" />
              <g className="tb-bead-ring" data-testid="tb-beads" style={{ transform: `rotate(${(-count * 360) / BEADS}deg)` }}>
                {BEAD_SPOTS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.1" fill={`url(#${beadId})`} />)}
              </g>
              <circle className="tb-bead-mark" cx="60" cy="14" r="6.8" />
            </svg>
            <svg className="tb-prog" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
              <circle className="tb-prog-track" cx="60" cy="60" r="55" />
              <circle className="tb-prog-fill" cx="60" cy="60" r="55" pathLength="100" strokeDasharray={`${((inSet / range) * 100).toFixed(1)} 100`} transform="rotate(-90 60 60)" />
            </svg>
            <span className="tb-face">
              <b data-testid="tb-count">{inSet}</b>
              <small>{`من ${range}`}</small>
            </span>
          </div>
        </div>
        <div className="tb-track">
          <button
            type="button"
            className="tb-press"
            aria-label={`${name}: ${inSet} من ${range}، اضغط مع كل ذكر`}
            onClick={tap}
            data-testid="tb-orb"
          >
            اضغط
          </button>
        </div>
        <p className="tb-goal" data-testid="tb-goal">
          <span className="tb-ring" style={{ ['--p' as string]: Math.min(100, (total / opts.goal) * 100).toFixed(1) }} aria-hidden="true" />
          <span>هدف اليوم: <b>{total}</b> من {opts.goal}{total >= opts.goal ? ' ✓' : ''}</span>
        </p>
        <div className="tb-week" data-testid="tb-week">
          <ol aria-label="الأيام السبعة الأخيرة">
            {week.days.map((d) => (
              <li key={d.key} className={`${d.met ? 'is-met' : ''} ${d.today ? 'is-today' : ''}`} aria-label={`${d.letter}${d.met ? '، بلغت الهدف' : ''}`}>
                <i aria-hidden="true">{d.met ? '✓' : ''}</i>
                <span aria-hidden="true">{d.letter}</span>
              </li>
            ))}
          </ol>
          <p>{week.streak ? `أيام متتالية بلغت فيها هدفك: ${week.streak}` : 'ابلغ هدفك اليوم لتبدأ سلسلتك'}</p>
        </div>
        <p className="tb-total" data-testid="tb-total">
          {mode === 'hour'
            ? `ذكر هذه الساعة: ${count} من ${HOUR_TARGET} · ذكر الساعات اليوم: ${rec.hz}`
            : `«${name}» اليوم: ${count} · كل الأيام: ${allDays}`}
        </p>
        <div className="tb-bar">
          <IconButton icon="reset" label="ابدأ المجموعة من الصفر" onClick={reset} disabled={inSet === 0} />
          {mode !== 'hour' && (
            <Button className="tb-opt" onClick={() => setOption({ range: nextOf(RANGES, opts.range) })} aria-label={`المدى ${opts.range}، اضغط للتغيير`}>
              {`المدى ${opts.range}`}
            </Button>
          )}
          <Button className="tb-opt" onClick={() => { const g = nextOf(GOALS, opts.goal); setOption({ goal: g }); say(`هدف التسبيح اليومي: ${g}`); }} aria-label={`هدف اليوم ${opts.goal}، اضغط للتغيير`}>
            {`الهدف ${opts.goal}`}
          </Button>
          <button type="button" role="switch" aria-checked={opts.vibrate} className="tb-switch" onClick={() => setOption({ vibrate: !opts.vibrate })}>
            <span>الاهتزاز</span>
            <i aria-hidden="true" />
          </button>
        </div>
        {toast && <p className="tb-toast" role="status">{toast}</p>}
      </div>

      <Sheet open={picker} title="اختر الذكر" onClose={() => setPicker(false)}>
        <ul className="tb-pick">
          {slot != null && (
            <li>
              <button type="button" className="tb-pick-hour" aria-pressed={mode === 'hour'} onClick={() => pick('hour')}>
                <small>ذكر هذه الساعة · {hourCount(rec, slot)} من {HOUR_TARGET}</small>
                <span>{hourDhikrOf(slot, HOURS)?.t}</span>
              </button>
            </li>
          )}
          {PHRASES.map((p, i) => (
            <li key={p}>
              <button type="button" aria-pressed={mode === i} onClick={() => pick(i)}>
                <span>{p}</span>
                <small>{rec.tsb[String(i)] ?? 0}</small>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </PageShell>
  );
}
