import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { contrast } from '../../src/ui/contrast';
import { cssVars, lookFor } from '../../src/ui/look';
import { FONTS, PALETTES, SIZE, TEXT_PAIRS, TYPE } from '../../src/ui/tokens';

const hex = (s: string) => /^#[0-9a-f]{6}$/i.test(s);

describe('R06: text contrast at least 4.5 : 1 in the light and night looks', () => {
  for (const look of ['light', 'night'] as const) {
    for (const [fg, bg] of TEXT_PAIRS) {
      it(`${look}: ${fg} on ${bg}`, () => {
        const a = PALETTES[look][fg], b = PALETTES[look][bg];
        expect(hex(a) && hex(b), `${fg}/${bg} must be #rrggbb`).toBe(true);
        expect(contrast(a, b), `${look} ${fg} ${a} on ${bg} ${b}`).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
  it('the contrast formula gives the known values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
});

describe('R04 and R05: sizes', () => {
  it('tap targets are 48 and the smallest text 13 (notes 14)', () => {
    expect(SIZE.tap).toBeGreaterThanOrEqual(48);
    expect(SIZE.minText).toBeGreaterThanOrEqual(13);
    expect(SIZE.minNote).toBeGreaterThanOrEqual(14);
    expect(Math.min(...Object.values(TYPE))).toBeGreaterThanOrEqual(13);
  });
  it('no font size under 13 px anywhere in the CSS', () => {
    const css = readFileSync('src/ui/ui.css', 'utf8');
    const sizes = [...css.matchAll(/font-size:\s*([\d.]+)px/g)].map((m) => Number(m[1]));
    expect(sizes.length).toBeGreaterThan(5);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(13);
  });
});

const RAW_HEX = /(?<![\w&])#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})\b/i;
const RAW_FN = /\b(rgba?|hsla?)\(/i;

describe('rule 8: Nour tokens only, no raw colours outside src/ui/tokens.ts', () => {
  it('the checker catches raw colours', () => {
    expect('color: #fff;').toMatch(RAW_HEX);
    expect('background:#1b6b5c').toMatch(RAW_HEX);
    expect('rgba(0,0,0,.4)').toMatch(RAW_FN);
    expect("location.hash = '#gallery'").not.toMatch(RAW_HEX);
  });
  const files: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(tsx?|css)$/.test(f) && !p.endsWith(join('ui', 'tokens.ts')) && !p.endsWith('fonts.css')) files.push(p);
    }
  };
  walk('src');
  it('scans the source files', () => expect(files.length).toBeGreaterThan(10));
  for (const f of files) {
    it(f, () => {
      const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
      expect(code).not.toMatch(RAW_HEX);
      expect(code).not.toMatch(RAW_FN);
    });
  }
});

describe('R01: the 5 fonts are packed in the app', () => {
  const css = readFileSync('src/ui/fonts/fonts.css', 'utf8');
  const families = ['Amiri', 'Amiri Quran', 'IBM Plex Sans Arabic', 'Reem Kufi', 'Oswald'];
  for (const fam of families) {
    it(`${fam} has an @font-face with a local file`, () => {
      expect(css).toContain(`font-family: '${fam}';`);
    });
  }
  it('every font file exists, is woff2, and nothing points outside the app', () => {
    const urls = [...css.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1]!);
    expect(urls.length).toBeGreaterThanOrEqual(15);
    for (const u of urls) {
      expect(u.startsWith('./files/')).toBe(true);
      const p = join('src/ui/fonts', u);
      expect(existsSync(p), p).toBe(true);
      expect([...readFileSync(p).subarray(0, 4)]).toEqual([0x77, 0x4f, 0x46, 0x32]); // 'wOF2'
    }
    expect(css).not.toMatch(/https?:/);
  });
  it('each family keeps its Open Font License text', () => {
    for (const f of ['amiri', 'amiriquran', 'ibmplexsansarabic', 'reemkufi', 'oswald'])
      expect(readFileSync(`src/ui/fonts/files/OFL-${f}.txt`, 'utf8')).toMatch(/SIL OPEN FONT LICENSE/i);
  });
  it('the font tokens name the right family first', () => {
    expect(FONTS.title.startsWith('"Reem Kufi"')).toBe(true);
    expect(FONTS.ui.startsWith('"IBM Plex Sans Arabic"')).toBe(true);
    expect(FONTS.text.startsWith('"Amiri"')).toBe(true);
    expect(FONTS.quran.startsWith('"Amiri Quran"')).toBe(true);
    expect(FONTS.number.startsWith('"Oswald"')).toBe(true);
  });
  it('pick 7: Reem Kufi is used only for big titles (24 px and up)', () => {
    const css = readFileSync('src/ui/ui.css', 'utf8');
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*var\(--font-title\)[^}]*)\}/g)];
    expect(rules.length).toBeGreaterThan(0);
    for (const [, sel, body] of rules) {
      const size = Number(/font-size:\s*(\d+)px/.exec(body!)?.[1] ?? 0);
      expect(size, `${sel!.trim()} uses Reem Kufi at ${size}px`).toBeGreaterThanOrEqual(24);
    }
  });
});

