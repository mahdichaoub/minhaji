// «مكتبة الأذكار» (step S10): category tiles, a category's adhkar one card each with «أضف إلى برنامجي», and search.
// Kept from v23 (reference/v23/index.html 707–713, 2784–2800). Every text comes from src/content/library.json.
// Adding saves «برنامجي» (`prog.v1`); the dhikr then shows in «ورد اليوم» at the time chosen.
import { useState, type ReactNode } from 'react';
import { periods, libraryCategories, tajwid, type LibraryCategory } from '../../content';
import type { PeriodId } from '../../core/day';
import {
  addedFor, addedInCategory, addToProgramme, countWords, LIBRARY, periodTab, removeAdded, searchLibrary, type LibraryItem, type Programme,
} from '../../core/programme';
import { loadProgramme, saveProgramme } from '../../storage/programme';
import type { Store } from '../../storage/store';
import { Button, Deck, IconButton, PageShell, useBackLayer, useDeckSwap } from '../../ui';
import './library.css';

/** Categories per card on the first view. */
const PER_CARD = 4;

type View = { cat: string; at: number } | null;

export function Library({ store, onNavigate, onBack }: { store: Store; onNavigate: (page: string) => void; onBack: () => void }) {
  const [prog, setProg] = useState<Programme>(() => loadProgramme(store));
  const [view, setView] = useState<View>(null);
  const [q, setQ] = useState('');
  const [pickFor, setPickFor] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  useBackLayer(true, () => (view || q ? (setView(null), setQ('')) : onBack()));

  const change = (p: Programme) => {
    setProg(p);
    setSaveFailed(!saveProgramme(store, p).ok);
  };
  const add = (lid: string, pid: PeriodId) => { change(addToProgramme(prog, lid, pid)); setPickFor(null); };

  const itemCard = (x: LibraryItem) => {
    const added = addedFor(prog, x.id);
    return (
      <section key={x.id} className="card lib-item" data-testid="lib-item" aria-labelledby={`li-${x.id}`}>
        <div className="lib-item-h">
          <span className="mute small">{x.cat.nm}</span>
          {typeof x.c === 'number' && x.c > 1 && <em className="num">×{x.c}</em>}
        </div>
        <h2 id={`li-${x.id}`} className="title">{x.nm}</h2>
        {x.t && <p className="lib-text">{x.t}</p>}
        {typeof x.c === 'string' && <p className="note">التكرار: {x.c}</p>}
        {x.f && <p className="lib-fadl"><b>الفضل:</b> {x.f}{x.source ? <small> ({x.source})</small> : null}</p>}
        <div className="lib-add">
          {added.map((a) => (
            <span key={a.id} className="lib-pill">
              في {periodTab(a.pid)} ✓
              <IconButton icon="close" label={`إزالة من ${periodTab(a.pid)}`} onClick={() => change(removeAdded(prog, a.id))} />
            </span>
          ))}
          {pickFor === x.id ? (
            <div className="lib-pick" role="group" aria-label="في أي وقت تريد هذا الذكر؟">
              <p>في أي وقت تريد هذا الذكر؟</p>
              <div className="lib-chips">
                {periods.map((p) => (
                  <button key={p.id} type="button" disabled={added.some((a) => a.pid === p.id)} onClick={() => add(x.id, p.id)}>{p.tab}</button>
                ))}
              </div>
            </div>
          ) : (
            <Button kind="primary" icon="plus" onClick={() => setPickFor(x.id)}>{added.length ? 'أضف لوقت آخر' : 'أضف إلى برنامجي'}</Button>
          )}
        </div>
      </section>
    );
  };

  const tile = (x: LibraryItem, at: number) => (
    <button key={x.id} type="button" className="lib-tile" onClick={() => { setView({ cat: x.cat.id, at }); setQ(''); }}>
      <b>{x.nm}</b>
      <small>{String(x.t ?? '').replace(/\n/g, ' ').slice(0, 70)}</small>
      <em>{countWords(x)}{addedFor(prog, x.id).length > 0 && <span aria-label="في برنامجك"> ✓</span>}</em>
    </button>
  );

  const catTile = (c: LibraryCategory) => {
    const n = addedInCategory(prog, c.id);
    return (
      <button key={c.id} type="button" className="lib-cat" onClick={() => setView({ cat: c.id, at: 0 })}>
        <b>{c.nm}</b>
        <small>{c.goal}</small>
        <em>{c.items.length} أذكار وأعمال{n ? `، ${n} في برنامجك` : ''}</em>
      </button>
    );
  };

  // S32 (D-TAJWID-1): «دروس التجويد» is the first tile of the first card on the first view.
  const tajwidTile = (
    <button key="tajwid" type="button" className="lib-tile lib-tj" aria-label="دروس التجويد" onClick={() => onNavigate('tajwid')}>
      <b>دروس التجويد</b>
      <small>رواية {tajwid.riwaya} · {tajwid.units.reduce((n, u) => n + u.lessons.length, 0)} درساً</small>
    </button>
  );

  let cards: ReactNode[];
  let label = 'مكتبة الأذكار';
  let start = 0;
  const query = q.trim();
  // v23 renderLib: a shelf opened or closed (not a search) swaps the cards in (deckSwap, 0.38 s)
  useDeckSwap(() => document.querySelector('[data-testid="library"]'), query ? `q:${query}` : (view?.cat ?? 'root'), !query);
  if (query) {
    const res = searchLibrary(query);
    label = 'نتائج البحث';
    if (!res.length) {
      cards = [
        <section key="none" className="card" data-testid="lib-none">
          <h2 className="title">لا نتائج</h2>
          <p className="note">جرّب كلمة أخرى مثل: مغفرة، الجنة، الهم، أو تصفّح الفئات.</p>
        </section>,
      ];
    } else {
      cards = [];
      for (let i = 0; i < res.length; i += PER_CARD) {
        cards.push(
          <section key={i} className="card lib-grid-card" data-testid="lib-results">
            {i === 0 && <p className="title">{res.length} نتيجة</p>}
            <div className="lib-grid">{res.slice(i, i + PER_CARD).map((x) => tile(x, x.cat.items.findIndex((y) => y.id === x.id) + 1))}</div>
          </section>,
        );
      }
    }
  } else if (view) {
    const c = libraryCategories.find((x) => x.id === view.cat)!;
    const n = addedInCategory(prog, c.id);
    label = c.nm;
    start = view.at;
    cards = [
      <section key="intro" className="card lib-intro" data-testid="lib-cat" aria-labelledby="lc-h">
        <h2 id="lc-h" className="big-title">{c.nm}</h2>
        {c.intro && <p className="lib-intro-t">{c.intro}</p>}
        <p className="note">{c.goal} · {c.items.length} أذكار وأعمال{n ? ` · ${n} في برنامجك` : ''}</p>
        <p className="mute small">اسحب أو اضغط ‹ › لترى الأذكار واحداً واحداً.</p>
      </section>,
      ...c.items.map((x) => itemCard(LIBRARY[x.id]!)),
    ];
  } else {
    cards = [];
    for (let i = 0; i < libraryCategories.length; i += PER_CARD) {
      cards.push(
        <section key={i} className="card lib-grid-card" data-testid="lib-cats">
          <div className="lib-grid">
            {i === 0 && tajwidTile}
            {libraryCategories.slice(i, i + PER_CARD).map(catTile)}
          </div>
        </section>,
      );
    }
  }

  return (
    <PageShell title="مكتبة الأذكار" page="library" onNavigate={onNavigate}>
      <div className="lib" data-testid="library">
        <div className="lib-top">
          {view && !query ? (
            <Button icon="prev" className="lib-back" onClick={() => { setView(null); setPickFor(null); }}>كل الفئات</Button>
          ) : null}
          <input
            className="lib-search"
            type="search"
            value={q}
            placeholder="ابحث: مغفرة، القبر، الرزق، الميزان…"
            aria-label="بحث في الأذكار"
            autoComplete="off"
            onChange={(e) => { setQ(e.target.value); setPickFor(null); }}
          />
        </div>
        {saveFailed && <p className="note lib-err" role="alert">لم يُحفظ التغيير على هذا الهاتف. حاول مرة أخرى.</p>}
        <Deck key={`${query ? 'q' : view?.cat ?? 'root'}`} label={label} cards={cards} initialIndex={start} />
      </div>
    </PageShell>
  );
}
