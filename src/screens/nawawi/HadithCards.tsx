// One hadith over cards (v23 `nwShow`, reference/v23/index.html 2849–2858): each card takes as many words as fit
// the card's height, so no card needs scrolling; the first card holds the title, the last «قرأتُ هذا الحديث»
// and the previous / index / next buttons (on a card of its own when they do not fit under the text).
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { splitWords, wordsOf } from '../../core/nawawi';
import type { Hadith } from '../../content';
import { Button, Deck } from '../../ui';

interface Split { ranges: [number, number][]; tailAlone: boolean }

/** Below this height the card is not laid out yet (tests, a hidden page): keep the hadith on one card. */
const MIN_CARD = 160;
/** The deck's ‹ › row (a 48 px button and its padding), shown once there are two cards. */
const NAV_ROOM = 64;

export function HadithCards({
  hadith,
  count,
  read,
  onToggle,
  onPrev,
  onNext,
  onIndex,
}: {
  hadith: Hadith;
  count: number;
  read: boolean;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onIndex: () => void;
}) {
  const words = useMemo(() => wordsOf(hadith.t), [hadith]);
  const [split, setSplit] = useState<Split | null>(null);
  const [index, setIndex] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  const measure = useCallback(() => {
    const root = box.current;
    const slot = root?.querySelector<HTMLElement>('.deck-card');
    const head = root?.querySelector<HTMLElement>('.nw-head');
    const tail = root?.querySelector<HTMLElement>('.nw-end');
    if (!root || !slot || !head || !tail) return;
    const cs = getComputedStyle(slot);
    const px = (v: string) => parseFloat(v) || 0;
    // While the hadith is on one card the deck shows no ‹ › row; leave room for it, since it comes with a second card.
    const H = slot.clientHeight - px(cs.paddingTop) - px(cs.paddingBottom) - (root.querySelector('.deck-nav') ? 0 : NAV_ROOM);
    if (H < MIN_CARD) { setSplit({ ranges: [[0, words.length]], tailAlone: false }); return; }
    const probe = document.createElement('article');
    probe.className = 'card nw-card nw-probe';
    probe.style.width = `${slot.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight)}px`;
    probe.setAttribute('aria-hidden', 'true');
    slot.appendChild(probe);
    const headC = head.cloneNode(true), tailC = tail.cloneNode(true);
    const p = document.createElement('p');
    p.className = 'nw-text text';
    const pg = document.createElement('small');
    pg.className = 'nw-pg num';
    pg.textContent = '9/9';
    const fill = (from: number, to: number, first: boolean, withTail: boolean) => {
      p.textContent = words.slice(from, to).join(' ');
      probe.replaceChildren(...(first ? [headC] : []), p, ...(withTail ? [tailC] : []), pg);
      // offsetHeight, not scrollHeight: H is the whole card, its 1 px border top and bottom included.
      return probe.offsetHeight <= H;
    };
    try {
      const ranges = splitWords(words.length, (a, b, first) => fill(a, b, first, false));
      const [a, b] = ranges[ranges.length - 1]!;
      setSplit({ ranges, tailAlone: !fill(a, b, ranges.length === 1, true) });
    } finally {
      probe.remove();
    }
  }, [words]);

  // Split before the first paint, again when the screen size changes and once the fonts are in.
  useLayoutEffect(() => {
    measure();
    let frame = 0;
    const again = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    window.addEventListener('resize', again);
    document.fonts?.ready.then(again).catch(() => {});
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', again); };
  }, [measure]);

  const ranges = split?.ranges ?? [[0, words.length] as [number, number]];
  const tailAlone = split?.tailAlone ?? false;
  const total = ranges.length + (tailAlone ? 1 : 0);
  const n = hadith.n;

  const head = (
    <div className="nw-head">
      <h2 className="nw-title">{hadith.ti}</h2>
      <small className="nw-sub num">الحديث {n} من {count} · الأربعون النووية</small>
    </div>
  );
  const tail = (
    <div className="nw-end">
      <Button kind={read ? 'quiet' : 'primary'} className={`nw-done${read ? ' is-on' : ''}`} aria-pressed={read} onClick={onToggle}>
        {read ? '✓ قرأته، بارك الله فيك، اضغط للتراجع' : 'قرأتُ هذا الحديث'}
      </Button>
      <div className="nw-nav">
        <Button disabled={n <= 1} onClick={onPrev}>السابق</Button>
        <Button onClick={onIndex}>الفهرس</Button>
        <Button disabled={n >= count} onClick={onNext}>التالي</Button>
      </div>
    </div>
  );
  const pageNo = (i: number) => (total > 1 ? <small className="nw-pg num">{i + 1}/{total}</small> : null);

  const cards = ranges.map(([a, b], i) => (
    <article key={i} className="card nw-card" data-testid="nw-card">
      {i === 0 && head}
      <p className="nw-text text">{words.slice(a, b).join(' ')}</p>
      {i === ranges.length - 1 && !tailAlone && tail}
      {pageNo(i)}
    </article>
  ));
  if (tailAlone) cards.push(<article key="end" className="card nw-card is-end" data-testid="nw-card">{tail}{pageNo(total - 1)}</article>);

  return (
    <div className="nw-read" ref={box}>
      <Deck label={`الحديث ${n}`} cards={cards} index={Math.min(index, total - 1)} onIndexChange={setIndex} />
    </div>
  );
}
