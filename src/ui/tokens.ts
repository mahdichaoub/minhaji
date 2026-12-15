// Design tokens: the teal and amber look (S17, D-S17-2; was «Nour», v18). The only place in the app with raw
// colours (CLAUDE.md rule 8). Everything else reads these through CSS variables (see applyLook in look.ts).
// Source: /mnt/project-files/manhaji-design/teal-amber-handoff.md §1, every text pair checked ≥ 4.5 (R06).

export type Look = 'light' | 'night';

export interface Palette {
  /** page background: the light sheet by day, teal by night */ bg: string;
  /** cards and tiles */ surface: string;
  /** quiet panels inside cards */ soft: string;
  /** main text */ ink: string;
  /** secondary text */ mute: string;
  /** emerald by day, light teal by night: links, icons, switches */ accent: string;
  /** text on an accent fill */ onAccent: string;
  /** amber: what matters now (primary button, active tab and chip, done marks, rings) */ gold: string;
  /** the amber gradient's lighter start */ gold2: string;
  /** amber that can be used as text */ goldInk: string;
  /** text on an amber surface */ onGold: string;
  /** missed / past time */ danger: string;
  /** hairlines and empty ring tracks */ line: string;
  /** the teal header and dark grounds */ head: string;
  /** cards on the teal header */ headCard: string;
  /** text on the teal header */ headInk: string;
  /** secondary text on the teal header */ headMute: string;
  /** amber text on the teal header */ headGold: string;
  /** hairlines on the teal header */ headLine: string;
  /** the tab bar */ bar: string;
  /** dimmed layer behind sheets */ scrim: string;
  /** card shadow */ shadow: string;
  /** the tasbih knob's dark track (S18) */ track: string;
  /** the soft amber the track fills with behind the knob (S18) */ trackFill: string;
  /** the amber glow around the tasbih knob (S18) */ glow: string;
}

export const PALETTES: Record<Look, Palette> = {
  light: {
    bg: '#f6f7f4',
    surface: '#ffffff',
    soft: '#eef3f1',
    ink: '#10302d',
    mute: '#5b6f6b',
    accent: '#0f6b5f',
    onAccent: '#ffffff',
    gold: '#f5a93a',
    gold2: '#ffc65c',
    goldInk: '#a35f0a',
    onGold: '#10302d',
    danger: '#c0392b',
    line: '#dfe7e4',
    head: '#0e3533',
    headCard: '#134542',
    headInk: '#eef5f3',
    headMute: '#b9d3ce',
    headGold: '#ffc65c',
    headLine: '#2a5c57',
    bar: '#ffffff',
    scrim: 'rgba(10, 40, 38, 0.45)',
    shadow: '0 3px 10px rgba(16, 48, 45, 0.07)',
    track: '#0a2826',
    trackFill: 'rgba(245, 169, 58, 0.3)',
    glow: '0 0 14px rgba(255, 198, 92, 0.6)',
  },
  night: {
    bg: '#0e3533',
    surface: '#134542',
    soft: '#1a4f4b',
    ink: '#eef5f3',
    mute: '#b9d3ce',
    accent: '#7fd6c6',
    onAccent: '#0a2826',
    gold: '#f5a93a',
    gold2: '#ffc65c',
    goldInk: '#ffc65c',
    onGold: '#10302d',
    danger: '#ff8a7a',
    line: '#2a5c57',
    head: '#0a2826',
    headCard: '#134542',
    headInk: '#eef5f3',
    headMute: '#b9d3ce',
    headGold: '#ffc65c',
    headLine: '#2a5c57',
    bar: '#0a2826',
    scrim: 'rgba(0, 0, 0, 0.55)',
    shadow: '0 3px 10px rgba(0, 0, 0, 0.3)',
    track: '#061c1a',
    trackFill: 'rgba(245, 169, 58, 0.3)',
    glow: '0 0 14px rgba(255, 198, 92, 0.6)',
  },
};

/** Text colours and the backgrounds they sit on. Each pair must reach 4.5 : 1 in both looks (R06). */
export const TEXT_PAIRS: ReadonlyArray<[keyof Palette, keyof Palette]> = [
  ['ink', 'bg'], ['ink', 'surface'], ['ink', 'soft'],
  ['mute', 'bg'], ['mute', 'surface'], ['mute', 'soft'],
  ['accent', 'bg'], ['accent', 'surface'],
  ['goldInk', 'bg'], ['goldInk', 'surface'],
  ['danger', 'bg'], ['danger', 'surface'],
  ['onAccent', 'accent'], ['onGold', 'gold'], ['onGold', 'gold2'],
  ['headInk', 'head'], ['headMute', 'head'], ['headGold', 'head'],
  ['headInk', 'headCard'], ['headMute', 'headCard'], ['headGold', 'headCard'],
  ['ink', 'bar'], ['mute', 'bar'],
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
  radius: 18,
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
