// «برنامجي» (step S10): three tabs (the third, «وقتي», is S30: TimeTab.tsx). «أذكاري وبرنامجي»: your own dhikr (added in two cards: 1. the dhikr, 2. how many and
// when), then each prayer time's acts to switch on or off and count, with the library adhkar you added.
// «الصلاة والتنبيهات»: the city, the hijri correction, the minutes for each prayer, the phone reminders (S14, in the
// Android app only), the colours and the backup file (S15).
// Kept from v23 (reference/v23/index.html 800–803, 1918–1975, 2205–2226, 2882–2903). The ready texts and the «متى؟»
// words come from src/content/programme.json. Saved as `prog.v1` and `settings.v1`.
import { versionLine } from '../../build-info';
import { useMemo, useState, type ReactNode } from 'react';
import { periods, programmeWords, type ScheduleItem } from '../../content';
import { hijriLabel } from '../../core/hijri';
import { CITIES, isKnownCity, placeName, prayerTimes, type CityId, type KnownCity, type PrayerKey } from '../../core/prayer-times';
import {
  canHide, countOf, deleteMy, myError, PRAYER_KEYS, removeAdded, saveMy, setCount, setShown, toggleMy, whenWords, LIBRARY,
  type MyDhikr, type MyWhen, type Programme as Prog,
} from '../../core/programme';
import { formatTime } from '../../core/time';
import { PRAYER_NAMES } from '../../core/time-words';
import { loadProgramme, saveProgramme, type LookSetting, type Settings } from '../../storage/programme';
import type { Store } from '../../storage/store';
import { Button, Deck, IconButton, PageShell, useBackLayer, useDeckSwap } from '../../ui';
import { nextPrayer } from '../../core/adhan';
import type { AlertSettings } from '../../core/alerts';
import { PhoneRemindersCard } from '../alerts/PhoneRemindersCard';
import { reminderChannel } from '../alerts/usePhoneReminders';
import { BackupCard } from './BackupCard';
import { TimeTab } from './TimeTab';
import { isPhoneApp } from '../../native/reminders';
import './programme.css';

export type ProgrammeTab = 'prog' | 'salat' | 'time';
const TABS: [ProgrammeTab, string][] = [['prog', 'أذكاري وبرنامجي'], ['salat', 'الصلاة والتنبيهات'], ['time', 'وقتي']];
/** Rows per card, so a long prayer time is split over cards that fit the screen. */
const ROWS = 5;
const COUNTS = [1, 3, 7, 10, 33, 100];
const OFF_NAMES: Record<PrayerKey, string> = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
const LOOKS: [LookSetting, string][] = [['auto', 'تلقائي: نهار وليل'], ['light', 'فاتح دائماً'], ['night', 'ليلي دائماً']];

type Draft = Omit<MyDhikr, 'id'> & { id?: string };
const NEW: Draft = { t: '', n: 1, w: 'after', p: [], at: '10:00', on: true };
const newId = () => 'm' + Date.now().toString(36);

/** D-ALERTS-1: the alerts that can be switched off on «أنواع التنبيهات» (the adhan keeps its bells), and the quiet night. */
const KINDS: readonly [Exclude<keyof AlertSettings, 'tone'>, string, string][] = [
  ['ends', 'لم تسجّل الصلاة', 'قبل خروج وقتها بنصف ساعة، والعشاء بعد ساعتين'],
  // D-ADHKAR-START-1
  ['start', 'حان وقت الأذكار', 'الصباح بعد الفجر بثلث ساعة، المساء بعد العصر بنصف ساعة، النوم بعد العشاء بساعتين'],
  ['left', 'الأذكار والورد', 'إن بقيت أذكار الصباح أو المساء أو الورد'],
  ['own', 'ذكرك وأعمالك في وقتها', 'ما اخترته في «برنامجي» بساعة أو بعد صلاة'],
  ['hour', 'ذكر الساعة', 'عند كل ساعة جديدة من الفجر إلى العاشرة والنصف ليلاً'],
  ['eve', 'ليلة الجمعة والصيام', 'بعد العشاء بنصف ساعة'],
  ['quiet', 'ليلة هادئة', 'لا تذكير من بعد العشاء بساعتين إلى الفجر، ويبقى الأذان'],
];
const TONES: readonly [AlertSettings['tone'], string][] = [['chime', 'نغمة منهاجي'], ['phone', 'صوت الهاتف']];

