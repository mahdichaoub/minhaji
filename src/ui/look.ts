// Light and night looks (R16: one night look). As v23's wantTheme (line 2989): «تلقائي» follows the clock alone, night
// from Maghrib until Fajr; the phone's own dark mode does not turn the app dark by day (Mahdi's picture, 16 Dec 2026).
import { PALETTES, FONTS, SIZE, MOTION, type Look, type Palette } from './tokens';

export type LookSetting = 'auto' | 'light' | 'night';

export interface LookInput {
  setting: LookSetting;
  now: Date;
  /** today's Fajr and Maghrib, if known */
  fajr?: Date;
  maghrib?: Date;
}

/** Night from Maghrib until Fajr (v23 isNightNow), unless the user fixed a look («فاتح دائماً» or «ليلي دائماً»). */
export function lookFor({ setting, now, fajr, maghrib }: LookInput): Look {
  if (setting !== 'auto') return setting;
  if (fajr && maghrib) {
    const t = now.getTime();
    if (t >= maghrib.getTime() || t < fajr.getTime()) return 'night';
  }
  return 'light';
}

const kebab = (k: string) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

/** CSS variables for one look: --bg, --surface, --on-accent … plus fonts, sizes and motion. */
export function cssVars(look: Look): Record<string, string> {
  const p: Palette = PALETTES[look];
  const v: Record<string, string> = {};
  for (const [k, val] of Object.entries(p)) v['--' + kebab(k)] = val;
  for (const [k, val] of Object.entries(FONTS)) v['--font-' + k] = val;
  v['--tap'] = SIZE.tap + 'px';
  v['--radius'] = SIZE.radius + 'px';
  v['--radius-small'] = SIZE.radiusSmall + 'px';
  v['--gap'] = SIZE.gap + 'px';
  v['--page-pad'] = SIZE.pagePad + 'px';
  v['--turn'] = MOTION.turn + 'ms';
  v['--flip'] = MOTION.flip + 'ms';
  v['--ease'] = MOTION.ease;
  v['--ease-out'] = MOTION.easeOut;
  v['--t-micro'] = MOTION.micro + 'ms';
  v['--t-card'] = MOTION.card + 'ms';
  v['--t-page'] = MOTION.page + 'ms';
  v['--t-panel'] = MOTION.panel + 'ms';
  v['--t-enter'] = MOTION.enter + 'ms';
  v['--wall'] = wallPattern(p.headInk);
  v['--wall-faint'] = wallPattern(p.headInk, 0.06);
  v['--wall-gold'] = wallPattern(p.headGold);
  v['--medal'] = medalPattern(p);
  v['--band'] = bandPattern(p);
  return v;
}

/** v23's ayah medallion (reference line 136, #qv --med): an eight-point star with two rings, in the paper colours. */
export function medalPattern(p: Pick<Palette, 'medFill' | 'medStroke' | 'medRing'>): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'>` +
    `<path d='M24 2.5l5.6 6.2 8.3-.8.8 8.3 6.2 5.6-6.2 5.6-.8 8.3-8.3-.8L24 45.5l-5.6-6.2-8.3.8-.8-8.3L3.1 24l6.2-5.6.8-8.3 8.3.8z' fill='${p.medFill}' stroke='${p.medStroke}' stroke-width='2'/>` +
    `<circle cx='24' cy='24' r='13.5' fill='none' stroke='${p.medRing}' stroke-width='1.6'/>` +
    `<circle cx='24' cy='24' r='16.5' fill='none' stroke='${p.medStroke}' stroke-width='.9' stroke-dasharray='1.6 1.8'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** v23's surah band tile (reference line 136, #qv --band): a star on a gold-cream tile. */
export function bandPattern(p: Pick<Palette, 'bandFill' | 'bandStroke'>): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'>` +
    `<rect width='28' height='28' fill='${p.bandFill}'/>` +
    `<path d='M14 2l3 6.5 7 .5-5 5 1.5 7L14 17.5 7.5 21 9 14 4 9l7-.5z' fill='none' stroke='${p.bandStroke}' stroke-width='1.2'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** v23's star lattice behind the green headers (reference line 454): one 56 px tile, drawn in the header text colour. */
export function wallPattern(stroke: string, opacity = 1): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'>` +
    `<g fill='none' stroke='${stroke}' stroke-width='1'${opacity < 1 ? ` stroke-opacity='${opacity}'` : ''}>` +
    `<path d='M28 4l7 10.5 12.4-2.1-2.1 12.4L56 28l-10.7 7.2 2.1 12.4-12.4-2.1L28 56l-7.1-10.5-12.4 2.1 2.1-12.4L0 28l10.6-7.2L8.5 8.4l12.4 2.1z'/>` +
    `<circle cx='28' cy='28' r='9'/></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Puts the look on the page: CSS variables on <html> and data-look="light|night". */
export function applyLook(look: Look, root: HTMLElement = document.documentElement): void {
  for (const [k, val] of Object.entries(cssVars(look))) root.style.setProperty(k, val);
  root.dataset.look = look;
  root.style.colorScheme = look === 'night' ? 'dark' : 'light';
}