describe('R16: one night look, for dark mode and after Maghrib', () => {
  const day = (h: number, m = 0) => new Date(2026, 11, 14, h, m);
  const fajr = day(6, 2), maghrib = day(17, 36);
  const sunrise = fajr; // the tests below give the start of the day look
  it('auto: day is light, after Maghrib and before Fajr is night', () => {
    expect(lookFor({ setting: 'auto', systemDark: false, now: day(12), fajr: sunrise, maghrib })).toBe('light');
    expect(lookFor({ setting: 'auto', systemDark: false, now: day(17, 36), fajr: sunrise, maghrib })).toBe('night');
    expect(lookFor({ setting: 'auto', systemDark: false, now: day(5), fajr: sunrise, maghrib })).toBe('night');
  });
  it('v23 isNightNow: the day look comes back at Fajr, not at sunrise (Mahdi, 16 Dec 2026)', () => {
    expect(lookFor({ setting: 'auto', systemDark: false, now: day(6, 1), fajr, maghrib })).toBe('night');
    expect(lookFor({ setting: 'auto', systemDark: false, now: day(6, 2), fajr, maghrib })).toBe('light');
    expect(lookFor({ setting: 'auto', systemDark: false, now: day(6, 40), fajr, maghrib })).toBe('light');
  });
  it('the phone in dark mode gives the same night look', () => {
    expect(lookFor({ setting: 'auto', systemDark: true, now: day(12), fajr: sunrise, maghrib })).toBe('night');
  });
  it('a fixed choice wins', () => {
    expect(lookFor({ setting: 'light', systemDark: true, now: day(22), fajr: sunrise, maghrib })).toBe('light');
    expect(lookFor({ setting: 'night', systemDark: false, now: day(12), fajr: sunrise, maghrib })).toBe('night');
  });
  it('both looks give the same CSS variables, only the colours differ', () => {
    const a = cssVars('light'), b = cssVars('night');
    expect(Object.keys(a).sort()).toEqual(Object.keys(b).sort());
    expect(a['--tap']).toBe('48px');
  });
});

// Mahdi, 15 Dec 2026: "tasbih button are not as v23". v23's .tsorb and .tstrack (reference lines 1114–1118)
// use these exact colours, the same by day and at night (the counter page is always dark green).
describe('v23 tasbih press button colours', () => {
  it('match v23 in both looks and the word «اضغط» reads at 4.5 : 1 or more', () => {
    for (const look of ['light', 'night'] as const) {
      const p = PALETTES[look];
      expect([p.orbHi, p.orbMid, p.orbLo, p.orbInk]).toEqual(['#ffe2a8', '#f6b552', '#e2861f', '#173b38']);
      expect([p.orbGlow, p.orbRing, p.orbPulse]).toEqual(['rgba(242,165,65,.75)', 'rgba(242,165,65,.12)', 'rgba(242,165,65,.7)']);
      expect([p.trackFill, p.trackInset]).toEqual(['rgba(0,0,0,.22)', 'rgba(0,0,0,.35)']);
      // The word «اضغط» sits in the middle, between the light spot and the 45% body; the orb's edge is never under it.
      for (const bg of [p.orbHi, p.orbMid]) expect(contrast(p.orbInk, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('D-GOLD-1: the gold line style (Mahdi’s pick A, 16 Dec 2026)', () => {
  it('gives Home the same deep green tiles and gold in both looks', () => {
    for (const look of ['light', 'night'] as const) {
      const v = cssVars(look);
      expect(v['--gl-tile-mid']).toBe('#123f39');
      expect(v['--gl-gold']).toBe('#f1d27a');
      expect(v['--gl-title']).toBeTruthy();
    }
  });
  it('is what the Home shortcuts and prayer times card are drawn with', () => {
    const css = readFileSync('src/screens/home/home.css', 'utf8');
    expect(css).toMatch(/\.home-orb \{\s*background: radial-gradient\([^)]*var\(--gl-tile-hi\)/);
    expect(css).toContain('.pph h2 { color: var(--gl-title); }');
    expect(css).toMatch(/\.pk\[aria-pressed="true"\]::before \{ background: linear-gradient\(160deg, var\(--gl-gold\), var\(--gl-gold-deep\)\)/);
  });
});
