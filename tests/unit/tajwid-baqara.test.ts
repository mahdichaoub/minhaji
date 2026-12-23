import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import rulesJson from '../../src/tajwid/data/rules.json';
import courseJson from '../../src/tajwid/data/course.json';
import quran from '../../src/content/quran.json';
import { ayahPlan, ayahSteps, SURAHS, surahPages, wordQuestion, type Found } from '../../src/tajwid/surah-logic';
import type { Course } from '../../src/tajwid/types';

// D-TAJWID-4: Al-Baqara in «التجويد بالسور», by mushaf pages. The rules on its words come from cpfair/quran-tajweed
// (CC BY 4.0) placed on our text by tools/tajwid-rules/build.py; each rule is taught by the course lesson that owns it.

const course = courseJson as unknown as Course;
const rulesData = rulesJson as unknown as { src: string; credit: string; needs_review: boolean; missed: number; surahs: Record<string, Record<string, Found>> };
const baqara = { ...rulesData, ayahs: rulesData.surahs['2']! };
const Q = quran as unknown as { s: { v: string[] }[]; p: [number, number][] };
const tokens = (a: number) => Q.s[1]!.v[a - 1]!.split(' ');
const wordsWith = (a: number, rule: string) => baqara.ayahs[String(a)]!.filter(([, r]) => r === rule).map(([w]) => tokens(a)[w]);

describe('D-TAJWID-4 Al-Baqara rules data', () => {
  it('Al-Baqara is offered after Al-Fatiha, 286 ayahs, by pages', () => {
    expect(SURAHS[1]).toEqual({ s: 2, ayahs: 286, pages: true });
  });

  it('has every ayah, names its source and licence, and waits for a teacher', () => {
    expect(Object.keys(baqara.ayahs)).toHaveLength(286);
    expect(baqara.src).toContain('cpfair/quran-tajweed');
    expect(baqara.src).toContain('CC BY 4.0');
    expect(baqara.credit).toContain('CC BY 4.0');
    expect(baqara.needs_review).toBe(true);
    expect(baqara.missed).toBeLessThan(50);
  });

  it('every rule is a course rule, on a word that exists, with no repeats', () => {
    for (const [a, found] of Object.entries(baqara.ayahs)) {
      const n = tokens(Number(a)).length;
      const seen = new Set<string>();
      for (const [w, r] of found) {
        expect(course.rules[r], `${a}: ${r}`).toBeTruthy();
        expect(w >= 0 && w < n, `2:${a} word ${w}`).toBe(true);
        expect(seen.has(`${w}:${r}`)).toBe(false);
        seen.add(`${w}:${r}`);
      }
    }
  });

  it('known places land on the right words (word numbers in the ayah, counted from 0)', () => {
    const on = (a: number, w: number, rule: string) => expect(baqara.ayahs[String(a)]!.some(([x, r]) => x === w && r === rule), `2:${a} word ${w} ${rule}`).toBe(true);
    on(6, 0, 'ghunnah'); // إنّ
    on(6, 5, 'ikhfa'); // ءأنذرتهم
    on(5, 2, 'idgham-ghunnah'); // هدًى من
    on(5, 3, 'idgham-no-ghunnah'); // من ربّهم
    on(255, 1, 'madd-munfasil'); // لا إله
    on(255, 9, 'idgham-ghunnah'); // سنةٌ ولا
    on(255, 11, 'idgham-no-ghunnah'); // نومٌ له
    expect(wordsWith(255, 'idgham-ghunnah')).toContain(tokens(255)[9]);
  });
});

describe('D-TAJWID-4 pages', () => {
  const pages = surahPages(Q.p, 2, 286);

  it('Al-Baqara is pages 2 to 49 of the Madani mushaf; page 2 is ayahs 1 to 5', () => {
    expect(pages[0]).toEqual({ page: 2, from: 1, to: 5 });
    expect(pages[pages.length - 1]!.page).toBe(49);
    expect(pages[pages.length - 1]!.to).toBe(286);
    expect(pages).toHaveLength(48);
  });

  it('the pages cover every ayah once, in order', () => {
    let next = 1;
    for (const p of pages) {
      expect(p.from).toBe(next);
      expect(p.to).toBeGreaterThanOrEqual(p.from);
      next = p.to + 1;
    }
    expect(next).toBe(287);
  });

  it('Al-Fatiha (page 1) is one page', () => {
    expect(surahPages(Q.p, 1, 7)).toEqual([{ page: 1, from: 1, to: 7 }]);
  });
});

