// Light and night looks (R16: one night look, the same for the phone's dark mode and after Maghrib).
import { PALETTES, FONTS, SIZE, MOTION, type Look, type Palette } from './tokens';

export type LookSetting = 'auto' | 'light' | 'night';

export interface LookInput {
  setting: LookSetting;
  /** the phone is in dark mode */
  systemDark: boolean;
  now: Date;
  /** today's sunrise and Maghrib, if known */
  sunrise?: Date;
  maghrib?: Date;
}

/** Night from Maghrib until sunrise, or whenever the phone is dark, unless the user fixed a look. */
export function lookFor({ setting, systemDark, now, sunrise, maghrib }: LookInput): Look {
  if (setting !== 'auto') return setting;
  if (systemDark) return 'night';
  if (sunrise && maghrib) {
    const t = now.getTime();
    if (t >= maghrib.getTime() || t < sunrise.getTime()) return 'night';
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
  v['--ease-out'] = 'cubic-bezier(.22,1,.36,1)';
  v['--wall'] = wallPattern(p.headInk);
  return v;
}

/** v23's star lattice behind the green headers (reference line 454): one 56 px tile, drawn in the header text colour. */
export function wallPattern(stroke: string): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'>` +
    `<g fill='none' stroke='${stroke}' stroke-width='1'>` +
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
