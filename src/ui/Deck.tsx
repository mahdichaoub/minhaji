// A horizontal deck of cards (docs/spec/screens.md, Navigation): swipe or use the ‹ › buttons.
// Dots match the number of cards; above 7 cards a counter «3 / 12» replaces them (R09).
// Neighbour cards shrink and fade; nothing moves with the reduced-motion setting (R17).
// Only decks move sideways; a card's own list scrolls down (R15).
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { IconButton } from './Button';

export const MAX_DOTS = 7;

export interface DeckProps {
  /** what the deck holds, said by screen readers, e.g. «ورد اليوم» */
  label: string;
  cards: ReactNode[];
  /** controlled index (optional) */
  index?: number;
  onIndexChange?: (i: number) => void;
  /** start on this card when not controlled */
  initialIndex?: number;
  /** jump to a new card without sliding (the card flip turns the cards itself) */
  instant?: boolean;
}

export function Deck({ label, cards, index, onIndexChange, initialIndex = 0, instant = false }: DeckProps) {
  const n = cards.length;
  const [own, setOwn] = useState(() => clamp(initialIndex, n));
  const current = clamp(index ?? own, n);
  const track = useRef<HTMLDivElement>(null);
  const fromScroll = useRef(false);
  // While the deck moves itself to a card, its own scroll events must not pick another card
  // (a tab change, a chip or a flip would otherwise land one card off).
  const moving = useRef(false);
  const movingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(movingTimer.current), []);

  const go = useCallback(
    (i: number) => {
      const next = clamp(i, n);
      setOwn(next);
      onIndexChange?.(next);
    },
    [n, onIndexChange],
  );

  // Bring the current card into view when it changes from a button (not from the finger).
  useEffect(() => {
    if (fromScroll.current) {
      fromScroll.current = false;
      return;
    }
    // Only the track moves sideways: the page around the deck is never scrolled (Home's first view stays at the top, R12).
    const box = track.current;
    const el = box?.children[current] as HTMLElement | undefined;
    if (box && el && typeof box.scrollTo === 'function') {
      const still = instant || document.documentElement.dataset.motion === 'reduce' ||
        (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
      const left = r.left + r.width / 2 - (b.left + b.width / 2);
      if (Math.abs(left) > 1) {
        moving.current = true;
        clearTimeout(movingTimer.current);
        movingTimer.current = setTimeout(() => { moving.current = false; }, still ? 150 : 700);
        // An absolute target, not a relative step: with «scroll-snap-stop: always» a relative step
        // stops at the next card, so a jump of several cards (a chip, a tab) would land on card 2.
        box.scrollTo({ left: box.scrollLeft + left, behavior: still ? 'auto' : 'smooth' });
      }
    }
  }, [current]);

  // After a swipe settles, the card nearest the middle becomes the current one.
  const onScroll = () => {
    const box = track.current;
    if (!box || moving.current) return;
    const mid = box.getBoundingClientRect().left + box.clientWidth / 2;
    let best = current, dist = Infinity;
    Array.from(box.children).forEach((c, i) => {
      const r = (c as HTMLElement).getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - mid);
      if (d < dist) { dist = d; best = i; }
    });
    if (best !== current) {
      fromScroll.current = true;
      go(best);
    }
  };

  return (
    <section className="deck" aria-roledescription="مجموعة بطاقات" aria-label={label}>
      <div className="deck-track" ref={track} onScroll={onScroll}>
        {cards.map((card, i) => (
          <div
            key={i}
            className={`deck-card ${i === current ? 'is-current' : 'is-side'}`}
            role="group"
            aria-roledescription="بطاقة"
            aria-label={`${i + 1} من ${n}`}
            aria-hidden={i === current ? undefined : true}
            inert={i === current ? undefined : true}
          >
            {card}
          </div>
        ))}
      </div>
      {n > 1 && (
        <nav className="deck-nav" aria-label={`التنقّل في ${label}`}>
          <IconButton icon="prev" label="البطاقة السابقة" disabled={current === 0} onClick={() => go(current - 1)} />
          {n <= MAX_DOTS ? (
            <span className="deck-dots" role="img" aria-label={`البطاقة ${current + 1} من ${n}`} data-testid="deck-dots">
              {cards.map((_, i) => <i key={i} className={i === current ? 'on' : undefined} />)}
            </span>
          ) : (
            <span className="deck-count" data-testid="deck-count" aria-label={`البطاقة ${current + 1} من ${n}`}>
              <bdi dir="ltr">{`${current + 1} / ${n}`}</bdi>
            </span>
          )}
          <IconButton icon="next" label="البطاقة التالية" disabled={current === n - 1} onClick={() => go(current + 1)} />
        </nav>
      )}
    </section>
  );
}

function clamp(i: number, n: number): number {
  return Math.max(0, Math.min(Math.max(n - 1, 0), Math.round(i)));
}
