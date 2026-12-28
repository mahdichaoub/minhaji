// «عدّاد التسبيح» (step S06): a counter that fits one screen (R12), sets of 33/100/1000, a daily goal,
// the last 7 days and the streak, and the hour dhikr as a category (must-keep, v23).
// Kept from v23 (reference/v23/index.html 1126–1146 view, 2497–2520 logic, 2564 week). Every tap counts and is saved at once (R03).
// S20 (match v23): the phrase chips, the big phrase, the session stopwatch (it changes every second, so R18 allows it;
// it stops while the app is hidden), the gold number, the 5-icon bar, the pulse, pop and set-complete tick.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { dayAndPeriod } from '../../core/day';
import type { CityId, PrayerOffsets } from '../../core/prayer-times';

const NO_OFFSETS: PrayerOffsets = {};
import {
  addHour, addPhrase, askedSlot, dayTotal, GOALS, HOUR_TARGET, hourCount, hourDhikrOf, hourSlot, nextOf, RANGES, setDone, setKey, setOf,
  weekOf, type TasbihDay,
} from '../../core/tasbih';
import { dayKey } from '../../core/time';
import { adhkarLists } from '../../content';
import type { Store } from '../../storage/store';
import {
  loadTasbihDay, loadTasbihOptions, saveTasbihDay, saveTasbihOptions, tasbihDayKeys, type TasbihOptions,
} from '../../storage/tasbih';
import { IconButton, PageShell, useBackLayer, useCelebrate } from '../../ui';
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

/** v23's session stopwatch (tsTick): 00:00:00 from when the counter opens or is reset, once a second while shown. */
function useStopwatch(still: boolean): [string, () => void] {
  const [t0, setT0] = useState(() => Date.now());
  const [, setTick] = useState(0);
  useEffect(() => {
    if (still) return;
    let t: ReturnType<typeof setInterval> | undefined;
    const arm = () => {
      clearInterval(t);
      if (!document.hidden) t = setInterval(() => setTick((n) => n + 1), 1000);
      setTick((n) => n + 1);
    };
    arm();
    document.addEventListener('visibilitychange', arm);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', arm); };
  }, [still, t0]);
  const sec = still ? 0 : Math.max(0, Math.floor((Date.now() - t0) / 1000));
  const shown = [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60].map((x) => String(x).padStart(2, '0')).join(':');
  return [shown, () => setT0(Date.now())];
}

/** Restart a one-shot CSS animation on an element (v23: remove the class, read the layout, add it again). */
function replay(el: Element | null, cls: string) {
  if (!el) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
}

