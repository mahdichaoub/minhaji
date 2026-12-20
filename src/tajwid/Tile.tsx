// The Library's entry «دروس التجويد» (S33): one full-width tile, first on the first view. It reads only summary.json and
// the saved record, so the course itself (a large file) loads when the page opens.
import type { Store } from '../storage/store';
import summaryJson from './data/summary.json';
import { readTajwid } from './progress';
import type { Summary } from './types';
import './tile.css';

const summary = summaryJson as unknown as Summary;

export function Tile({ store, onOpen }: { store: Store; onOpen: () => void }) {
  const done = readTajwid(store).done;
  const n = summary.ids.filter((id) => done[id]).length;
  return (
    <button type="button" className="lib-tile lib-tj" aria-label="دروس التجويد" onClick={onOpen}>
      <b>دروس التجويد</b>
      <small>{summary.lessons} درساً{n > 0 ? ` · أتممت ${n}` : ''}</small>
    </button>
  );
}
