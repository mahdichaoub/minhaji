// The cards view of one time (v23 `ucardHTML`, `deckFlip` 2652–2685): an overview card with the acts as chips,
// then one card per act. A done card glows, turns away and the next turns in (MK5.3); «تخطَّ» moves on without marking.
import { useLayoutEffect, useRef } from 'react';
import { doneCount, unitDone, type DayMarks, type Unit } from '../../core/today';
import { Button, Counter, Deck, Icon } from '../../ui';
import { rowsOf } from './TaskList';
import { isNawawiDay, nawawiLine } from './nawawiDay';
import { isWird, wirdLine, type WirdQuran } from './quranWird';
import type { NawawiTask } from './TaskList';

/** Shrinks a long dhikr until its box holds it (v23 `fitText`), between `max` and `min` px. */
function fit(el: HTMLElement | null, max = 26, min = 16) {
  if (!el) return;
  let size = max;
  el.style.fontSize = size + 'px';
  while (size > min && el.scrollHeight > el.clientHeight + 1) {
    size -= 1;
    el.style.fontSize = size + 'px';
  }
}

export function TaskCards({
  units, marks, periodName, quote, missedPrayer, index, instant, onIndex, flip, glow,
  onTap, onMinus, onReset, onSkip, onOpen, onQuran, quran = null, onQuranPage, nawawi = null, onNawawi,
}: {
  units: readonly Unit[];
  marks: DayMarks;
  periodName: string;
  quote?: string;
  missedPrayer: string | null;
  index: number;
  instant: boolean;
  onIndex: (i: number) => void;
  flip: { phase: 'out' | 'in'; idx: number } | null;
  glow: string | null;
  onTap: (u: Unit) => void;
  onMinus: (u: Unit) => void;
  onReset: (u: Unit) => void;
  onSkip: (u: Unit) => void;
  onOpen: (u: Unit) => void;
  /** opens the Quran at the card's link (quran.com/<surah>[/<ayah>]) */
  onQuran: (href: string) => void;
  /** today's Quran pages and the last page, for the morning and evening Quran wird (S25) */
  quran?: WirdQuran | null;
  /** opens the mushaf at a page */
  onQuranPage?: (pg: number) => void;
  /** today's hadith, for the «حديث اليوم» card (v23 2742) */
  nawawi?: NawawiTask | null;
  onNawawi?: (n: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const current = units[index - 1];
  useLayoutEffect(() => fit(box.current?.querySelector<HTMLElement>('.deck-card.is-current .tc-text') ?? null), [index, current?.id]);

  const left = units.filter((u) => !unitDone(u, marks));
  const firstOpen = left[0];
  const someDone = left.length < units.length;
  const wrap = (i: number, node: React.ReactNode, extra = '') => {
    const f = flip && flip.idx === i ? ` flip-${flip.phase}` : '';
    return <div className={`tc-face${f}${extra}`}>{node}</div>;
  };

  const overview = wrap(0, (
    <article className="card tc-card tc-over" data-testid="card-overview">
      <h2 className="title">{`مهام ${periodName}`}</h2>
      {missedPrayer && <p className="tk-missed" role="note">{`لم تسجّل صلاة ${missedPrayer} بعد. إن صلّيتها فاضغط عليها.`}</p>}
      <ul className="tc-chips" aria-label={`أعمال ${periodName}`}>
        {rowsOf(units).map((r) => {
          const list = r.kind === 'one' ? [r.unit] : r.units;
          const done = list.every((u) => unitDone(u, marks));
          const to = list.find((u) => !unitDone(u, marks)) ?? list[0]!;
          const title = r.kind === 'one' ? r.unit.title : r.title;
          return (
            <li key={to.parentId ?? to.id}>
              <button type="button" data-to={to.id} className={`tc-chip ${done ? 'is-done' : ''} ${list[0]!.fard ? 'is-fard' : ''}`} onClick={() => onIndex(units.indexOf(to) + 1)} aria-label={`${title}${done ? '، تمّ' : ''}`}>
                {done && <Icon name="check" size={16} />}<span>{title}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {firstOpen ? (
        <Button kind="primary" icon="next" onClick={() => onIndex(units.indexOf(firstOpen) + 1)}>
          {someDone ? 'أكمل من أول عمل باقٍ' : 'ابدأ المهام'}
        </Button>
      ) : (
        <p className="tk-done-all" role="status">{`بارك الله فيك، أتممت مهام ${periodName} كاملاً.`}</p>
      )}
      {quote && <p className="tk-quote text">{quote}</p>}
    </article>
  ));

  const cards = [overview, ...units.map((u, i) => {
    const done = unitDone(u, marks);
    const nw = nawawi && isNawawiDay(u) ? nawawi : null;
    const label = u.parentTitle && u.of ? `${u.parentTitle} · ${(u.index ?? 0) + 1} من ${u.of}` : `عمل ${i + 1} من ${units.length}`;
    return wrap(i + 1, (
      <article className={`card tc-card tc-act ${done ? 'is-done' : ''} ${u.fard ? 'is-fard' : ''}`} data-testid={`card-${u.id}`} data-unit={u.id}>
        <p className="tc-label mute small">{label}</p>
        <h2 className="title tc-title">{u.title}</h2>
        {nw ? <p className="tc-sub mute">{nawawiLine(nw.n, nw.title)}</p> : u.sub && u.sub !== u.title && <p className="tc-sub mute">{u.sub}</p>}
        {u.text ? <p className="tc-text text">{u.text}</p>
          : quran && isWird(u) && !done ? (
            <div className="tc-qr" data-testid="wird-quran">
              <p className="tc-sub mute">{wirdLine(quran)}</p>
              <Button kind="quiet" icon="quran" onClick={() => onQuranPage?.(quran.last)}>{`أكمل من صفحة ${quran.last} ‹`}</Button>
            </div>
          ) : <span className="tc-text tc-empty" />}
        <div className="tc-links">
          {(u.virtue || u.source) && <Button kind="quiet" onClick={() => onOpen(u)}>الفضل</Button>}
          {u.link && <Button kind="quiet" icon="quran" onClick={() => onQuran(u.link![0])}>{`${u.link[1]} ‹`}</Button>}
          {nw && <Button kind="quiet" icon="nawawi" onClick={() => onNawawi?.(nw.n)}>اقرأ الحديث</Button>}
        </div>
        <div className="tc-do">
          {u.target > 1 ? (
            <Counter
              value={doneCount(u, marks)}
              target={u.target}
              label={u.title}
              doneText="تمّ بحمد الله"
              onTap={() => onTap(u)}
              onMinus={() => onMinus(u)}
              onReset={() => onReset(u)}
              size="small"
            />
          ) : (
            <Button kind={done ? 'gold' : 'primary'} icon="check" aria-pressed={done} onClick={() => onTap(u)}>
              {done ? (nw ? 'قرأته' : 'تمّ بحمد الله') : 'تمّ'}
            </Button>
          )}
          {!done && <Button kind="quiet" icon="next" onClick={() => onSkip(u)}>تخطَّ</Button>}
        </div>
      </article>
    ), glow === u.id ? ' is-glow' : '');
  })];

  return (
    <div className="tc-wrap" ref={box} data-testid="task-cards">
      <Deck label={`بطاقات ${periodName}`} cards={cards} index={index} onIndexChange={onIndex} instant={instant} flip menuTo={0} />
    </div>
  );
}
