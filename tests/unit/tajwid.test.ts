import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadQuran, tajwid, type TajwidExample } from '../../src/content';
import { exampleRef, exampleWords, tajwidLessons } from '../../src/core/tajwid';

// S32 (D-TAJWID-1): the 23 lessons of Hafs tajwid in 6 units. The names are the standard term names of the team draft
// (/tmp/tj/lessons-draft.json, copied here as they are). Rule text and examples wait for a qualified tajwid teacher, so
// every lesson keeps rule null, source null and needs_review true (R19). Quran words come only from quran.json.

const UNITS: [string, string][] = [
  ['u1', 'المدخل'],
  ['u2', 'النون الساكنة والتنوين'],
  ['u3', 'الميم الساكنة'],
  ['u4', 'اللامات'],
  ['u5', 'المدود'],
  ['u6', 'أحكام أخرى'],
];

const LESSONS: [string, string][] = [
  ['intro', 'تعريف التجويد'],
  ['basmala', 'الاستعاذة والبسملة'],
  ['makharij', 'مخارج الحروف'],
  ['sifat', 'صفات الحروف'],
  ['izhar', 'الإظهار الحلقي'],
  ['idgham-ghunnah', 'الإدغام بغنة'],
  ['idgham-no-ghunnah', 'الإدغام بغير غنة'],
  ['iqlab', 'الإقلاب'],
  ['ikhfa', 'الإخفاء الحقيقي'],
  ['ikhfa-shafawi', 'الإخفاء الشفوي'],
  ['idgham-shafawi', 'الإدغام الشفوي'],
  ['izhar-shafawi', 'الإظهار الشفوي'],
  ['ghunnah', 'النون والميم المشدّدتان'],
  ['lam-tarif', 'اللام الشمسية والقمرية'],
  ['lam-jalala', 'لام لفظ الجلالة'],
  ['madd-tabii', 'المد الطبيعي'],
  ['madd-muttasil', 'المد المتصل'],
  ['madd-munfasil', 'المد المنفصل'],
  ['madd-lazim', 'المد اللازم'],
  ['madd-arid', 'المد العارض للسكون ومد اللين'],
  ['qalqalah', 'القلقلة'],
  ['ra', 'تفخيم الراء وترقيقها'],
  ['waqf', 'علامات الوقف'],
];

const allLessons = () => tajwid.units.flatMap((u) => u.lessons);
const allExamples = () => allLessons().flatMap((l) => l.ex);

describe('S32 tajwid content (D-TAJWID-1)', () => {
  it('has 6 units and 23 lessons, with unique ids and the draft names one for one', () => {
    expect(tajwid.units.map((u) => [u.id, u.nm])).toEqual(UNITS);
    expect(allLessons().map((l) => [l.id, l.nm])).toEqual(LESSONS);
    expect(new Set(tajwid.units.map((u) => u.id)).size).toBe(6);
    expect(new Set(allLessons().map((l) => l.id)).size).toBe(23);
  });

  it('is the Hafs reading, with a note and needs_review at the top', () => {
    expect(tajwid.riwaya).toBe('حفص');
    expect(tajwid.needs_review).toBe(true);
    expect(typeof tajwid.note).toBe('string');
    expect(tajwid.note.trim().length).toBeGreaterThan(0);
  });

  it('every lesson has rule null, source null and needs_review true (R19: no rule text is invented)', () => {
    for (const l of allLessons()) {
      expect(l.rule, l.id).toBeNull();
      expect(l.source, l.id).toBeNull();
      expect(l.needs_review, l.id).toBe(true);
      expect(Array.isArray(l.ex), l.id).toBe(true);
      expect(l.ex.length, l.id).toBeLessThanOrEqual(4);
    }
  });

  it('every example has exactly the keys s, a, w, and its range is inside the ayah of quran.json', async () => {
    const q = await loadQuran();
    expect(allExamples().length).toBeGreaterThan(0);
    for (const ex of allExamples()) {
      expect(Object.keys(ex).sort(), JSON.stringify(ex)).toEqual(['a', 's', 'w']);
      expect(Number.isInteger(ex.s) && ex.s >= 1 && ex.s <= 114, JSON.stringify(ex)).toBe(true);
      const surah = q.s[ex.s - 1]!;
      expect(Number.isInteger(ex.a) && ex.a >= 1 && ex.a <= surah.v.length, JSON.stringify(ex)).toBe(true);
      expect(ex.w).toHaveLength(2);
      const [from, to] = ex.w;
      const words = surah.v[ex.a - 1]!.split(' ').length;
      expect(Number.isInteger(from) && Number.isInteger(to), JSON.stringify(ex)).toBe(true);
      expect(from >= 0 && from <= to && to < words, `${JSON.stringify(ex)} has ${words} words`).toBe(true);
    }
  });

  it('the raw file types no Quran text: with every name and the riwaya taken out, no Arabic letter or mark is left', () => {
    const data: unknown = JSON.parse(readFileSync('src/content/tajwid.json', 'utf8'));
    const strip = (v: unknown): unknown =>
      Array.isArray(v)
        ? v.map(strip)
        : v && typeof v === 'object'
          ? Object.fromEntries(
              Object.entries(v)
                .filter(([k]) => k !== 'nm' && k !== 'riwaya')
                .map(([k, x]) => [k, strip(x)]),
            )
          : v;
    expect(JSON.stringify(strip(data))).not.toMatch(/[\u0600-\u06FF\u08A0-\u08FF]/);
  });

  it('every draft example shows its lit words: exampleWords is ok for all 23 lessons', async () => {
    const q = await loadQuran();
    for (const ex of allExamples()) expect(exampleWords(q, ex).ok, JSON.stringify(ex)).toBe(true);
  });
});

