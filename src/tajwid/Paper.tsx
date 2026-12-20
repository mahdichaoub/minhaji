// The ayah words on the mushaf paper, with the lit words in <mark> (the S32 look). Words come from quran.json only.
import { useLayoutEffect, useRef } from 'react';
import type { QuranData } from '../content';
import { paperParts } from './logic';

/** Keeps the lit words in view inside their scrolling card (a long ayah), moving only the card, never the deck. */
function useLitInView(ref: React.RefObject<HTMLElement | null>, ready: boolean) {
  useLayoutEffect(() => {
    const paper = ref.current;
    const mark = paper?.querySelector('mark');
    const card = paper?.closest('.card');
    if (!ready || !mark || !card) return;
    const fit = () => {
      const c = card.getBoundingClientRect();
      const m = mark.getBoundingClientRect();
      if (m.top < c.top || m.bottom > c.bottom) card.scrollTop += m.top - c.top - 24;
    };
    fit();
    void document.fonts?.ready.then(fit);
  }, [ref, ready]);
}

export function Paper({ q, s, a, lit, show, small = false }: {
  q: QuranData;
  s: number;
  a: number;
  lit: [number, number][];
  show?: [number, number] | null;
  small?: boolean;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  let r = paperParts(q, s, a, lit, show);
  if (!r.ok) r = paperParts(q, s, a, []);
  useLitInView(ref, r.ok);
  if (!r.ok) return <p className="note">تعذّر عرض هذه الآية.</p>;
  return (
    <p ref={ref} className={`tj-paper${small ? ' tj-paper-sm' : ''}`} lang="ar" data-testid="tajwid-paper">
      {r.parts.map((p, i) => (
        <span key={i}>
          {i > 0 ? ' ' : ''}
          {p.lit ? <mark>{p.text}</mark> : p.text}
        </span>
      ))}
    </p>
  );
}
