import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadQuran } from '../../src/content';
import { paperParts, refLabel } from '../../src/tajwid/logic';

// S33 rewrite of S32's tajwid unit test (D-TAJWID-1 kept its behaviours: the lit words, the reference line, the
// Nour-only styles). The S32 content checks (6 units, 23 lessons, rule null) are replaced by tajwid-import.test.ts.
// paperParts(q, s, a, lit) cuts an ayah from quran.json into parts: { ok, surah, parts: [{ text, lit }] }.
// refLabel(q, s, a) gives «البقرة · 18» with Latin digits.

const cssFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? cssFiles(p) : n.endsWith('.css') ? [p] : [];
  });

describe('S33 paper words (the S32 lit-word helper, moved)', () => {
  it('refLabel gives the surah name and the ayah with Latin digits: «البقرة · 18»', async () => {
    const q = await loadQuran();
    expect(refLabel(q, 2, 18)).toBe('البقرة · 18');
    expect(refLabel(q, 2, 27)).toBe('البقرة · 27');
  });

  it('paperParts on 2:18 with [0,1] lights the first two words, and the rest is not lit', async () => {
    const q = await loadQuran();
    const words = q.s[1]!.v[17]!.split(' ');
    const r = paperParts(q, 2, 18, [[0, 1]]);
    expect(r.ok).toBe(true);
    expect(r.surah).toBe('البقرة');
    expect(r.parts.filter((p) => p.lit).map((p) => p.text)).toEqual([words.slice(0, 2).join(' ')]);
    expect(r.parts.map((p) => p.text).join(' ')).toBe(q.s[1]!.v[17]);
  });

  it('paperParts keeps the words on both sides of a middle range (2:27 [4,5])', async () => {
    const q = await loadQuran();
    const words = q.s[1]!.v[26]!.split(' ');
    const r = paperParts(q, 2, 27, [[4, 5]]);
    expect(r.ok).toBe(true);
    expect(r.parts).toEqual([
      { text: words.slice(0, 4).join(' '), lit: false },
      { text: words.slice(4, 6).join(' '), lit: true },
      { text: words.slice(6).join(' '), lit: false },
    ]);
  });

  it('paperParts with no range gives the whole ayah, nothing lit', async () => {
    const q = await loadQuran();
    const r = paperParts(q, 2, 18, []);
    expect(r.ok).toBe(true);
    expect(r.parts.some((p) => p.lit)).toBe(false);
    expect(r.parts.map((p) => p.text).join(' ')).toBe(q.s[1]!.v[17]);
  });

  it('a bad entry never crashes: a surah, an ayah or a range outside the text gives ok false and no parts', async () => {
    const q = await loadQuran();
    const bad: [number, number, [number, number][]][] = [
      [0, 1, [[0, 0]]],
      [115, 1, [[0, 0]]],
      [2, 0, [[0, 0]]],
      [2, 999, [[0, 0]]],
      [2, 18, [[0, 99]]],
      [2, 18, [[5, 2]]],
      [2, 18, [[-1, 0]]],
    ];
    for (const [s, a, lit] of bad) {
      const r = paperParts(q, s, a, lit);
      expect(r.ok, JSON.stringify([s, a, lit])).toBe(false);
      expect(r.parts, JSON.stringify([s, a, lit])).toEqual([]);
    }
  });
});

describe('S33 tajwid styles use the Nour tokens only (MK10)', () => {
  const css = cssFiles(join(process.cwd(), 'src/tajwid')).map((f) => readFileSync(f, 'utf8')).join('\n');

  it('no raw colour in the css: no hex, rgb(), hsl() or colour name; only var(--…) and color-mix() of them', () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\b(rgb|rgba|hsl|hsla)\(/i);
    const values = [
      ...css.matchAll(/(?:^|[;{\s])(color|background(?:-color)?|border(?:-[a-z]+)?|fill|stroke|outline(?:-color)?|box-shadow|text-decoration(?:-color)?)\s*:\s*([^;}]+)/gim),
    ].map((m) => m[2]!.replace(/var\([^()]*\)/g, ''));
    for (const v of values) {
      expect(v, `colour value "${v}"`).not.toMatch(/\b(white|black|red|green|blue|gold|yellow|gray|grey|orange|purple|brown|silver|navy)\b/i);
    }
  });

  it('the lit words (mark) use the S32 look: gold mixed into the paper, a paper-frame underline', () => {
    expect(css).toMatch(/mark[^{]*\{[^}]*color-mix\(/);
    expect(css).toMatch(/var\(--paper-frame\)/);
  });
});
