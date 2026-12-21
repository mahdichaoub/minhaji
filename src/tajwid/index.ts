// The one door of the tajwid course (S33, D-TAJWID-2). Nothing outside src/tajwid/ imports any other file of this
// folder; App.tsx uses `page` and `Page`, the Mushaf (D-TAJWID-MUSHAF-1) uses `Tile`. `on = false` hides the tile and the route.
import { Page } from './Page';
import { Tile } from './Tile';

export const tajwid = { on: true, page: 'tajwid', Page, Tile } as const;
