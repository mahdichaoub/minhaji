// The Home card flip (v23 `deckFlip(d,to,true)`, index.html 2659–2662), kept in one place so the cards on Home
// and every page change turn the same way (Mahdi, 16 Dec 2026: "Card flip everywhere").
// The old face swells a little, then turns edge-on and darkens in half the time; the new face waits edge-on for
// that half, turns in a little past flat and settles. `back` turns the other way, for going back.
import { MOTION } from './tokens';

/** A page change's turn in all, from the one motion system (D-PREM-2: 350–500 ms; v23's was 0.76 s). */
export const FLIP_MS = MOTION.page;
export const FLIP_OUT_EASE = MOTION.flipOut;
export const FLIP_IN_EASE = MOTION.flipIn;
const Q = 'perspective(1300px) ';

export function flipOutFrames(back = false): Keyframe[] {
  const s = back ? -1 : 1;
  return [
    { transform: `${Q}rotateY(0deg) scale(1)`, filter: 'brightness(1)' },
    { transform: `${Q}rotateY(0deg) scale(1.03)`, filter: 'brightness(1.06)', offset: 0.18 },
    { transform: `${Q}rotateY(${-90 * s}deg) scale(.95)`, filter: 'brightness(.8)' },
  ];
}

export function flipInFrames(back = false): Keyframe[] {
  const s = back ? -1 : 1;
  return [
    { transform: `${Q}rotateY(${90 * s}deg) scale(.95)`, filter: 'brightness(.8)' },
    { transform: `${Q}rotateY(${90 * s}deg) scale(.95)`, filter: 'brightness(.8)', offset: 0.5 },
    { transform: `${Q}rotateY(${-6 * s}deg) scale(1.01)`, filter: 'brightness(1.04)', offset: 0.86 },
    { transform: `${Q}rotateY(0deg) scale(1)`, filter: 'brightness(1)' },
  ];
}

/** Turns `from` out and `to` in, together; resolves through the returned animation of `to`. */
export function flipFaces(from: HTMLElement, to: HTMLElement, back = false, T = FLIP_MS): Animation {
  from.style.transformOrigin = '50% 50%';
  to.style.transformOrigin = '50% 50%';
  from.style.backfaceVisibility = 'hidden';
  from.animate(flipOutFrames(back), { duration: Math.round(T * 0.5), easing: FLIP_OUT_EASE, fill: 'forwards' });
  return to.animate(flipInFrames(back), { duration: T, easing: FLIP_IN_EASE });
}

/** A view that opens over the page turns in alone: from edge-on, a little past flat, then flat. */
export function flipInAloneFrames(): Keyframe[] {
  return [
    { transform: `${Q}rotateY(90deg) scale(.95)`, filter: 'brightness(.8)' },
    { transform: `${Q}rotateY(-6deg) scale(1.01)`, filter: 'brightness(1.04)', offset: 0.72 },
    { transform: `${Q}rotateY(0deg) scale(1)`, filter: 'brightness(1)' },
  ];
}

/** It closes by turning edge-on the other way, and goes once edge-on. */
export function flipOutAloneFrames(): Keyframe[] {
  return [
    { transform: `${Q}rotateY(0deg) scale(1)`, filter: 'brightness(1)' },
    { transform: `${Q}rotateY(0deg) scale(1.03)`, filter: 'brightness(1.06)', offset: 0.18 },
    { transform: `${Q}rotateY(90deg) scale(.95)`, filter: 'brightness(.8)' },
  ];
}

/**
 * The done card's soft turn (Mahdi, 17 Dec 2026: "the transition should be smooth"). The two cards overlap: the
 * done card turns away and fades while the next one already turns in and fades up, with no swell, no darkening,
 * no wait edge-on and no overshoot. Only movement and fading (D-PREM-2).
 */
export function softOutFrames(): Keyframe[] {
  return [
    { transform: `${Q}rotateY(0deg) translateX(0)`, opacity: 1 },
    { transform: `${Q}rotateY(-38deg) translateX(-6%)`, opacity: 0 },
  ];
}

export function softInFrames(): Keyframe[] {
  return [
    { transform: `${Q}rotateY(38deg) translateX(6%)`, opacity: 0 },
    { transform: `${Q}rotateY(38deg) translateX(6%)`, opacity: 0, offset: 0.22 },
    { transform: `${Q}rotateY(0deg) translateX(0)`, opacity: 1 },
  ];
}

export const SOFT_EASE = 'cubic-bezier(.25,.1,.25,1)';

/** Turns `from` away and `to` in softly, overlapping; resolves through the returned animation of `to`. */
export function softTurn(from: HTMLElement, to: HTMLElement, T: number): Animation {
  from.style.transformOrigin = '50% 50%';
  to.style.transformOrigin = '50% 50%';
  from.animate(softOutFrames(), { duration: Math.round(T * 0.62), easing: SOFT_EASE, fill: 'forwards' });
  return to.animate(softInFrames(), { duration: T, easing: SOFT_EASE });
}
