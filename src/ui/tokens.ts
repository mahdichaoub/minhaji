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
  /** v23 `.shbg`: the dim behind a sheet, the same in both looks */ sheetScrim: string;
  /** v23 `.sheet` shadow above a sheet */ sheetShade: string;
  /** v23 `.pullh` shadow under the next page's name */ pullShade: string;
  /** v23 `.spk i.c`: the round sparks of a done burst */ sparkCore: string;
  /** v23 `.lpr`: the dark round of the 2-second hold ring */ holdRing: string;
  /** v23 `.lpr circle`: the empty track of the hold ring */ holdTrack: string;
  /** v23 `.lpr .f`: the gold that fills the hold ring */ holdFill: string;
  /** v23 `#qBody .ay.hold`: an ayah being held */ holdAyah: string;
  /** v23 `#qBody .ay.bm`: the saved ayah's glow */ markAyah: string;
  /** v23 `#qBody .ay.bm`: the saved ayah's ring */ markRing: string;
  /** v23 `#qBody .ay.bm::before`: deep end of the small ribbon */ markRibbon: string;
  /** v23 `.spk i.g`: the green sparks of a done burst */ sparkGreen: string;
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
  /** done / on time, as text on the green pages (S20 calendar) */ headOk: string;
  /** missed, as text on the green pages (S20 calendar) */ headMiss: string;
  /** Home's sky header (S27, v23 .hero line 453 by day, `.nite #vHome .hero` line 3297 at night): glow corner */ heroHi: string;
  /** Home's sky header: middle */ heroMid: string;
  /** Home's sky header: edge */ heroLo: string;
  /** the night stars on Home's sky (v23 line 3298, decor) */ star: string;
  /** the blue night stars (decor) */ starBlue: string;
  /** the «الآن» ring's progress on the saffron card (v23 #nowRing, decor) */ ringOnGold: string;
  /** the night tint of the prayers card (v23 line 3303, decor) */ nightTint: string;
  /** tasbih beads: highlight, body and shade (v23 #bdG) */ beadHi: string;
  /** tasbih bead body */ beadMid: string;
  /** tasbih bead shade */ beadLo: string;
  /** tasbih press button «اضغط» (v23 .tsorb line 1115): light spot of the saffron orb */ orbHi: string;
  /** tasbih press button: orb body (45%) */ orbMid: string;
  /** tasbih press button: orb edge */ orbLo: string;
  /** tasbih press button: its word «اضغط» */ orbInk: string;
  /** tasbih press button: the saffron glow under it */ orbGlow: string;
  /** tasbih press button: the faint 8 px ring around it */ orbRing: string;
  /** tasbih press button: the pulse ring on each press (v23 @keyframes tsp) */ orbPulse: string;
  /** tasbih press button: the dark track behind it (v23 .tstrack) */ trackFill: string;
  /** tasbih press button: the track's inner shadow */ trackInset: string;
  /** mushaf paper (v23 #qv --pp): cream by day, dark at night */ paper: string;
  /** around the mushaf paper (--pbg) */ paperBg: string;
  /** Quran text on the paper (--pink) */ paperInk: string;
  /** page head and foot text on the paper (--pmute) */ paperMute: string;
  /** ayah and surah numbers (--pnum) */ paperNum: string;
  /** the Name of Allah in red, when chosen (--pred) */ paperRed: string;
  /** inner frame of the paper and surah band (--pfr) */ paperFrame: string;
  /** outer frame of the paper (--pfr2) */ paperFrame2: string;
  /** ayah medallion fill */ medFill: string;
  /** ayah medallion edge and dotted ring */ medStroke: string;
  /** ayah medallion inner ring */ medRing: string;
  /** surah band tile */ bandFill: string;
  /** surah band star */ bandStroke: string;
  /** the day plan's 6 parts (v23 CATS, the same in both looks): faith, family, sport, reading, self, projects */ catDin: string;
  catAhl: string;
  catSport: string;
  catRead: string;
  catNafs: string;
  catProj: string;
  /** the day plan's fixed blocks (v23 buildPlan): prayer, work, free time, bedtime */ plSalat: string;
  plWork: string;
  plFree: string;
  plSleep: string;
  /** the green «قسّم» button of the plan editor (v23 .plsp) and its glow, and the new piece's ring (.plnew) */ plSplit: string;
  plSplitInk: string;
  plSplitGlow: string;
  plNewRing: string;
  plNewRingEnd: string;
  /** Mahdi's pick A "gold line" (16 Dec 2026, D-GOLD-1): Home's 4 shortcut tiles, glow corner (decor, same in both looks) */ glTileHi: string;
  /** gold line tiles: body */ glTileMid: string;
  /** gold line tiles: edge */ glTileLo: string;
  /** gold line: the icons, tile frames and the filled done circle's light end (decor) */ glGold: string;
  /** gold line: the filled done circle's deep end (decor) */ glGoldDeep: string;
  /** gold line: rings on the prayer pictures, done circles and bells (decor) */ glRing: string;
  /** gold line: the «أوقات الصلاة» title, as text */ glTitle: string;
  /** gold line: the tick on a filled gold done circle */ glOnGold: string;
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
    sheetScrim: 'rgba(6, 20, 16, 0.45)',
    sheetShade: 'rgba(0, 0, 0, 0.2)',
    pullShade: 'rgba(0, 0, 0, 0.5)',
    sparkCore: '#ffd98d',
    holdRing: 'rgba(16, 37, 33, 0.9)',
    holdTrack: 'rgba(255, 255, 255, 0.18)',
    holdFill: '#f4b446',
    holdAyah: 'rgba(244, 180, 70, 0.35)',
    markAyah: 'rgba(244, 180, 70, 0.26)',
    markRing: 'rgba(244, 180, 70, 0.55)',
    markRibbon: '#e08a1e',
    sparkGreen: '#2fbf8f',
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
    headOk: '#7fe0b8',
    headMiss: '#ffb3a6',
    heroHi: '#2c625c',
    heroMid: '#1d4a42',
    heroLo: '#163633',
    star: '#ffffff',
    starBlue: '#cfe3ff',
    ringOnGold: '#823e00',
    nightTint: '#13304a',
    beadHi: '#fff1cf',
    beadMid: '#f3a948',
    beadLo: '#7f430b',
    orbHi: '#ffe2a8',
    orbMid: '#f6b552',
    orbLo: '#e2861f',
    orbInk: '#173b38',
    orbGlow: 'rgba(242,165,65,.75)',
    orbRing: 'rgba(242,165,65,.12)',
    orbPulse: 'rgba(242,165,65,.7)',
    trackFill: 'rgba(0,0,0,.22)',
    trackInset: 'rgba(0,0,0,.35)',
    paper: '#f6eed8',
    paperBg: '#e7dcc2',
    paperInk: '#1f1a12',
    paperMute: '#7a6748',
    paperNum: '#5a4320',
    paperRed: '#b3261e',
    paperFrame: '#a8844a',
    paperFrame2: '#d9c08a',
    medFill: '#f3e2b3',
    medStroke: '#8a6a33',
    medRing: '#b38d4a',
    bandFill: '#efe1bb',
    bandStroke: '#b89355',
    catDin: '#0f6b52',
    catAhl: '#b4562f',
    catSport: '#3550c8',
    catRead: '#7a4e9c',
    catNafs: '#5b7a2a',
    catProj: '#c98a0c',
    plSalat: '#0c3b30',
    plWork: '#56655e',
    plFree: '#9db0a8',
    plSleep: '#3a3f6b',
    plSplit: '#2fbf8f',
    plSplitInk: '#ffffff',
    plSplitGlow: 'rgba(47,191,143,.9)',
    plNewRing: 'rgba(47,191,143,.8)',
    plNewRingEnd: 'rgba(47,191,143,0)',
    glTileHi: '#2a7065',
    glTileMid: '#123f39',
    glTileLo: '#0b2925',
    glGold: '#f1d27a',
    glGoldDeep: '#b8862b',
    glRing: '#c9a24c',
    glTitle: '#8a6417',
    glOnGold: '#123f39',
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
    sheetScrim: 'rgba(6, 20, 16, 0.45)',
    sheetShade: 'rgba(0, 0, 0, 0.2)',
    pullShade: 'rgba(0, 0, 0, 0.5)',
    sparkCore: '#ffd98d',
    holdRing: 'rgba(16, 37, 33, 0.9)',
    holdTrack: 'rgba(255, 255, 255, 0.18)',
    holdFill: '#f4b446',
    holdAyah: 'rgba(244, 180, 70, 0.35)',
    markAyah: 'rgba(244, 180, 70, 0.26)',
    markRing: 'rgba(244, 180, 70, 0.55)',
    markRibbon: '#e08a1e',
    sparkGreen: '#2fbf8f',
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
    headOk: '#7fe0b8',
    headMiss: '#ffb3a6',
    heroHi: '#1c3d55',
    heroMid: '#10283a',
    heroLo: '#0a1724',
    star: '#ffffff',
    starBlue: '#cfe3ff',
    ringOnGold: '#823e00',
    nightTint: '#13304a',
    beadHi: '#fff1cf',
    beadMid: '#f3a948',
    beadLo: '#7f430b',
    orbHi: '#ffe2a8',
    orbMid: '#f6b552',
    orbLo: '#e2861f',
    orbInk: '#173b38',
    orbGlow: 'rgba(242,165,65,.75)',
    orbRing: 'rgba(242,165,65,.12)',
    orbPulse: 'rgba(242,165,65,.7)',
    trackFill: 'rgba(0,0,0,.22)',
    trackInset: 'rgba(0,0,0,.35)',
    paper: '#151b1a',
    paperBg: '#0b100f',
    paperInk: '#ebe4d0',
    paperMute: '#a99c7f',
    paperNum: '#f2d79b',
    paperRed: '#ff8f80',
    paperFrame: '#b8955a',
    paperFrame2: '#5e4d2c',
    medFill: '#2c2616',
    medStroke: '#c9a560',
    medRing: '#8f7440',
    bandFill: '#211c11',
    bandStroke: '#8f7440',
    catDin: '#0f6b52',
    catAhl: '#b4562f',
    catSport: '#3550c8',
    catRead: '#7a4e9c',
    catNafs: '#5b7a2a',
    catProj: '#c98a0c',
    plSalat: '#0c3b30',
    plWork: '#56655e',
    plFree: '#9db0a8',
    plSleep: '#3a3f6b',
    plSplit: '#2fbf8f',
    plSplitInk: '#ffffff',
    plSplitGlow: 'rgba(47,191,143,.9)',
    plNewRing: 'rgba(47,191,143,.8)',
    plNewRingEnd: 'rgba(47,191,143,0)',
    glTileHi: '#2a7065',
    glTileMid: '#123f39',
    glTileLo: '#0b2925',
    glGold: '#f1d27a',
    glGoldDeep: '#b8862b',
    glRing: '#d9b45a',
    glTitle: '#d9b45a',
    glOnGold: '#123f39',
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
  ['headInk', 'heroHi'], ['headInk', 'heroMid'], ['headInk', 'heroLo'], ['headMute', 'heroMid'], ['headMute', 'heroLo'],
  ['onGold', 'goldHi'], ['onGold', 'goldLo'],
  ['orbInk', 'orbHi'], ['orbInk', 'orbMid'], // the word sits in the orb's middle; the edge colour (orbLo) is never under it
  ['headOk', 'head'], ['headOk', 'headCard'], ['head', 'headOk'], ['headMiss', 'head'], ['headMiss', 'headCard'],
  ['paperInk', 'paper'], ['paperMute', 'paper'], ['paperNum', 'paper'], ['paperRed', 'paper'],
  ['paperNum', 'medFill'], ['paperInk', 'bandFill'],
  ['glTitle', 'surface'], ['glGold', 'glTileMid'], ['glOnGold', 'glGold'],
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

