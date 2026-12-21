// The entry «دروس التجويد» (S33; D-TAJWID-MUSHAF-1: in the Mushaf's index, no longer in the Library): one full-width tile. It reads only summary.json and
// the saved record, so the course itself (a large file) loads when the page opens.
import type { Store } from '../storage/store';
import summaryJson from './data/summary.json';
import { readTajwid } from './progress';
import type { Summary } from './types';
import './tile.css';

const summary = summaryJson as unknown as Summary;

/** D-TAJWID-MUSHAF-1: `className` sets the look of the place that shows it (since 21 Dec 2026, the Mushaf's index). */
export function Tile({ store, onOpen, className = 'lib-tile lib-tj' }: { store: Store; onOpen: () => void; className?: string }) {
  const done = readTajwid(store).done;
  const n = summary.ids.filter((id) => done[id]).length;
  return (
    <button type="button" className={className} aria-label="دروس التجويد" onClick={onOpen}>
      <b>دروس التجويد</b>
      <small>{summary.lessons} درساً{n > 0 ? ` · أتممت ${n}` : ''}</small>
    </button>
  );
}
