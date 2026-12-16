import { motionOff } from './frame';

/** How long a burst stays in the page, as v23 (`setTimeout(()=>fx.remove(),1800)`). */
export const SPARKLE_MS = 1800;
/** v23 throws 26 sparks per burst. */
export const SPARKLE_COUNT = 26;

/**
 * v23 `sparkle(el, green)` (reference line 2729): 26 sparks burst from the middle of `el`, fly out, then fall and fade.
 * Every third spark is round; with `green`, every fourth after that is green. Nothing happens when motion is off.
 */
export function sparkle(el: Element | null | undefined, green = false): HTMLElement | null {
  if (!el || motionOff() || typeof document === 'undefined') return null;
  const r = el.getBoundingClientRect();
  const fx = document.createElement('div');
  fx.className = 'spk';
  fx.setAttribute('aria-hidden', 'true');
  fx.style.left = `${r.left + r.width / 2}px`;
  fx.style.top = `${r.top + r.height / 2}px`;
  document.body.appendChild(fx);
  const R = Math.max(r.width, r.height) * 0.55;
  for (let i = 0; i < SPARKLE_COUNT; i++) {
    const p = document.createElement('i');
    if (i % 3 === 0) p.className = 'c';
    else if (green && i % 4 === 1) p.className = 'g';
    fx.appendChild(p);
    if (typeof p.animate !== 'function') continue;
    const a = (i / SPARKLE_COUNT) * Math.PI * 2 + Math.random() * 0.3;
    const dist = R + 40 + Math.random() * 70;
    const sc = 0.6 + Math.random() * 1.1;
    p.animate([
      { transform: 'translate(0,0) scale(.2) rotate(0)', opacity: 1 },
      { transform: `translate(${Math.cos(a) * dist * 0.6}px,${Math.sin(a) * dist * 0.6}px) scale(${sc}) rotate(${Math.floor(Math.random() * 180)}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${Math.cos(a) * dist}px,${Math.sin(a) * dist + 26}px) scale(0) rotate(240deg)`, opacity: 0 },
    ], { duration: 1000 + Math.random() * 500, easing: 'cubic-bezier(.16,1,.3,1)', delay: Math.random() * 100, fill: 'forwards' });
  }
  setTimeout(() => fx.remove(), SPARKLE_MS);
  // …and the button itself swells and glows gold for 0.9 s (v23 line 2733).
  if (typeof (el as HTMLElement).animate === 'function') {
    (el as HTMLElement).animate([
      { transform: 'scale(1)', boxShadow: '0 0 0 0 color-mix(in srgb, var(--gold) 85%, transparent)', filter: 'brightness(1)' },
      { transform: 'scale(1.12)', boxShadow: '0 0 34px 10px color-mix(in srgb, var(--spark-core) 75%, transparent)', filter: 'brightness(1.25)', offset: 0.3 },
      { transform: 'scale(1)', boxShadow: '0 0 0 46px color-mix(in srgb, var(--gold) 0%, transparent)', filter: 'brightness(1)' },
    ], { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  return fx;
}