describe('D-TAJWID-4 ayah plan from the rules found', () => {
  it('2:6: each rule under the lesson that owns it, with the words it is on', () => {
    const p = ayahPlan(course, 2, 6, baqara.ayahs['6'], tokens(6));
    const ghunnah = p.lessons.find((l) => l.rules.includes('ghunnah'));
    expect(ghunnah?.id).toBe('ghunnah');
    expect(ghunnah?.words.ghunnah).toContain(tokens(6)[0]);
    expect(p.lessons.find((l) => l.rules.includes('ikhfa'))?.id).toBe('ikhfa-haqiqi');
    expect(ayahSteps(p)).toEqual(['listen', 'rule', 'quiz', 'turn']);
    expect(p.lit.length).toBeGreaterThan(0);
  });

  it('lessons and rules keep the course order', () => {
    const p = ayahPlan(course, 2, 255, baqara.ayahs['255'], tokens(255));
    const order = course.lessons.map((l) => l.id);
    const idx = p.lessons.map((l) => order.indexOf(l.id));
    expect([...idx].sort((x, y) => x - y)).toEqual(idx);
  });

  it('every ayah of Al-Baqara has a rule card and a question', () => {
    for (let a = 1; a <= 286; a++) {
      const p = ayahPlan(course, 2, a, baqara.ayahs[String(a)], tokens(a));
      expect(p.lessons.length, `2:${a}`).toBeGreaterThan(0);
      expect(p.quiz.length, `2:${a}`).toBeGreaterThan(0);
    }
  });

  it('the word question: the right rule is among 4 different names, none of the others is on that word', () => {
    for (let a = 1; a <= 286; a++) {
      const found = baqara.ayahs[String(a)]!;
      const q = wordQuestion(course, 2, a, found, found, tokens(a));
      if (!q) continue;
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      const w = q.w![0];
      expect(q.q).toContain(tokens(a)[w]);
      const onWord = found.filter(([x]) => x === w).map(([, r]) => course.rules[r]);
      expect(onWord).toContain(q.options[q.answer]);
      q.options.forEach((o, i) => { if (i !== q.answer) expect(onWord).not.toContain(o); });
    }
  });

  it('Al-Fatiha is unchanged: no rules found are passed, the plan is the course examples only', () => {
    const p = ayahPlan(course, 1, 7);
    expect(p.rules).toContain('izhar');
    expect(p.lessons.every((l) => Object.keys(l.words).length === 0)).toBe(true);
  });
});

describe('D-TAJWID-4 Al-Baqara voice', () => {
  const dir = 'src/tajwid/audio-baqara';
  const m = JSON.parse(fs.readFileSync(`${dir}/manifest.json`, 'utf8')) as { licence: string; clips: Record<string, { file: string; sha256: string; seconds: number; cut: [number, number] }> };

  it('every ayah has its clip, CC0, named b002AAA.ogg so it never meets a course clip', () => {
    expect(m.licence).toBe('CC0 1.0');
    for (let a = 1; a <= 286; a++) expect(m.clips[`2:${a}`]?.file).toBe(`b002${String(a).padStart(3, '0')}.ogg`);
  });

  it('each file matches its sha256; the folder is at most 20 MB, each clip at most 450 KB', () => {
    let total = 0;
    for (const c of Object.values(m.clips)) {
      const raw = fs.readFileSync(`${dir}/${c.file}`);
      expect(crypto.createHash('sha256').update(raw).digest('hex')).toBe(c.sha256);
      expect(raw.length).toBeLessThanOrEqual(450 * 1024);
      total += raw.length;
    }
    expect(total).toBeLessThanOrEqual(20 * 1024 * 1024);
    expect(fs.readdirSync(dir).filter((f) => f.endsWith('.ogg'))).toHaveLength(286);
  });

  it('the cuts follow each other without overlap', () => {
    for (let a = 1; a < 286; a++) expect(m.clips[`2:${a}`]!.cut[1]).toBeLessThanOrEqual(m.clips[`2:${a + 1}`]!.cut[0] + 0.3);
  });
});