describe('S32 tajwid helpers (src/core/tajwid.ts)', () => {
  it('tajwidLessons numbers the lessons 1 to 23 in order, through all units, each with its unit', () => {
    const L = tajwidLessons(tajwid.units);
    expect(L.map((l) => l.n)).toEqual(Array.from({ length: 23 }, (_, i) => i + 1));
    expect(L.map((l) => l.id)).toEqual(LESSONS.map(([id]) => id));
    // «الإقلاب» is the 8th lesson (it follows izhar, idgham with ghunnah, idgham without ghunnah)
    const iqlab = L.find((l) => l.id === 'iqlab')!;
    expect(iqlab.n).toBe(8);
    expect(iqlab.unit.id).toBe('u2');
    expect(iqlab.unit.nm).toBe('النون الساكنة والتنوين');
  });

  it('exampleRef gives the surah name and the ayah with Latin digits: «البقرة · 18»', async () => {
    const q = await loadQuran();
    expect(exampleRef(q, { s: 2, a: 18, w: [0, 1] })).toBe('البقرة · 18');
  });

  it('exampleWords on 2:18 [0,1] lights the first two words of that ayah, read from quran.json', async () => {
    const q = await loadQuran();
    const ayah = q.s[1]!.v[17]!;
    const words = ayah.split(' ');
    const r = exampleWords(q, { s: 2, a: 18, w: [0, 1] } as TajwidExample);
    expect(r.ok).toBe(true);
    expect(r.surah).toBe('البقرة');
    expect(r.before).toBe('');
    expect(r.lit).toBe(words.slice(0, 2).join(' '));
    expect(r.after).toBe(words.slice(2).join(' '));
    expect([r.before, r.lit, r.after].filter((p) => p !== '').join(' ')).toBe(ayah);
  });

  it('exampleWords keeps the words on both sides of a middle range (2:27 [4,5])', async () => {
    const q = await loadQuran();
    const words = q.s[1]!.v[26]!.split(' ');
    const r = exampleWords(q, { s: 2, a: 27, w: [4, 5] } as TajwidExample);
    expect(r.ok).toBe(true);
    expect(r.before).toBe(words.slice(0, 4).join(' '));
    expect(r.lit).toBe(words.slice(4, 6).join(' '));
    expect(r.after).toBe(words.slice(6).join(' '));
    expect([r.before, r.lit, r.after].filter((p) => p !== '').join(' ')).toBe(q.s[1]!.v[26]);
  });

  it('a bad entry never crashes: a surah, an ayah or a range outside the text gives ok false and nothing lit', async () => {
    const q = await loadQuran();
    const bad: TajwidExample[] = [
      { s: 0, a: 1, w: [0, 0] },
      { s: 115, a: 1, w: [0, 0] },
      { s: 2, a: 0, w: [0, 0] },
      { s: 2, a: 999, w: [0, 0] },
      { s: 2, a: 18, w: [0, 99] },
      { s: 2, a: 18, w: [5, 2] },
      { s: 2, a: 18, w: [-1, 0] },
    ];
    for (const ex of bad) {
      const r = exampleWords(q, ex);
      expect(r.ok, JSON.stringify(ex)).toBe(false);
      expect(r.lit, JSON.stringify(ex)).toBe('');
    }
  });
});

describe('S32 tajwid styles use the Nour tokens only (MK10)', () => {
  it('tajwid.css has no raw colour: no hex, rgb(), hsl() or colour name; only var(--…) and color-mix() of them', () => {
    const css = readFileSync('src/screens/tajwid/tajwid.css', 'utf8');
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\b(rgb|rgba|hsl|hsla)\(/i);
    const values = [
      ...css.matchAll(/(?:^|[;{\s])(color|background(?:-color)?|border(?:-[a-z]+)?|fill|stroke|outline(?:-color)?|box-shadow|text-decoration(?:-color)?)\s*:\s*([^;}]+)/gim),
    ].map((m) => m[2]!.replace(/var\([^()]*\)/g, ''));
    for (const v of values) {
      expect(v, `colour value "${v}"`).not.toMatch(/\b(white|black|red|green|blue|gold|yellow|gray|grey|orange|purple|brown|silver|navy)\b/i);
    }
  });
});
