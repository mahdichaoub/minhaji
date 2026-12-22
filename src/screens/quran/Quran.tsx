// «المصحف» (step S07): the index (khatma card, page look, last reading and bookmark, surahs and juz)
// and the mushaf page by page, with a 2-second hold for the bookmark, a return to the exact place,
// and the khatma's daily target; a tap on an ayah opens its tafsir (D-TAFSIR-1). Kept from v23 (reference/v23/index.html 2442–2495, 2537–2541, 2084–2095, 2913–2931).
// The Quran text is in the app and loads when the page opens (MK9.1: works offline). Every change is saved at once (R03).
import { useEffect, useMemo, useRef, useState } from 'react';
import { dayAndPeriod } from '../../core/day';
import type { CityId } from '../../core/prayer-times';
import {
  clampPage, DWELL_MS, firstOfPage, isRead, juzOfPage, KHATMA_DAYS, khatmaCount, khatmaPercent, khatmaTarget, markRead,
  markUnread, PAGES, pageOf, resumePlace, searchSurahs, SIZE_MAX, SIZE_MIN, surahOfPage, type Khatma, type Place, type QuranDay,
} from '../../core/quran';
import { AUTO_SPEEDS, autoNext, ayahMs, nextSpeed, pageAyat, SPEED_NAMES, startIndex } from '../../core/quran-auto';
import { dayKey } from '../../core/time';
import { loadQuran, TAFSIR_IDS, TAFSIR_INFO, type QuranData } from '../../content';
import type { Store } from '../../storage/store';
import {
  loadKhatma, loadLast, loadMark, loadQuranDay, loadQuranOptions, saveKhatma, saveLast, saveMark, saveQuranDay, saveQuranOptions,
  type QuranMark, type QuranOptions,
} from '../../storage/quran';
import { Button, cssVars, IconButton, PageShell, PALETTES, useBackLayer, useCelebrate } from '../../ui';
import { QuranPage } from './QuranPage';
import { QuranPager } from './QuranPager';
import { TafsirSheet } from './TafsirSheet';
import './quran.css';
import { tajwid } from '../../tajwid';

export const TOAST_MS = 3500;

/** The page look keeps its own colours whatever the app's look: كريمي = the light palette, ليلي = the night one. */
const PAGE_COLOURS = (['light', 'night'] as const).map((look) => {
  const all = cssVars(look);
  return Object.fromEntries(Object.keys(PALETTES[look]).map((k) => {
    const v = '--' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
    return [v, all[v]!];
  }).concat([['--medal', all['--medal']!], ['--band', all['--band']!]]));
});
/** How long «ابدأ ختمة جديدة» waits for its second tap. */
export const CONFIRM_MS = 4000;

/** The automatic reading: on or off, paused by a tap, and the ayah of the page it is on. */
interface Auto { on: boolean; paused: boolean; idx: number; pg: number }
const AUTO_OFF: Auto = { on: false, paused: false, idx: 0, pg: 0 };

type WakeLockSentinelLike = { release: () => Promise<void> };
/** Keeps the screen on while the automatic reading runs (the phone's own Screen Wake Lock; no library). */
function useScreenOn(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const wl = (typeof navigator !== 'undefined' ? (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinelLike> } }).wakeLock : undefined);
    if (!wl) return;
    let lock: WakeLockSentinelLike | null = null;
    let live = true;
    wl.request('screen').then((l) => { if (live) lock = l; else void l.release().catch(() => {}); }).catch(() => { /* refused: the screen may sleep */ });
    return () => { live = false; if (lock) void lock.release().catch(() => {}); };
  }, [on]);
}

function buzz(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch {
    /* some browsers refuse; nothing to do */
  }
}

