// The phone's two bars (D-BARS-1): the status bar at the top and the 3-button bar at the bottom take the app's own
// colours, never Android's white. The top is the green header's colour; the bottom is whatever the page shows at
// its bottom edge (the cream page by day, the dark page at night, the green pages, the opening's emerald).
// Android draws the bars from these colours when the phone's web view cannot draw under them (older web views and
// Android 14 and below), and the bar icons turn light on a dark colour and dark on a light one.
// The Java side is android/app/src/main/java/com/mahdicorp/manhaji/BarsPlugin.java. In a browser nothing runs.
import { registerPlugin } from '@capacitor/core';
import { luminance } from '../ui/contrast';
import { isPhoneApp } from './reminders';

/** What Android is told: two colours (#rrggbb) and whether each bar's icons are drawn light. */
export interface BarPaint { top: string; bottom: string; lightTopIcons: boolean; lightBottomIcons: boolean }

interface BarsPlugin { paint(o: BarPaint): Promise<void> }
const Bars = registerPlugin<BarsPlugin>('Bars');

/** Light icons on a dark colour, dark icons on a light one (the WCAG middle grey, luminance 0.179). */
export const lightIconsOn = (hex: string): boolean => luminance(hex) < 0.179;

export function barsFor(top: string, bottom: string): BarPaint {
  return { top, bottom, lightTopIcons: lightIconsOn(top), lightBottomIcons: lightIconsOn(bottom) };
}

/** `rgb(…)`, `rgba(…)` or `#rgb` / `#rrggbb` → `#rrggbb`; a see-through colour (alpha under 0.5) → null. */
export function toHex(css: string): string | null {
  const s = css.trim().toLowerCase();
  const h = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(s);
  if (h) return h[1]!.length === 6 ? s : '#' + [...h[1]!].map((c) => c + c).join('');
  const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(s);
  if (!m) return null;
  if (m[4] !== undefined) {
    const a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    if (a < 0.5) return null;
  }
  return '#' + [m[1], m[2], m[3]].map((v) => Math.round(Math.min(255, parseFloat(v!))).toString(16).padStart(2, '0')).join('');
}

/** The colour a box shows: its own solid colour, else the last colour of its gradient (the colour at its edge). */
export function boxColour(backgroundColor: string, backgroundImage: string): string | null {
  const own = toHex(backgroundColor);
  if (own) return own;
  if (!backgroundImage || backgroundImage === 'none') return null;
  const all = backgroundImage.match(/rgba?\([^)]*\)|#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) ?? [];
  for (let i = all.length - 1; i >= 0; i--) {
    const c = toHex(all[i]!);
    if (c) return c;
  }
  return null;
}

/** The colour seen at one point of the screen: the first box, from the top one down, that has a colour. */
export function colourAt(x: number, y: number, doc: Document = document): string | null {
  for (let el = doc.elementFromPoint?.(x, y) ?? null; el; el = el.parentElement) {
    const st = doc.defaultView!.getComputedStyle(el);
    const c = boxColour(st.backgroundColor, st.backgroundImage);
    if (c) return c;
  }
  return null;
}

/** Reads the page's top and bottom colours now. The top is the header green (--head), as on every page. */
export function readBars(doc: Document = document): BarPaint | null {
  const root = doc.defaultView!.getComputedStyle(doc.documentElement);
  const top = toHex(root.getPropertyValue('--head'));
  const page = toHex(root.getPropertyValue('--bg'));
  if (!top || !page) return null;
  const w = doc.documentElement.clientWidth, h = doc.documentElement.clientHeight;
  const bottom = colourAt(w / 2, h - 2, doc) ?? page;
  return barsFor(top, bottom);
}

/** On the phone app: paint the bars now and again whenever the page or the look changes (a short wait in between). */
export function installPhoneBars(doc: Document = document): void {
  if (!isPhoneApp()) return;
  let last = '';
  let timer: ReturnType<typeof setTimeout> | undefined;
  const paint = () => {
    timer = undefined;
    const b = readBars(doc);
    if (!b) return;
    const key = JSON.stringify(b);
    if (key === last) return;
    last = key;
    Bars.paint(b).catch(() => { last = ''; });
  };
  const soon = () => { if (timer === undefined) timer = setTimeout(paint, 150); };
  new MutationObserver(soon).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'data-page', 'data-look'] });
  doc.defaultView!.addEventListener('resize', soon);
  doc.addEventListener('visibilitychange', () => { last = ''; soon(); });
  soon();
}
