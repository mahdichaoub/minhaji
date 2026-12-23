// v23 pictures (S20) as React parts. The drawings are fixed markup from art.ts (no user text), so they are set as HTML.
import { useId, useMemo } from 'react';
import { artMarkup, type ArtName, type SkyName } from './art-drawings';

const safeId = (id: string) => 'a' + id.replace(/[^a-zA-Z0-9]/g, '');

/** One of v23's card pictures: water drop, lantern, Quran stand, mosque, prayer rug, moon. Decor only. */
export function Art({ name, className = '' }: { name: ArtName; className?: string }) {
  const id = safeId(useId());
  const html = useMemo(() => artMarkup(name, id), [name, id]);
  return <span className={`art art-${name} ${className}`.trim()} aria-hidden="true" data-art={name} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** v23's round sky for a prayer time (reference line 2602): dawn, sunrise, noon sun, afternoon, sunset, night, late night. */
export function Sky({ prayer, className = '' }: { prayer: SkyName; className?: string }) {
  const id = safeId(useId());
  const html = useMemo(() => artMarkup(`sky_${prayer}`, id), [prayer, id]);
  return <span className={`sky sky-${prayer} ${className}`.trim()} aria-hidden="true" data-sky={prayer} dangerouslySetInnerHTML={{ __html: html }} />;
}