export function Quran({
  store,
  onNavigate,
  onBack,
  start,
  startPage,
  onIndex = false,
  city = 'marrakech',
  now: fixedNow,
}: {
  store: Store;
  onNavigate: (page: string) => void;
  onBack: () => void;
  /** open at this surah and ayah (a Quran link on a worship card) */
  start?: Place;
  /** open at the top of this page (v23 «أكمل من صفحة N» on the Quran wird, S25) */
  startPage?: number;
  /** D-TAJWID-MUSHAF-1: open on the index (back from «دروس التجويد»), not where the reader left off */
  onIndex?: boolean;
  city?: CityId;
  /** For tests; otherwise the time now. */
  now?: Date;
}) {
  useBackLayer(true, onBack);
  const now = fixedNow ?? new Date();
  const todayKey = dayKey(dayAndPeriod(now, city).day);

  const [q, setQ] = useState<QuranData | null>(null);
  const [failed, setFailed] = useState(false);
  const [opts, setOpts] = useState<QuranOptions>(() => loadQuranOptions(store));
  const [mark, setMark] = useState<QuranMark | null>(() => loadMark(store));
  const [k, setK] = useState<Khatma>(() => loadKhatma(store));
  const [day, setDay] = useState<QuranDay>(() => loadQuranDay(store, todayKey));
  const kRef = useRef({ k, day });
  kRef.current = { k, day };
  const [view, setView] = useState<'index' | 'read'>('index');
  const [page, setPage] = useState(1);
  const [flash, setFlash] = useState<Place | null>(null);
  const [tab, setTab] = useState<'s' | 'j'>('s');
  const [query, setQuery] = useState('');
  const [goTo, setGoTo] = useState('');
  const [confirmNew, setConfirmNew] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [auto, setAuto] = useState<Auto>(AUTO_OFF);
  /** the ayah whose tafsir sheet is open (D-TAFSIR-1) */
  const [tafsirAt, setTafsirAt] = useState<Place | null>(null);
  // v23 has one message bar for the whole app (`celebrate`): it slides up, buzzes and goes after 3.5 s
  const [note, say] = useCelebrate();
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { clearTimeout(confirmTimer.current); }, []);
  const saved = (r: { ok: boolean }) => { if (!r.ok) setSaveFailed(true); };

  // Back from a page goes to the index first (R14), then Home.
  useBackLayer(view === 'read', () => setView('index'));

  /** Opens a page; `at` = the ayah to bring into view. Saves it as the last reading. */
  const open = (data: QuranData, n: number, at: Place | null) => {
    const pg = clampPage(n);
    setPage(pg);
    setFlash(at);
    setView('read');
    const p = at ?? firstOfPage(data, pg);
    saved(saveLast(store, { pg, s: p.s, a: p.a, n: data.s[p.s - 1]!.n, t: Date.now() }));
  };

  // Load the Quran, then open where the reader left off (the bookmark if newer, else the exact last place), or the index.
  useEffect(() => {
    let live = true;
    loadQuran()
      .then((data) => {
        if (!live) return;
        setQ(data);
        if (start) { open(data, pageOf(data, start.s, start.a), start.a > 1 ? start : null); return; }
        if (startPage) { open(data, clampPage(startPage), null); return; }
        if (onIndex) return;
        const r = resumePlace(loadMark(store), loadLast(store));
        if (r) open(data, r.pg, r.s && r.a ? { s: r.s, a: r.a } : null);
      })
      .catch(() => live && setFailed(true));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setOption = (o: Partial<QuranOptions>) => {
    const next = { ...opts, ...o };
    setOpts(next);
    saved(saveQuranOptions(store, next));
  };

  const read = (n: number) => {
    const r = markRead(kRef.current.k, kRef.current.day, n, todayKey, opts.days);
    if (r.k === kRef.current.k && r.d === kRef.current.day) return;
    kRef.current = { k: r.k, day: r.d };
    setK(r.k);
    setDay(r.d);
    saved(saveKhatma(store, r.k));
    saved(saveQuranDay(store, todayKey, r.d));
    buzz(12);
    if (r.event === 'khatma') say('ختمتَ القرآن كاملاً، تقبّل الله منك');
    else if (r.event === 'target') say(`أتممت ورد الختمة اليوم: ${r.d.pg.length} صفحة، بارك الله فيك`);
  };
  const unread = (n: number) => {
    const r = markUnread(kRef.current.k, kRef.current.day, n);
    kRef.current = { k: r.k, day: r.d };
    setK(r.k);
    setDay(r.d);
    saved(saveKhatma(store, r.k));
    saved(saveQuranDay(store, todayKey, r.d));
  };

  // A page you stay on for 25 seconds, screen on, counts as read (v23 `qDwell`). One timer, stopped when you leave (R18).
  const pageRead = isRead(k, page);
  useEffect(() => {
    if (view !== 'read' || !q || pageRead) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const arm = () => { clearTimeout(t); if (!document.hidden) t = setTimeout(() => read(page), DWELL_MS); };
    arm();
    document.addEventListener('visibilitychange', arm);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', arm); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, page, q, pageRead]);

  const setBookmark = (data: QuranData, p: Place, pg: number) => {
    const m = { s: p.s, a: p.a, pg, t: Date.now() };
    setMark(m);
    saved(saveMark(store, m));
    buzz(15);
    return m;
  };

  const step = (d: 1 | -1) => {
    if (!q) return;
    const n = page + d;
    if (n < 1 || n > PAGES) return;
    open(q, n, null);
  };

  // Automatic reading (D-AUTO-1): one ayah after another at the chosen speed, then the next page.
  const ayat = useMemo(() => (q && view === 'read' ? pageAyat(q, page) : []), [q, view, page]);
  // A page turn, by hand or by the reading itself, starts at the page's first ayah.
  const autoIdx = auto.pg === page ? auto.idx : 0;
  useEffect(() => { if (view !== 'read') { setAuto(AUTO_OFF); setTafsirAt(null); } }, [view]);
  // The app going to the background pauses the reading.
  useEffect(() => {
    if (!auto.on) return;
    const hide = () => { if (document.hidden) setAuto((a) => ({ ...a, paused: true })); };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [auto.on]);
  const running = auto.on && !auto.paused && view === 'read';
  useScreenOn(running);
  const reading = auto.on ? ayat[autoIdx] ?? null : null;
  useEffect(() => {
    if (!running || !q || !reading) return;
    // The place is saved as the reading goes.
    saved(saveLast(store, { pg: page, s: reading.s, a: reading.a, n: q.s[reading.s - 1]!.n, t: Date.now() }));
    const t = setTimeout(() => {
      const nx = autoNext(ayat.length, autoIdx, page);
      if (nx.kind === 'ayah') setAuto((a) => ({ ...a, idx: nx.idx, pg: page }));
      else if (nx.kind === 'page') open(q, nx.page, null);
      else { setAuto(AUTO_OFF); say('وصلتَ إلى آخر المصحف'); }
    }, ayahMs(reading.text, opts.speed));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, reading, opts.speed]);
  const startAuto = () => {
    if (!q) return;
    const l = loadLast(store);
    setAuto({ on: true, paused: false, pg: page, idx: startIndex(ayat, l && l.pg === page ? { s: l.s, a: l.a } : null) });
  };
  const togglePause = () => setAuto((a) => (a.on ? { ...a, paused: !a.paused } : a));

  const target = khatmaTarget(k, day, todayKey, opts.days);
  const count = khatmaCount(k);
  const last = useMemo(() => (view === 'index' ? loadLast(store) : null), [view, store]);
  const surahs = useMemo(() => (q ? searchSurahs(q, query) : []), [q, query]);

  // Tafsir (D-TAFSIR-1): the sheet follows the ayah; stepping onto another page turns the mushaf there.
  const openTafsir = (p: Place) => {
    setTafsirAt(p);
    if (!opts.tafsirSeen) setOption({ tafsirSeen: true });
  };
  const moveTafsir = (p: Place) => {
    setTafsirAt(p);
    if (q && pageOf(q, p.s, p.a) !== page) open(q, pageOf(q, p.s, p.a), p);
  };

  const newKhatma = () => {
    if (!confirmNew) {
      setConfirmNew(true);
      clearTimeout(confirmTimer.current);
      confirmTimer.current = setTimeout(() => setConfirmNew(false), CONFIRM_MS);
      return;
    }
    clearTimeout(confirmTimer.current);
    setConfirmNew(false);
    const nk = { b: '0'.repeat(PAGES), n: k.n, st: null };
    kRef.current = { ...kRef.current, k: nk };
    setK(nk);
    saved(saveKhatma(store, nk));
    say('بدأت ختمة جديدة، يسّرها الله لك');
  };

  const sizeButtons = (
    <>
      <IconButton
        icon={running ? 'pause' : 'play'}
        className={auto.on ? 'is-on' : ''}
        label={running ? 'إيقاف مؤقت' : auto.on ? 'متابعة القراءة' : 'قراءة تلقائية'}
        aria-pressed={running}
        data-testid="quran-auto"
        onClick={() => (auto.on ? togglePause() : startAuto())}
      />
      {running ? (
        // D-EASY-11: while it reads, the speed takes the place of the letter size; paused, the size is back
        <button type="button" className="ibtn qr-speed" data-testid="quran-speed" aria-label={`سرعة القراءة: ${SPEED_NAMES[opts.speed]}. اضغط لتغييرها`}
          onClick={() => setOption({ speed: nextSpeed(opts.speed) })}>{SPEED_NAMES[opts.speed]}</button>
      ) : (<>
        <IconButton icon="minus" label="تصغير الخط" disabled={opts.size <= SIZE_MIN} onClick={() => setOption({ size: Math.max(SIZE_MIN, opts.size - 2) })} />
        <IconButton icon="plus" label="تكبير الخط" disabled={opts.size >= SIZE_MAX} onClick={() => setOption({ size: Math.min(SIZE_MAX, opts.size + 2) })} />
      </>)}
    </>
  );

  return (
    <PageShell title="المصحف" page="quran" onNavigate={onNavigate} actions={view === 'read' ? sizeButtons : <IconButton icon="settings" label="إعدادات المصحف" onClick={() => onNavigate('settings:quran')} />}>
      <div className={`qr ${view === 'read' ? 'is-read' : 'is-index'}`} data-testid="quran" data-view={view}>
        {saveFailed && <p className="qr-warn" role="alert">لم يُحفظ آخر تغيير. تأكّد من مساحة الهاتف.</p>}
        {failed ? (
          <p className="qr-warn" role="alert">تعذّر فتح المصحف الآن. أغلق الصفحة وافتحها مرة أخرى.</p>
        ) : !q ? (
          <p className="qr-loading" role="status">جارٍ فتح المصحف…</p>
        ) : view === 'read' ? (
          <div className="qr-read" style={PAGE_COLOURS[opts.theme === 'night' ? 1 : 0]} data-theme={opts.theme}>
            <QuranPager page={page} pages={PAGES} onPage={(n) => open(q, n, null)}>
              {(n, current) => (
                <QuranPage
                  q={q}
                  page={n}
                  current={current}
                  size={opts.size}
                  red={opts.red}
                  mark={mark}
                  marked={mark?.pg === n}
                  flash={current ? flash : null}
                  turn={null}
                  onHold={(p) => {
                    setBookmark(q, p, pageOf(q, p.s, p.a));
                    buzz([40, 60, 40]);
                    say(`حُفظ موضعك: سورة ${q.s[p.s - 1]!.n}، الآية ${p.a}. ستفتح هنا في المرة القادمة`);
                  }}
                  onSwipe={step}
                  onPlace={(p) => saved(saveLast(store, { pg: n, s: p.s, a: p.a, n: q.s[p.s - 1]!.n, t: Date.now() }))}
                  reading={current ? reading ?? tafsirAt : null}
                  onTap={current && auto.on ? togglePause : undefined}
                  onAyahTap={current ? openTafsir : undefined}
                />
              )}
            </QuranPager>
            {!opts.tafsirSeen && !auto.on && (
              <p className="qr-tip" data-testid="tafsir-tip">اضغط على أي آية لتقرأ تفسيرها · اضغط ثانيتين للعلامة</p>
            )}
            <TafsirSheet
              q={q}
              at={tafsirAt}
              chosen={opts.tafsir}
              pageColours={PAGE_COLOURS[opts.theme === 'night' ? 1 : 0]!}
              onChoose={(id) => setOption({ tafsir: id })}
              onMove={moveTafsir}
              onClose={() => setTafsirAt(null)}
            />
            {/* Only the play button in the header while reading (Mahdi, 22:50: the bar was too much); its name says the state. The speed is beside it while it reads, and on the index. */}
            <nav className="qr-bar" aria-label="صفحات المصحف">
              <IconButton icon="prev" label="الصفحة السابقة" disabled={page <= 1} onClick={() => step(-1)} />
              <button type="button" className="qr-info" onClick={() => setView('index')} aria-label={`صفحة ${page}، الجزء ${juzOfPage(q, page)}، الختمة ${khatmaPercent(k)}%. افتح الفهرس`}>
                <b>صفحة {page}</b>
                <small>الجزء {juzOfPage(q, page)} · ختمة {khatmaPercent(k)}%</small>
              </button>
              <IconButton
                icon="check"
                className={pageRead ? 'is-on' : ''}
                label={pageRead ? 'قرأتُ هذه الصفحة ✓، اضغط للتراجع' : 'قرأتُ هذه الصفحة'}
                aria-pressed={pageRead}
                onClick={() => (pageRead ? unread(page) : read(page))}
              />
              <IconButton
                icon="bookmark"
                className={mark?.pg === page ? 'is-on' : ''}
                label={mark?.pg === page ? 'إزالة العلامة من هذه الصفحة' : 'ضع علامة على هذه الصفحة'}
                aria-pressed={mark?.pg === page}
                onClick={() => {
                  if (mark?.pg === page) { setMark(null); saved(saveMark(store, null)); say('أُزيلت العلامة'); }
                  else { setBookmark(q, firstOfPage(q, page), page); say(`وُضعت العلامة على صفحة ${page}`); }
                }}
              />
              <IconButton icon="next" label="الصفحة التالية" disabled={page >= PAGES} onClick={() => step(1)} />
            </nav>
          </div>
        ) : (
          <div className="qr-index" data-testid="quran-index">
            <section className="card qr-khatma" aria-labelledby="qk-h" data-testid="quran-khatma">
              <div className="qr-kh">
                <h2 id="qk-h">ختمتي{k.n ? ` رقم ${k.n + 1}` : ''}</h2>
                <span className="num">{count} / {PAGES}</span>
              </div>
              <div className="qr-pbar" aria-hidden="true"><i style={{ width: `${(count / PAGES) * 100}%` }} /></div>
              <p data-testid="quran-target">
                قرأت اليوم <b>{day.pg.length}</b> صفحة من <b>{target}</b> · لتختم في {opts.days} يوماً
                {k.n ? ` · ختمات مكتملة: ${k.n}` : ''}
              </p>
              <div className="qr-chips" role="group" aria-label="مدة الختمة بالأيام">
                {KHATMA_DAYS.map((d) => (
                  <button key={d} type="button" aria-pressed={opts.days === d} aria-label={`${d} يوماً`} onClick={() => setOption({ days: d })}>
                    {d}
                  </button>
                ))}
              </div>
              {count > 0 && (
                <Button className="qr-new" onClick={newKhatma}>
                  {confirmNew ? 'اضغط مرة أخرى لتأكيد بدء ختمة جديدة' : 'ابدأ ختمة جديدة'}
                </Button>
              )}
            </section>

            <div className="qr-look" role="group" aria-label="مظهر المصحف">
              <button type="button" aria-pressed={opts.theme === 'cream'} onClick={() => setOption({ theme: 'cream' })}>كريمي</button>
              <button type="button" aria-pressed={opts.theme === 'night'} onClick={() => setOption({ theme: 'night' })}>ليلي</button>
              <button type="button" role="switch" aria-checked={opts.red} className="qr-switch" onClick={() => setOption({ red: !opts.red })}>
                <span>لفظ الجلالة بالأحمر</span>
                <i aria-hidden="true" />
              </button>
            </div>

            <div className="qr-autospeed" role="group" aria-labelledby="qa-h" data-testid="quran-auto-speed">
              <span id="qa-h">سرعة القراءة التلقائية</span>
              <div className="qr-chips">
                {AUTO_SPEEDS.map((sp) => (
                  <button key={sp} type="button" aria-pressed={opts.speed === sp} onClick={() => setOption({ speed: sp })}>
                    {SPEED_NAMES[sp]}
                  </button>
                ))}
              </div>
            </div>

            <div className="qr-autospeed qr-tafsir" role="group" aria-labelledby="qt-h" data-testid="quran-tafsir">
              <span id="qt-h">التفسير عند الضغط على آية</span>
              <div className="qr-chips">
                {TAFSIR_IDS.map((id) => (
                  <button key={id} type="button" aria-pressed={opts.tafsir === id} onClick={() => setOption({ tafsir: id })}>
                    {TAFSIR_INFO[id].short}
                  </button>
                ))}
              </div>
            </div>

            <div className="qr-cards">
              {last ? (
                <button type="button" className="qr-card is-main" onClick={() => open(q, last.pg, last.s && last.a ? { s: last.s, a: last.a } : null)}>
                  <small>آخر قراءة</small>
                  <b>{q.s[(last.s || surahOfPage(q, last.pg)) - 1]!.n}</b>
                  <span>صفحة {last.pg} · أكمل ←</span>
                </button>
              ) : (
                <button type="button" className="qr-card is-main" onClick={() => open(q, 1, null)}>
                  <small>ابدأ القراءة</small>
                  <b>{q.s[0]!.n}</b>
                  <span>صفحة 1</span>
                </button>
              )}
              <button type="button" className="qr-card" disabled={!mark} onClick={() => mark && open(q, mark.pg, { s: mark.s, a: mark.a })}>
                <small>العلامة</small>
                <b>{mark ? q.s[mark.s - 1]!.n : 'لا علامة بعد'}</b>
                <span>{mark ? `الآية ${mark.a} · صفحة ${mark.pg}` : 'اضغط على آية ثانيتين'}</span>
              </button>
            </div>

            {/* D-TAJWID-MUSHAF-1 (Mahdi, 21 Dec 2026): the tajwid lessons live in the Mushaf */}
            {tajwid.on && <tajwid.Tile store={store} className="qr-card qr-tj" onOpen={() => onNavigate(tajwid.page)} />}

            <div className="qr-tabs" role="group" aria-label="الفهرس">
              <button type="button" aria-pressed={tab === 's'} onClick={() => setTab('s')}>السور</button>
              <button type="button" aria-pressed={tab === 'j'} onClick={() => setTab('j')}>الأجزاء</button>
            </div>

            {tab === 's' ? (
              <>
                <form
                  className="qr-go"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const n = Number(goTo);
                    if (Number.isInteger(n) && n >= 1 && n <= PAGES) open(q, n, null);
                  }}
                >
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={PAGES}
                    value={goTo}
                    onChange={(e) => setGoTo(e.target.value)}
                    placeholder={`اذهب إلى صفحة (1 – ${PAGES})`}
                    aria-label="رقم الصفحة"
                  />
                  <Button type="submit" kind="primary">اذهب</Button>
                </form>
                <input
                  className="qr-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث باسم السورة أو رقمها"
                  aria-label="بحث في السور"
                />
                <ul className="qr-list" aria-label="السور">
                  {surahs.map((i) => {
                    const su = q.s[i - 1]!;
                    const pg = pageOf(q, i, 1);
                    return (
                      <li key={i}>
                        <button type="button" className="qr-row" onClick={() => open(q, pg, firstOfPage(q, pg).s === i ? null : { s: i, a: 1 })}>
                          <span className="qr-n num" aria-hidden="true">{i}</span>
                          <span className="qr-t">
                            <b>{su.n}</b>
                            <small>{su.t === 'م' ? 'مكية' : 'مدنية'} · {su.v.length} آية</small>
                          </span>
                          <em>صفحة {pg}</em>
                        </button>
                      </li>
                    );
                  })}
                  {surahs.length === 0 && <li className="qr-none">لا نتائج.</li>}
                </ul>
              </>
            ) : (
              <ul className="qr-list" aria-label="الأجزاء">
                {q.j.map(([s, a], i) => {
                  const pg = pageOf(q, s, a);
                  return (
                    <li key={i}>
                      <button type="button" className="qr-row" onClick={() => open(q, pg, a > 1 ? { s, a } : null)}>
                        <span className="qr-n num" aria-hidden="true">{i + 1}</span>
                        <span className="qr-t">
                          <b>الجزء {i + 1}</b>
                          <small>يبدأ من سورة {q.s[s - 1]!.n} · الآية {a}</small>
                        </span>
                        <em>صفحة {pg}</em>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
        {note}
      </div>
    </PageShell>
  );
}