/**
 * Home's 4 shortcut squares (S27, v23 `nav.qa .qai` line 557 and its fill, line 3318): each square is a gradient
 * from its light colour to its deep colour, with a white icon. The same in both looks, as in v23.
 */
export const TILES = {
  quran: ['#f6b65a', '#c96f0d'],
  nawawi: ['#43c3ae', '#17695e'],
  tasbih: ['#9aa7ff', '#3a4fc4'],
  calendar: ['#ecc867', '#a9760f'],
} as const;

// v23 pictures (S20): the colours of the water drop, lantern, Quran stand, mosque, prayer rug, moon and the seven
// prayer skies, taken unchanged from reference/v23/index.html (lines 2599–2609). The same in both looks, as in v23.
// `src/ui/art.ts` holds the shapes, with {0}, {1}… where these colours go.
export const ART_COLOURS = {
  mosque: ['#fffaf0', '#e2d3b0', '#48b09a', '#1f6f65', '#123f39', '#ffe7a8', '#cf8a22', 'rgba(0,0,0,.14)', '#cbb88e', 'rgba(255,255,255,.35)', '#174a44', '#2c625c'],
  rug: ['#b63b35', '#6e1d1b', '#ffe2a0', '#c98a24', '#1f6f65', '#123f39', 'rgba(0,0,0,.16)', '#e8c27a'],
  drop: ['#9ee6ff', '#3aa7e0', '#1b5fa8', 'rgba(58,167,224,.35)', 'rgba(58,167,224,0)', 'rgba(58,167,224,.45)', 'rgba(58,167,224,.6)', 'rgba(255,255,255,.75)', 'rgba(255,255,255,.6)'],
  book: ['#e9dcb9', '#fffaf0', '#d9c79c', '#c58548', '#6b3c15', '#2f8f7c', '#0d4239', '#ffe7a8', '#c4841f', 'rgba(255,228,160,.55)', 'rgba(255,228,160,0)', 'rgba(0,0,0,.25)', '#8a7650', 'rgba(120,90,40,.35)', '#f2a541'],
  lamp: ['rgba(255,236,170,.95)', 'rgba(255,190,90,.55)', 'rgba(255,190,90,0)', '#6b4214', '#e2b062', '#f6d48f', '#fff7d6', '#ff9f2e', '#5a3a12', 'rgba(255,226,150,.35)', '#fff'],
  moon: ['#2a3d7a', '#0b1233', '#fff6d6', '#f6d58b', '#d7a246', 'rgba(255,226,150,.5)', 'rgba(255,226,150,0)', '#fff'],
  'sky_fajr': ['#27346e', '#c8708f', '#f4bd7a', '#ffd49a', '#ffe0a8', '#fff', '#173b38'],
  'sky_sunrise': ['#3f5ea8', '#f09a6d', '#ffd79a', '#ffd49a', '#ffe0a8', '#173b38'],
  'sky_dhuhr': ['#2a7bd3', '#79bdf0', '#d3ecfc', '#fff6c8', '#fff3b0', '#173b38'],
  'sky_asr': ['#4a82c4', '#e6b46a', '#f8deac', '#ffe2a0', '#ffd27a', '#173b38'],
  'sky_maghrib': ['#2a2462', '#c4475d', '#f39a54', '#ff9a5a', '#ffb26b', '#2a1830'],
  'sky_isha': ['#0a1233', '#15255c', '#24387e', '#f8e3a6', '#fff', '#060a1c'],
  'sky_nawm': ['#03071a', '#0a1336', '#131e48', '#f8e3a6', '#fff', '#060a1c'],
} as const;