/** True when the phone or the app asks for no motion (R17). */
function stillMotion(): boolean {
  if (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduce') return true;
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** v23's set-complete celebration (tsCelebrate, reference lines 2428–2437): the tick, the number flying up and coming
 *  back, 26 gold sparks bursting from the middle, and a wide glow round the Press button. */
function celebrate(chk: HTMLElement | null, num: HTMLElement | null, fx: HTMLElement | null, orb: HTMLElement | null) {
  replay(chk, 'is-on');
  if (stillMotion()) return;
  const can = (el: HTMLElement | null): el is HTMLElement => !!el && typeof el.animate === 'function';
  if (can(num)) {
    num.animate([
      { transform: 'scale(1)', opacity: 1, filter: 'none' },
      { transform: 'translateY(-18px) scale(1.25)', opacity: 1, offset: 0.35 },
      { transform: 'translateY(-90px) scale(1.9)', opacity: 0, filter: 'blur(2px)' },
    ], { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)' });
    setTimeout(() => num.animate([{ transform: 'translateY(36px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.16,1,.3,1)' }), 1250);
  }
  if (fx) {
    fx.replaceChildren();
    const N = 26;
    for (let i = 0; i < N; i++) {
      const sp = document.createElement('i');
      if (i % 3 === 0) sp.className = 'is-round';
      fx.appendChild(sp);
      if (!can(sp)) continue;
      const ang = (i / N) * Math.PI * 2 + Math.random() * 0.3;
      const dist = 90 + Math.random() * 90;
      const sc = 0.6 + Math.random() * 1.1;
      sp.animate([
        { transform: 'translate(0,0) scale(.2) rotate(0)', opacity: 1 },
        { transform: `translate(${Math.cos(ang) * dist * 0.6}px,${Math.sin(ang) * dist * 0.6}px) scale(${sc}) rotate(${Math.floor(Math.random() * 180)}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist + 30}px) scale(0) rotate(240deg)`, opacity: 0 },
      ], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.16,1,.3,1)', delay: Math.random() * 120, fill: 'forwards' });
    }
    setTimeout(() => fx.replaceChildren(), 1900);
  }
  if (can(orb)) orb.animate([{ boxShadow: '0 0 0 0 var(--gold-hi)' }, { boxShadow: '0 0 0 60px transparent' }], { duration: 900, easing: 'ease-out' });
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
  /** open on the hour dhikr (from «ورد اليوم» or «ما لم أنجزه»); a number: the dhikr of that hour (from its alert) */
  hour?: boolean | number;
  city?: CityId;
  /** Minutes added to each prayer time («الإعدادات», S10). */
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
  const [hourMode, setHourMode] = useState(startHour !== false);
  // D-HOUR-HOLD-1: the hour whose dhikr is on the page. A new hour (or a prayer's time) takes its place only when it is not
  // being counted and did not come from its alert; the chip goes to the hour now at any time.
  const asked = typeof startHour === 'number' ? startHour : null;
  const [held, setHeld] = useState(() => {
    const at = askedSlot(asked, now, times);
    return { slot: at, now: slot, day: todayKey, alert: asked != null && at === asked };
  });
  let hour = held.slot;
  if (held.now !== slot || held.day !== todayKey) {
    const said = hourCount(rec, hour);
    const stay = hourMode && held.day === todayKey && hour != null && (held.alert || (said > 0 && said < HOUR_TARGET));
    if (!stay) hour = slot;
    setHeld({ slot: hour, now: slot, day: todayKey, alert: stay && held.alert });
  }
  const mode: 'hour' | number = hourMode && hour != null ? 'hour' : opts.phrase;
  const [time, restartTime] = useStopwatch(fixedNow != null);
  const pressRef = useRef<HTMLButtonElement>(null);
  const numRef = useRef<HTMLElement>(null);
  const chkRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<HTMLDivElement>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  // v23 has one message bar for the whole app (`celebrate`): it slides up, buzzes and goes after 3.5 s
  const [note, say] = useCelebrate({ vibrate: false });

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
  const count = mode === 'hour' ? hourCount(rec, hour) : rec.tsb[String(mode)] ?? 0;
  const key = setKey(mode, hour);
  const { inSet, set } = setOf(count, rec.off[key] ?? 0, range);
  const name = mode === 'hour' ? (hourDhikrOf(hour!, HOURS)?.t ?? '') : PHRASES[mode] ?? '';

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
    if (mode === 'hour' && hour != null) {
      const r = addHour(before, hour);
      d = r.day;
      hourReached = r.reached;
    } else d = addPhrase(before, mode as number);
    save(d);
    const c = mode === 'hour' ? hourCount(d, hour) : d.tsb[String(mode)] ?? 0;
    const finished = setDone(c, d.off[key] ?? 0, range);
    if (opts.vibrate) buzz(finished ? [60, 80, 60] : 8);
    replay(pressRef.current, 'is-pulse');
    const goalReached = b4 < opts.goal && dayTotal(d) >= opts.goal;
    if (finished || hourReached || goalReached) celebrate(chkRef.current, numRef.current, fxRef.current, pressRef.current);
    else if (!stillMotion()) replay(numRef.current, 'is-roll');
    if (hourReached) say(`أتممت ${HOUR_TARGET} من ذكر هذه الساعة، تقبّل الله منك`);
    else if (finished) say(`أتممت ${range} من «${name}»، تقبّل الله منك`);
    if (b4 < opts.goal && dayTotal(d) >= opts.goal) say(`بلغت هدف اليوم: ${opts.goal} ذكر، تقبّل الله منك 🤍`);
  };

  const reset = () => {
    const d = recRef.current;
    save({ ...d, off: { ...d.off, [key]: count } });
    restartTime();
  };

  const pick = (m: 'hour' | number) => {
    if (m === 'hour') {
      setHourMode(true);
      setHeld({ slot, now: slot, day: todayKey, alert: false });
    } else { setHourMode(false); setOption({ phrase: m }); }
  };

  return (
    <PageShell title="عدّاد التسبيح" page="tasbih" onNavigate={onNavigate}>
      <div className={`tb ${mode === 'hour' ? 'is-hour' : ''}`} data-testid="tasbih">
        {saveFailed && <p className="tb-warn" role="alert">لم يُحفظ آخر تغيير. تأكّد من مساحة الهاتف.</p>}
        <p className="tb-meta">
          <span>المجموعة: <b data-testid="tb-set">{set}</b></span>
          <span>المدى: <b>{range}</b></span>
        </p>
        {/* v23's phrase chips (renderTsb, reference line 2507): the hour dhikr first while its hour runs, then the phrases. */}
        <div className="tb-chips" role="group" aria-label="اختر الذكر" data-testid="tb-chips">
          {slot != null && (
            <button type="button" className="tb-chip-hour" aria-pressed={mode === 'hour' && hour === slot} onClick={() => pick('hour')}>
              <i aria-hidden="true">◷</i>ذكر الساعة <em>{hourCount(rec, slot)}/{HOUR_TARGET}</em>
            </button>
          )}
          {PHRASES.map((p, i) => (
            <button type="button" key={p} aria-pressed={mode === i} onClick={() => pick(i)}>{p}</button>
          ))}
        </div>
        <p className="tb-say" data-testid="tb-say">{name}</p>
        <span className="tb-time" data-testid="tb-time" aria-label={`مدة الجلسة ${time}`}>{time}</span>
        <div className="tb-orb-box">
          {/* v23's dial (reference line 1134, tsBeads line 2613): 33 beads that slide one bead per press, the day's
              target as the ring around them, the gold number in the middle, and the tick when a set is complete. */}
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
              <circle className="tb-prog-fill" cx="60" cy="60" r="55" pathLength="100" strokeDasharray={`${Math.min(100, (total / opts.goal) * 100).toFixed(1)} 100`} transform="rotate(-90 60 60)" />
            </svg>
            <b className="tb-num" ref={numRef} data-testid="tb-count" aria-live="polite">{String(inSet).padStart(3, '0')}</b>
            <div className="tb-check" ref={chkRef} aria-hidden="true" onAnimationEnd={(e) => { if (e.target === e.currentTarget) e.currentTarget.classList.remove('is-on'); }}>
              <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" /><path d="M19 33l9 9 17-19" /></svg>
            </div>
            <div className="tb-fx" ref={fxRef} aria-hidden="true" />
          </div>
        </div>
        <p className="tb-goal" data-testid="tb-goal">
          هدف اليوم: <b>{total}</b> من {opts.goal}{total >= opts.goal ? ' ✓' : ''}
        </p>
        <div className="tb-track">
          <button
            type="button"
            ref={pressRef}
            className="tb-press"
            aria-label={`${name}: ${inSet} من ${range}، اضغط مع كل ذكر`}
            onClick={tap}
            onAnimationEnd={(e) => { if (e.animationName === 'tb-pulse') e.currentTarget.classList.remove('is-pulse'); }}
            data-testid="tb-orb"
          >
            اضغط
          </button>
        </div>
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
        {/* v23's bar of five round buttons (reference lines 1138–1144), in its order. */}
        <div className="tb-bar" data-testid="tb-bar">
          <div>
            <IconButton icon="reset" label="ابدأ العدّ من الصفر" onClick={reset} />
            <IconButton icon="range" label={`المدى ${opts.range}، اضغط للتغيير`} onClick={() => setOption({ range: nextOf(RANGES, opts.range) })} />
            <IconButton icon="target" label={`هدف اليوم ${opts.goal}، اضغط للتغيير`} onClick={() => { const g = nextOf(GOALS, opts.goal); setOption({ goal: g }); say(`هدف التسبيح اليومي: ${g}`); }} />
            <IconButton icon="vibrate" label="الاهتزاز" aria-pressed={opts.vibrate} onClick={() => setOption({ vibrate: !opts.vibrate })} />
            <IconButton icon="stats" label="الإحصاءات" onClick={() => onNavigate('progress')} />
          </div>
        </div>
        {note}
      </div>
    </PageShell>
  );
}
