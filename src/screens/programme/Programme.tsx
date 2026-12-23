// «برنامجي» (step S10): two tabs (the second, «وقتي», is S30: TimeTab.tsx). «أذكاري وبرنامجي»: your own dhikr (added in two cards: 1. the dhikr, 2. how many and
// when), then each prayer time's acts to switch on or off and count, with the library adhkar you added.
// D-SET-2: «الصلاة والتنبيهات» is a row that opens «الإعدادات», the one place for the city, times, alerts, look and backup.
// Kept from v23 (reference/v23/index.html 800–803, 1918–1975, 2205–2226, 2882–2903). The ready texts and the «متى؟»
// words come from src/content/programme.json. Saved as `prog.v1`.
import { useState, type ReactNode } from 'react';
import { periods, programmeWords, type ScheduleItem } from '../../content';
import {
  canHide, countOf, deleteMy, myError, PRAYER_KEYS, removeAdded, saveMy, setCount, setShown, toggleMy, whenWords, LIBRARY,
  type MyDhikr, type MyWhen, type Programme as Prog,
} from '../../core/programme';
import { PRAYER_NAMES } from '../../core/time-words';
import { loadProgramme, saveProgramme, type Settings } from '../../storage/programme';
import type { Store } from '../../storage/store';
import { Button, Deck, Icon, IconButton, PageShell, useBackLayer, useDeckSwap } from '../../ui';
import { TimeTab } from './TimeTab';
import './programme.css';

export type ProgrammeTab = 'prog' | 'time';
const TABS: [ProgrammeTab, string][] = [['prog', 'أذكاري وبرنامجي'], ['time', 'وقتي']];
/** D-EASY-4: the line under the title says what the open tab holds. */
const SUBS: Record<ProgrammeTab, string> = {
  prog: 'أذكارك وأعمالك: ما هي، وكم مرة، ومتى.',
  time: 'نومك وعملك وتقسيم يومك.',
};
/** Rows per card, so a long prayer time is split over cards that fit the screen. */
const ROWS = 5;
const COUNTS = [1, 3, 7, 10, 33, 100];
type Draft = Omit<MyDhikr, 'id'> & { id?: string };
const NEW: Draft = { t: '', n: 1, w: 'after', p: [], at: '10:00', on: true };
const newId = () => 'm' + Date.now().toString(36);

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
  tab: startTab = 'prog',
  onNavigate,
  onBack,
  now = new Date(),
}: {
  store: Store;
  /** Read only: «وقتي» needs the city and the minutes. */
  settings: Settings;
  tab?: ProgrammeTab;
  onNavigate: (page: string) => void;
  onBack: () => void;
  now?: Date;
}) {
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

  // The link stands over the first card only, so on a small phone the prayer times' cards keep their whole height.
  const first = draft ? myCard : (
    <div key="my" className="pg-first">
      <button type="button" className="card pg-to-settings" data-testid="pg-to-settings" onClick={() => onNavigate('settings')}>
        <span><b>الصلاة والتنبيهات</b><small>صارت في الإعدادات</small></span>
        <Icon name="next" size={20} />
      </button>
      {myCard}
    </div>
  );
  const cards = [first, ...formCards, ...periodCards];
  return (
    <PageShell title="برنامجي" page="programme" subtitle={SUBS[tab]} onNavigate={onNavigate}
      actions={<IconButton icon="settings" label="الإعدادات" onClick={() => onNavigate('settings')} />}>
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