function Switch({ on, label, disabled, onChange }: { on: boolean; label: string; disabled?: boolean; onChange: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="pg-switch" disabled={disabled} onClick={onChange}>
      <i aria-hidden="true" />
    </button>
  );
}

/**
 * A count box that can be emptied while typing: a whole number from 1 is saved as it is typed; an empty or wrong box
 * saves nothing and shows the saved count again when the finger leaves it (else clearing «3» showed «1», and «5» made «15»).
 */
function CountBox({ value, label, disabled, onSave }: { value: number; label: string; disabled: boolean; onSave: (n: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <input className="pg-num num" type="number" inputMode="numeric" min={1} max={1000} value={text ?? String(value)}
      aria-label={label} disabled={disabled}
      onChange={(e) => {
        const t = e.target.value;
        setText(t);
        const n = Number(t);
        if (t.trim() !== '' && Number.isInteger(n) && n >= 1) onSave(n);
      }}
      onBlur={() => setText(null)} />
  );
}

export function Programme({
  store,
  settings,
  onSettings,
  tab: startTab = 'prog',
  onNavigate,
  onBack,
  onAutoPlace,
  finding = false,
  placeNote = null,
  now = new Date(),
}: {
  store: Store;
  settings: Settings;
  /** Saves the settings (the app re-reads them for every page). */
  onSettings: (s: Settings) => void;
  tab?: ProgrammeTab;
  onNavigate: (page: string) => void;
  onBack: () => void;
  /** The «حسب موقعي تلقائياً» switch (D-LOC-1): on finds the place now and follows it; off keeps the city by hand. */
  onAutoPlace?: (on: boolean) => void;
  /** True while the place is being found. */
  finding?: boolean;
  /** Why the last try to find the place gave nothing, if it did. */
  placeNote?: string | null;
  now?: Date;
}) {
  const auto = settings.where === 'auto';
  const [tab, setTab] = useState<ProgrammeTab>(startTab);
  const [prog, setProg] = useState<Prog>(() => loadProgramme(store));
  const [draft, setDraft] = useState<Draft | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  useBackLayer(true, () => (draft ? (setDraft(null), setIndex(0)) : onBack()));
  // v23 renderSet: another tab's cards rise in (deckSwap, 0.38 s)
  useDeckSwap(() => document.querySelector('[data-testid="programme"]'), tab);

  const change = (p: Prog) => {
    setProg(p);
    setSaveFailed(!saveProgramme(store, p).ok);
  };
  const words = programmeWords.when;

  /* ---- «أذكاري الخاصة» and its two cards ---- */
  const myCard = (
    <section key="my" className="card pg-card" data-testid="pg-my" aria-labelledby="pg-my-h">
      <h2 id="pg-my-h" className="title">أذكاري الخاصة</h2>
      <p className="note">اختر الذكر، وكم مرة، ومتى. يظهر في مهامك في وقته.</p>
      {prog.my.length ? (
        <div className="pg-rows">
          {prog.my.map((m) => (
            <div key={m.id} className={`pg-row${m.on ? '' : ' is-off'}`}>
              <span className="pg-name">
                <b>{m.t}</b>
                <small>{m.n > 1 ? `${m.n} مرة` : 'مرة واحدة'} · {whenWords(m, words)}</small>
              </span>
              <span className="pg-ctl">
                <Button onClick={() => { setDraft({ ...m }); setErr(null); setIndex(1); }}>تعديل</Button>
                <Switch on={m.on} label={`تفعيل ${m.t}`} onChange={() => change(toggleMy(prog, m.id))} />
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="pg-empty">لم تضف ذكراً خاصاً بعد. مثال: «لا حول ولا قوة إلا بالله» 33 مرة بعد العصر.</p>
      )}
      {!draft && <Button kind="primary" icon="plus" onClick={() => { setDraft({ ...NEW, p: [] }); setErr(null); setIndex(1); }}>أضف ذكراً</Button>}
    </section>
  );

  const save = () => {
    if (!draft) return;
    const e = myError(draft);
    setErr(e);
    if (e) { setIndex(e.includes('ذكراً') ? 1 : 2); return; }
    change(saveMy(prog, draft, newId));
    setDraft(null);
    setIndex(0);
  };
  const cancel = () => { setDraft(null); setErr(null); setIndex(0); };

  const formCards = draft ? [
    <section key="f1" className="card pg-card" data-testid="pg-form-1" aria-labelledby="pg-f1-h">
      <h2 id="pg-f1-h" className="title">{draft.id ? 'تعديل الذكر' : 'ذكر جديد'} · 1 من 2</h2>
      <p className="pg-lbl">اختر الذكر أو اكتبه</p>
      <div className="pg-chips pg-pre" role="group" aria-label="أذكار جاهزة">
        {programmeWords.presets.map((x) => (
          <button key={x} type="button" aria-pressed={draft.t === x} onClick={() => setDraft({ ...draft, t: x })}>
            {x.length > 30 ? x.slice(0, 30) + '…' : x}
          </button>
        ))}
      </div>
      <textarea className="pg-text" rows={2} value={draft.t} placeholder="أو اكتب ذكرك أو دعاءك هنا" aria-label="نص الذكر"
        onChange={(e) => setDraft({ ...draft, t: e.target.value })} />
      {err && index === 1 && <p className="pg-err" role="alert">{err}</p>}
      <div className="pg-act">
        <Button kind="primary" onClick={() => setIndex(2)}>التالي ‹</Button>
        <Button onClick={cancel}>إلغاء</Button>
      </div>
    </section>,
    <section key="f2" className="card pg-card" data-testid="pg-form-2" aria-labelledby="pg-f2-h">
      <h2 id="pg-f2-h" className="title">كم مرة؟ ومتى؟ · 2 من 2</h2>
      <p className="pg-lbl">كم مرة؟</p>
      <div className="pg-chips pg-n" role="group" aria-label="كم مرة؟">
        {COUNTS.map((n) => (
          <button key={n} type="button" className="num" aria-pressed={draft.n === n} onClick={() => setDraft({ ...draft, n })}>{n}</button>
        ))}
        <input className="pg-num num" type="number" inputMode="numeric" min={1} max={1000} value={draft.n} aria-label="عدد آخر"
          onChange={(e) => setDraft({ ...draft, n: Number(e.target.value) })} />
      </div>
      <p className="pg-lbl">متى؟</p>
      <div className="pg-chips pg-when" role="group" aria-label="متى؟">
        {(Object.keys(words) as MyWhen[]).map((w) => (
          <button key={w} type="button" aria-pressed={draft.w === w} onClick={() => setDraft({ ...draft, w })}>{words[w]}</button>
        ))}
      </div>
      {draft.w === 'after' && (
        <div className="pg-chips pg-days" role="group" aria-label="بعد أي صلاة؟">
          {PRAYER_KEYS.map((k) => {
            const on = draft.p.includes(k);
            return (
              <button key={k} type="button" aria-pressed={on}
                onClick={() => setDraft({ ...draft, p: on ? draft.p.filter((x) => x !== k) : [...draft.p, k] })}>{PRAYER_NAMES[k]}</button>
            );
          })}
        </div>
      )}
      {draft.w === 'time' && (
        <label className="pg-field">
          <span>الساعة</span>
          <input type="time" value={draft.at} onChange={(e) => setDraft({ ...draft, at: e.target.value })} />
        </label>
      )}
      {err && index === 2 && <p className="pg-err" role="alert">{err}</p>}
      <div className="pg-act">
        <Button kind="primary" onClick={save}>حفظ</Button>
        <Button onClick={cancel}>إلغاء</Button>
        {draft.id && <Button onClick={() => { change(deleteMy(prog, draft.id!)); cancel(); }}>حذف</Button>}
      </div>
    </section>,
  ] : [];

  /* ---- each prayer time's acts, split over cards ---- */
  const periodCards: ReactNode[] = [];
  for (const p of periods) {
    const rows: ReactNode[] = [];
    const onN = p.items.filter((it) => !prog.hidden.includes(it.id) || !canHide(it)).length;
    for (const it of p.items) rows.push(itemRow(it));
    for (const a of prog.added.filter((x) => x.pid === p.id)) {
      const x = LIBRARY[a.lid];
      if (!x) continue;
      rows.push(
        <div key={a.id} className="pg-row">
          <span className="pg-name"><b>{x.nm}</b><small className="pg-tag">مضاف من المكتبة</small></span>
          <Button onClick={() => change(removeAdded(prog, a.id))}>إزالة</Button>
        </div>,
      );
    }
    const chunks = Math.max(1, Math.ceil(rows.length / ROWS));
    for (let c = 0; c < chunks; c++) {
      const last = c === chunks - 1;
      periodCards.push(
        <section key={`${p.id}-${c}`} className="card pg-card" data-testid={`pg-period-${p.id}`} aria-labelledby={`pg-${p.id}-${c}`}>
          <h2 id={`pg-${p.id}-${c}`} className="title">
            {p.name} <small className="mute num">{onN} من {p.items.length} مفعّل{chunks > 1 ? ` · ${c + 1}/${chunks}` : ''}</small>
          </h2>
          <div className="pg-rows">{rows.slice(c * ROWS, (c + 1) * ROWS)}</div>
          {last && <Button icon="library" onClick={() => onNavigate('library')}>أضف ذكراً لهذا الوقت من المكتبة</Button>}
        </section>,
      );
    }
  }

  function itemRow(it: ScheduleItem) {
    const on = !prog.hidden.includes(it.id) || !canHide(it);
    return (
      <div key={it.id} className={`pg-row${on ? '' : ' is-off'}`}>
        <span className="pg-name"><b>{it.t}</b>{it.fard ? <small className="pg-tag">فرض</small> : null}</span>
        <span className="pg-ctl">
          {it.n ? (
            <CountBox value={countOf(prog, it)} label={`عدد ${it.t}`} disabled={!on}
              onSave={(n) => change(setCount(prog, it, n))} />
          ) : null}
          <Switch on={on} label={it.t} disabled={!canHide(it)} onChange={() => change(setShown(prog, it, !on))} />
        </span>
      </div>
    );
  }

  /* ---- «الصلاة والتنبيهات» ---- */
  const times = useMemo(() => prayerTimes(now, settings.city, settings.off), [now, settings.city, settings.off]);
  const offRow = (k: PrayerKey) => {
    const v = settings.off[k] ?? 0;
    const set = (d: number) => {
      const n = Math.max(-60, Math.min(60, v + d));
      const off = { ...settings.off };
      if (n) off[k] = n; else delete off[k];
      onSettings({ ...settings, off });
    };
    return (
      <div key={k} className="pg-row">
        <span className="pg-name"><b>{OFF_NAMES[k]}</b><small className="num">{formatTime(times[k])}</small></span>
        <span className="pg-step">
          <IconButton icon="minus" label={`${OFF_NAMES[k]} قبل دقيقة`} onClick={() => set(-1)} />
          <b className="num" data-testid={`pg-off-${k}`}>{v > 0 ? '+' : ''}{v} د</b>
          <IconButton icon="plus" label={`${OFF_NAMES[k]} بعد دقيقة`} onClick={() => set(1)} />
        </span>
      </div>
    );
  };
  const salatCards = [
    <section key="city" className="card pg-card" data-testid="pg-city" aria-labelledby="pg-city-h">
      <h2 id="pg-city-h" className="title">المدينة والتاريخ الهجري</h2>
      <div className="pg-row">
        <span className="pg-name"><b>حسب موقعي تلقائياً</b><small data-testid="pg-where">{auto ? (finding ? 'جارٍ تحديد موقعك…' : placeName(settings.city)) : 'شغّله لتتبعك الأوقات من مدينة إلى أخرى'}</small></span>
        <Switch on={auto} label="حسب موقعي تلقائياً" disabled={finding || !onAutoPlace} onChange={() => onAutoPlace?.(!auto)} />
      </div>
      {!auto && placeNote && <p className="note" role="status" data-testid="pg-where-why">{placeNote}</p>}
      <label className="pg-field">
        <span>المدينة</span>
        <select value={settings.city} disabled={auto} onChange={(e) => onSettings({ ...settings, city: e.target.value as CityId })}>
          {!isKnownCity(settings.city) && <option value={settings.city}>{placeName(settings.city)}</option>}
          {(Object.keys(CITIES) as KnownCity[]).map((k) => <option key={k} value={k}>{CITIES[k][0]}</option>)}
        </select>
      </label>
      <div className="pg-row">
        <span className="pg-name"><b>التاريخ الهجري</b><small data-testid="pg-hijri">{hijriLabel(now, settings.hoff)}</small></span>
        <span className="pg-step">
          <IconButton icon="minus" label="يوم قبل" disabled={settings.hoff <= -2} onClick={() => onSettings({ ...settings, hoff: settings.hoff - 1 })} />
          <b className="num">{settings.hoff > 0 ? '+' : ''}{settings.hoff} ي</b>
          <IconButton icon="plus" label="يوم بعد" disabled={settings.hoff >= 2} onClick={() => onSettings({ ...settings, hoff: settings.hoff + 1 })} />
        </span>
      </div>
      <p className="note">التاريخ الهجري محسوب وقد يختلف بيوم عن رؤية الهلال في المغرب، فاضبطه هنا.</p>
      <p className="note" data-testid="pg-weather-credit">الطقس في صورة الرئيسية من المعهد النرويجي للأرصاد الجوية <bdi>MET Norway (CC BY 4.0)</bdi>، مبسّط إلى صحو وغيوم ومطر. تُرسل إليه المنطقة فقط (تقريب نحو 10 كم).</p>
    </section>,
    <section key="t1" className="card pg-card" data-testid="pg-times-1" aria-labelledby="pg-t1-h">
      <h2 id="pg-t1-h" className="title">أوقات الصلاة</h2>
      <p className="note">اضبط كل صلاة بالدقائق لتوافق أذان مسجدك.</p>
      <div className="pg-rows">{(['fajr', 'sunrise', 'dhuhr'] as const).map(offRow)}</div>
    </section>,
    <section key="t2" className="card pg-card" data-testid="pg-times-2" aria-labelledby="pg-t2-h">
      <h2 id="pg-t2-h" className="title">أوقات الصلاة</h2>
      <div className="pg-rows">{(['asr', 'maghrib', 'isha'] as const).map(offRow)}</div>
      <p className="note">أوقات الصلاة محسوبة فلكياً (الفجر 19° والعشاء 17°) وهي تقريبية. تتجدّد المهام كل يوم مع أذان الفجر.</p>
    </section>,
    // v23 «التنبيهات» and the sound switch of «ذكر بين الصلوات» (reference 1939–1946, S24); the hour dhikr comes in item 5.
    <section key="alerts" className="card pg-card" data-testid="pg-alerts" aria-labelledby="pg-alerts-h">
      <h2 id="pg-alerts-h" className="title">التنبيهات</h2>
      <p className="note">داخل التطبيق: صوت واهتزاز ورسالة عند كل أذان، وفي وقت أذكارك الخاصة، وقبل خروج وقت الصلاة بنصف ساعة إن لم تسجّلها.</p>
      <div className="pg-rows">
        <div className="pg-row">
          <span className="pg-name"><b>تنبيه عند الأذان</b></span>
          <Switch on={settings.rem.adhan} label="تنبيه عند الأذان" onChange={() => onSettings({ ...settings, rem: { ...settings.rem, adhan: !settings.rem.adhan } })} />
        </div>
        <div className="pg-row">
          <span className="pg-name"><b>صوت التنبيه</b><small>{settings.rem.sound ? 'للتذكيرات، والأذان بصوته' : 'التذكيرات بالاهتزاز فقط'}</small></span>
          <Switch on={settings.rem.sound} label="صوت التنبيه" onChange={() => onSettings({ ...settings, rem: { ...settings.rem, sound: !settings.rem.sound } })} />
        </div>
      </div>
      {settings.rem.sound && (
        // D-ALERTS-1: the reminders' sound (the adhan keeps its own voice)
        <div className="pg-chips" role="group" aria-label="نغمة التذكيرات" data-testid="pg-alert-tone">
          {TONES.map(([v, n]) => (
            <button key={v} type="button" aria-pressed={settings.alerts.tone === v} onClick={() => onSettings({ ...settings, alerts: { ...settings.alerts, tone: v } })}>{n}</button>
          ))}
        </div>
      )}
      <p className="note">ومن الصفحة الرئيسية: اضغط 🔔 بجانب كل صلاة لتشغيل تنبيه أذانها أو إيقافه.</p>
    </section>,
    <section key="kinds" className="card pg-card" data-testid="pg-alert-kinds" aria-labelledby="pg-kinds-h">
      <h2 id="pg-kinds-h" className="title">أنواع التنبيهات</h2>
      <p className="note">اختر ما يصلك، في التطبيق وعلى الهاتف والتطبيق مغلق.</p>
      <div className="pg-rows">
        {KINDS.map(([k, name, small]) => (
          <div key={k} className="pg-row">
            <span className="pg-name"><b>{name}</b><small>{small}</small></span>
            <Switch on={settings.alerts[k]} label={name} onChange={() => onSettings({ ...settings, alerts: { ...settings.alerts, [k]: !settings.alerts[k] } })} />
          </div>
        ))}
      </div>
    </section>,
    ...(isPhoneApp() ? [<PhoneRemindersCard key="phone" prayer={nextPrayer(times, Date.now() + 2 * 60000)} channel={reminderChannel(settings.rem, settings.alerts)} />] : []),
    <section key="look" className="card pg-card" data-testid="pg-look" aria-labelledby="pg-look-h">
      <h2 id="pg-look-h" className="title">المظهر</h2>
      <p className="note">نهاري فاتح، وبعد المغرب سماء ليلية.</p>
      <div className="pg-chips pg-looks" role="group" aria-label="الألوان">
        {LOOKS.map(([v, n]) => (
          <button key={v} type="button" aria-pressed={settings.look === v} onClick={() => onSettings({ ...settings, look: v })}>{n}</button>
        ))}
      </div>
      <p className="note pg-version" data-testid="pg-version">{versionLine()}</p>
    </section>,
    <BackupCard key="backup" store={store} />,
  ];

  const cards = tab === 'prog' ? [myCard, ...formCards, ...periodCards] : salatCards;
  return (
    <PageShell title="برنامجي" page="programme" subtitle="اختر أذكارك وعددها ووقتها، وهدف ختمتك، والتنبيهات." onNavigate={onNavigate}>
      <div className="pg" data-testid="programme">
        <div className="pg-tabs" role="tablist" aria-label="أقسام برنامجي">
          {TABS.map(([k, n]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k}
              onClick={() => { setTab(k); setDraft(null); setIndex(0); }}>{n}</button>
          ))}
        </div>
        {saveFailed && <p className="note pg-err" role="alert">لم يُحفظ التغيير على هذا الهاتف. حاول مرة أخرى.</p>}
        {tab === 'time' ? (
          <TimeTab store={store} city={settings.city} offsets={settings.off} now={now} onSaveFailed={setSaveFailed} />
        ) : (
          <Deck key={tab} label={TABS.find((t) => t[0] === tab)![1]} cards={cards} index={index} onIndexChange={setIndex} />
        )}
      </div>
    </PageShell>
  );
}
