// Nour design tokens (v18 look: cream + emerald + gold). The only place in the app with raw colours
// (CLAUDE.md rule 8). Everything else reads these through CSS variables (see applyLook in look.ts).
// Source: reference/v23 index.html line 3382 (Nour) and line 21 (night values), adjusted for contrast ≥ 4.5 (R06).
// The head* colours are v23's dark green patterned header (.hero, line 453), the same in both looks (S19).

export type Look = 'light' | 'night';

export interface Palette {
  /** page background */ bg: string;
  /** cards */ surface: string;
  /** quiet panels inside cards */ soft: string;
  /** main text */ ink: string;
  /** secondary text */ mute: string;
  /** emerald: links, active items, primary buttons */ accent: string;
  /** text on an emerald button */ onAccent: string;
  /** gold: rings, highlights, the «الآن» card (decor, not small text) */ gold: string;
  /** gold that can be used as text */ goldInk: string;
  /** text on a gold surface */ onGold: string;
  /** missed / past time */ danger: string;
  /** hairlines and empty ring tracks */ line: string;
  /** dimmed layer behind sheets and the menu */ scrim: string;
  /** card shadow */ shadow: string;
  /** v23 dark green header (--deep) */ head: string;
  /** lighter corner of the header glow */ headHi: string;
  /** darker edge of the header glow */ headLo: string;
  /** cards on the green header */ headCard: string;
  /** text on the green header */ headInk: string;
  /** secondary text on the green header */ headMute: string;
  /** saffron text on the green header */ headGold: string;
  /** hairlines on the green header */ headLine: string;
  /** mint location pin on the green header (decor) */ headMint: string;
  /** light end of the saffron «الآن» card */ goldHi: string;
  /** deep end of the saffron «الآن» card */ goldLo: string;
}

export const PALETTES: Record<Look, Palette> = {
  light: {
    bg: '#f6f1e6',
    surface: '#fffdf8',
    soft: '#faf6ec',
    ink: '#1b2b27',
    mute: '#646c5b',
    accent: '#1b6b5c',
    onAccent: '#ffffff',
    gold: '#f2a541',
    goldInk: '#94560a',
    onGold: '#173b38',
    danger: '#b9372a',
    line: '#e7dfce',
    scrim: 'rgba(20, 30, 25, 0.45)',
    shadow: '0 1px 2px rgba(60,45,10,.05), 0 16px 36px -18px rgba(60,45,10,.22)',
    head: '#1d4a42',
    headHi: '#2c625c',
    headLo: '#163633',
    headCard: '#275a52',
    headInk: '#ffffff',
    headMute: '#c4dbd5',
    headGold: '#f7c46c',
    headLine: '#3a6b62',
    headMint: '#7fe0b8',
    goldHi: '#f9cd7a',
    goldLo: '#eb8f2c',
  },
  night: {
    bg: '#0d1816',
    surface: '#152422',
    soft: '#18261f',
    ink: '#e9f0ec',
    mute: '#a3b5ad',
    accent: '#6fd3c2',
    onAccent: '#0d1816',
    gold: '#f2a541',
    goldInk: '#f2a541',
    onGold: '#173b38',
    danger: '#ff8a7a',
    line: '#2b3f3a',
    scrim: 'rgba(0, 0, 0, 0.6)',
    shadow: '0 1px 2px rgba(0,0,0,.3), 0 16px 36px -18px rgba(0,0,0,.6)',
    head: '#1d4a42',
    headHi: '#2c625c',
    headLo: '#163633',
    headCard: '#275a52',
    headInk: '#ffffff',
    headMute: '#c4dbd5',
    headGold: '#f7c46c',
    headLine: '#3a6b62',
    headMint: '#7fe0b8',
    goldHi: '#f9cd7a',
    goldLo: '#eb8f2c',
  },
};

/** Text colours and the backgrounds they sit on. Each pair must reach 4.5 : 1 in both looks (R06). */
export const TEXT_PAIRS: ReadonlyArray<[keyof Palette, keyof Palette]> = [
  ['ink', 'bg'], ['ink', 'surface'], ['ink', 'soft'],
  ['mute', 'bg'], ['mute', 'surface'], ['mute', 'soft'],
  ['accent', 'bg'], ['accent', 'surface'],
  ['goldInk', 'bg'], ['goldInk', 'surface'],
  ['danger', 'bg'], ['danger', 'surface'],
  ['onAccent', 'accent'], ['onGold', 'gold'],
  ['headInk', 'head'], ['headMute', 'head'], ['headGold', 'head'],
  ['headInk', 'headCard'], ['headMute', 'headCard'], ['headGold', 'headCard'],
  ['headInk', 'headHi'], ['headMute', 'headHi'],
  ['onGold', 'goldHi'], ['onGold', 'goldLo'],
];

export const FONTS = {
  /** big titles only (pick 7) */ title: '"Reem Kufi", "IBM Plex Sans Arabic", sans-serif',
  /** everything else, small titles included */ ui: '"IBM Plex Sans Arabic", system-ui, sans-serif',
  /** dhikr and hadith text */ text: '"Amiri", "IBM Plex Sans Arabic", serif',
  /** Quran pages */ quran: '"Amiri Quran", "Amiri", serif',
  /** big numbers (Latin digits) */ number: '"Oswald", "IBM Plex Sans Arabic", sans-serif',
} as const;

export const SIZE = {
  /** smallest tap target, in CSS px = dp (pick 6, R04) */ tap: 48,
  /** smallest text (R05) */ minText: 13,
  /** smallest note under a dhikr (R05) */ minNote: 14,
  radius: 22,
  radiusSmall: 14,
  gap: 12,
  pagePad: 16,
} as const;

export const TYPE = {
  /** Reem Kufi starts here: nothing smaller uses the title font */ bigTitle: 24,
  title: 18,
  body: 16,
  small: 14,
  tiny: 13,
} as const;

export const MOTION = {
  /** page and card turns */ turn: 320,
  /** the card flip when a card is done (must-keep, about 760 ms in all) */ flip: 380,
  ease: 'cubic-bezier(.2,.8,.2,1)',
} as const;

/**
 * The opening animation (Mahdi's request of 15 Dec 2026, D-SPLASH-1): deep emerald and premium gold, the same in
 * both looks. Also the Android opening ground (`splash_background`) and the first colour of index.html, so the
 * phone's own opening screen, the page before the app runs and the animation are one colour: no flash.
 */
export const SPLASH = {
  /** the emerald ground */ bg: '#063f35',
  /** the darkness at the edges */ deep: '#021a16',
  /** premium gold */ gold: '#d9b25f',
  /** the bright gold of the light sweep and highlights */ goldLight: '#f7e3a8',
  /** the darker gold at the bottom of the letters */ goldDeep: '#a87a2c',
  /** the tagline (soft gold-cream, 4.5 : 1 or more on the ground) */ tagline: '#e9dcb8',
  /** the central light and the halo */ light: 'rgba(247, 214, 140, 0.55)',
  /** a faint version of it, for the geometric pattern and far particles */ faint: 'rgba(217, 178, 95, 0.10)',
  /** the emblem's glow */ glow: 'rgba(247, 214, 140, 0.45)',
  /** the shadow under the emblem */ shade: 'rgba(0, 0, 0, 0.45)',
} as const;

/** The opening's timeline, in ms. Tapping or back skips it; with reduced motion only the still last frame shows. */
export const SPLASH_TIME = {
  /** when the app starts fading in behind the opening */ leave: 3900,
  /** when the opening is gone */ end: 4500,
  /** how long the still frame stays with reduced motion */ still: 1200,
} as const;
