import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { esc, lessonById, readCourse, readQuran, strings, type Course, type Lesson, type Quran } from './tajwid-course';
// The tool is plain Node (.mjs, no types, no new dependency): its functions are typed here by hand.
// @ts-ignore: tools/import-tajwid.mjs has no declaration file on purpose
import * as tool from '../../tools/import-tajwid.mjs';

// S33 (D-TAJWID-2): the course is imported from the vendored source by tools/import-tajwid.mjs. The tool exports
// buildCourse(root) → { course, summary, report }, runCheck(root) → { ok, problems }, skeleton(text) and
// matchPhrase(ayahText, phrase) → { range, count }. The CLI is `node tools/import-tajwid.mjs [--check | --refs]`.

interface Tool {
  buildCourse(root: string): { course: Course; summary: unknown; report: string[] };
  runCheck(root: string): { ok: boolean; problems: string[] };
  skeleton(text: string): string;
  matchPhrase(ayah: string, phrase: string): { range: [number, number] | null; count: number };
}
const T = tool as unknown as Tool;
const ROOT = process.cwd();
const SRC_LESSONS = join(ROOT, 'src/tajwid/source/lessons');
const sourceOf = (id: string) => readFileSync(join(SRC_LESSONS, `${id}.md`), 'utf8');
const quran = (): Quran => readQuran();
const ayahWords = (q: Quran, s: number, a: number) => q.s[s - 1]!.v[a - 1]!.split(' ');

const tmpDirs: string[] = [];
afterAll(() => {
  for (const d of tmpDirs) rmSync(d, { recursive: true, force: true });
});

/** A copy of the parts the check reads (source, data, audio, the Quran), in a temp folder. */
function copyRoot(): string {
  const dir = mkdtempSync(join(tmpdir(), 'tajwid-check-'));
  tmpDirs.push(dir);
  cpSync(join(ROOT, 'src/tajwid'), join(dir, 'src/tajwid'), { recursive: true });
  cpSync(join(ROOT, 'src/content/quran.json'), join(dir, 'src/content/quran.json'));
  return dir;
}

const cli = (args: string[], cwd = ROOT) => spawnSync(process.execPath, ['tools/import-tajwid.mjs', ...args], { cwd, encoding: 'utf8' });

describe('S33 tajwid import: the course shape', () => {
  it('11 units and 34 lessons; orders 1 to 34, each once; every lesson names a unit that exists', () => {
    const c = readCourse();
    expect(c.units).toHaveLength(11);
    expect(c.lessons).toHaveLength(34);
    expect(c.lessons.map((l) => l.order).sort((a, b) => a - b)).toEqual(Array.from({ length: 34 }, (_, i) => i + 1));
    const units = new Set(c.units.map((u) => u.id));
    for (const l of c.lessons) expect(units.has(l.unit), l.id).toBe(true);
  });

  it('the lesson ids are the 34 source file names, without .md', () => {
    const files = readdirSync(SRC_LESSONS).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).sort();
    expect(files).toHaveLength(34);
    expect(readCourse().lessons.map((l) => l.id).sort()).toEqual(files);
  });

  it('needs_review is true at the top and on every lesson; each lesson names the course and its licence 0BSD', () => {
    const c = readCourse();
    expect(c.needs_review).toBe(true);
    expect(c.riwaya).toBe('حفص');
    for (const l of c.lessons) {
      expect(l.needs_review, l.id).toBe(true);
      expect(l.source, l.id).toMatch(/تعلَّم|تعلم/);
      expect(l.source, l.id).toMatch(/0BSD/);
    }
  });

  it('every lesson has at least one rule page and at least one quiz question', () => {
    for (const l of readCourse().lessons) {
      expect(l.pages.length, l.id).toBeGreaterThanOrEqual(1);
      expect(l.quiz.length, l.id).toBeGreaterThanOrEqual(1);
    }
  });

  it('every quiz question has 4 options, an answer inside them, and a why', () => {
    for (const l of readCourse().lessons) {
      for (const q of l.quiz) {
        expect(q.options, `${l.id}: ${q.q}`).toHaveLength(4);
        expect(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, `${l.id}: ${q.q}`).toBe(true);
        expect(q.why.trim().length, `${l.id}: ${q.q}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('S33 tajwid import: the text is the source, byte for byte (rule 4)', () => {
  // Every rule box, mistake, table cell, quiz question, option and why of these lessons is a piece of the Markdown.
  for (const id of ['iqlab', 'what-is-tajweed', 'ahkam-ar-ra']) {
    it(`${id}: every text piece of its rule, mistake, table and quiz is a substring of its .md file`, () => {
      const l: Lesson = lessonById(readCourse(), id);
      const md = sourceOf(id);
      const pieces: string[] = [];
      for (const p of l.pages) {
        for (const b of p.blocks as Record<string, unknown>[]) {
          const k = b.k ?? b.kind;
          if (k === 'rule' || k === 'mistake' || k === 'table') strings(b, pieces);
        }
      }
      for (const q of l.quiz) strings([q.q, q.why, ...q.options], pieces);
      const real = pieces.filter((s) => s.trim().length >= 2);
      expect(real.length, `${id}: texts found`).toBeGreaterThan(0);
      const missing = real.filter((s) => !md.includes(s));
      expect(missing, `${id}: text not in the source`).toEqual([]);
    });
  }

  it('iqlab: the rule box holds the source sentence «قلب النون الساكنة أو التنوين ميمًا مخفاةً»', () => {
    const l = lessonById(readCourse(), 'iqlab');
    const rule = l.pages.flatMap((p) => p.blocks as Record<string, unknown>[]).find((b) => (b.k ?? b.kind) === 'rule');
    expect(rule, 'a rule block').toBeTruthy();
    expect(strings(rule).join(' ')).toContain('قلب النون الساكنة أو التنوين');
  });

  it('the opening blockquote of each lesson is in its key, copied from the source', () => {
    for (const id of ['iqlab', 'what-is-tajweed', 'ahkam-ar-ra']) {
      const key = lessonById(readCourse(), id).key;
      expect(key.trim().length, id).toBeGreaterThan(0);
      expect(sourceOf(id).includes(key), id).toBe(true);
    }
  });

  it('no link, no video id and no emoji anywhere in course.json (R01)', () => {
    const text = readFileSync(join(ROOT, 'src/tajwid/data/course.json'), 'utf8');
    expect(text).not.toMatch(/http/i);
    expect(text).not.toMatch(/youtube/i);
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});

describe('S33 tajwid import: word ranges map to our Quran by letter skeleton', () => {
  it('«من بعد» in 2:27 is the two words 4 and 5 of our 2:27', () => {
    const q = quran();
    const r = T.matchPhrase(q.s[1]!.v[26]!, 'من بعد');
    expect(r.count).toBe(1);
    expect(r.range).toEqual([4, 5]);
    expect(ayahWords(q, 2, 27).slice(4, 6).join(' ')).toMatch(/ٱلَّذِينَ|مِنۢ|بَعۡدِ/);
  });

  it('«الصلاة» finds «ٱلصَّلَوٰةَ» in 2:3 (word 4)', () => {
    const q = quran();
    const r = T.matchPhrase(q.s[1]!.v[2]!, 'الصلاة');
    expect(r.count).toBe(1);
    expect(r.range).toEqual([4, 4]);
    // compare in canonical order: the mushaf data writes shadda before fatha, the test string the other way
    expect(ayahWords(q, 2, 3)[4]!.normalize('NFD')).toBe('ٱلصَّلَوٰةَ'.normalize('NFD'));
  });

  it('«القرآن» finds «ٱلۡقُرۡءَانُ» in 2:185 (word 5)', () => {
    const q = quran();
    const r = T.matchPhrase(q.s[1]!.v[184]!, 'القرآن');
    expect(r.count).toBe(1);
    expect(r.range).toEqual([5, 5]);
  });

  it('a phrase that is not in the ayah gives no range and a count of 0', () => {
    const q = quran();
    const r = T.matchPhrase(q.s[1]!.v[26]!, 'الصلاة');
    expect(r.range).toBeNull();
    expect(r.count).toBe(0);
  });

  it('a phrase that is in the ayah twice gives no range (never a guess)', () => {
    const q = quran();
    const r = T.matchPhrase(q.s[1]!.v[26]!, 'الله');
    expect(r.count).toBe(2);
    expect(r.range).toBeNull();
  });

  it('skeleton drops harakat and Uthmani marks, folds the alefs, ya and ta marbuta', () => {
    expect(T.skeleton('ٱلَّذِينَ')).toBe(T.skeleton('الذين'));
    expect(T.skeleton('مِنۢ بَعۡدِ')).toBe('من بعد');
    expect(T.skeleton('إبراهيم')).toBe(T.skeleton('ابراهيم'));
  });

  it('every range in course.json is inside its ayah (listen and quiz)', () => {
    const q = quran();
    const bad: string[] = [];
    for (const l of readCourse().lessons) {
      for (const it of l.listen) {
        const n = ayahWords(q, it.s, it.a).length;
        if (it.show && (it.show[0] < 0 || it.show[0] > it.show[1] || it.show[1] >= n)) bad.push(`${l.id} show ${it.s}:${it.a}`);
        for (const [from, to] of it.lit) if (from < 0 || from > to || to >= n) bad.push(`${l.id} lit ${it.s}:${it.a}`);
      }
      for (const qu of l.quiz) {
        if (qu.s === undefined || qu.a === undefined || !qu.w) continue;
        const n = ayahWords(q, qu.s, qu.a).length;
        const [from, to] = qu.w;
        if (from < 0 || from > to || to >= n) bad.push(`${l.id} quiz ${qu.s}:${qu.a}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('the share of mapped highlights is reported; the build does not crash on unmatched phrases', () => {
    let report: string[] = [];
    expect(() => {
      report = T.buildCourse(ROOT).report;
    }).not.toThrow();
    expect(report.length).toBeGreaterThan(0);
    console.log(`tajwid import report: ${report.slice(0, 3).join(' | ')}`);
  });
});

describe('S33 tajwid import: the check and the CLI', () => {
  it('--check passes on the repo, and runCheck says ok', () => {
    expect(cli(['--check']).status).toBe(0);
    expect(T.runCheck(ROOT).ok).toBe(true);
  });

  it('--check fails when one character of a copy of course.json is changed', () => {
    const dir = copyRoot();
    const path = join(dir, 'src/tajwid/data/course.json');
    const text = readFileSync(path, 'utf8');
    writeFileSync(path, text.replace('"needs_review": true', '"needs_review": false'));
    expect(T.runCheck(dir).ok).toBe(false);
    expect(cli(['--check'], dir).status).not.toBe(0);
  });

  it('--check fails when a copy of a lesson file differs from its sha256 in SOURCE.md', () => {
    const dir = copyRoot();
    const path = join(dir, 'src/tajwid/source/lessons/iqlab.md');
    writeFileSync(path, readFileSync(path, 'utf8') + ' ');
    const r = T.runCheck(dir);
    expect(r.ok).toBe(false);
    expect(r.problems.join('\n')).toMatch(/iqlab/);
  });

  it('--refs prints the 139 ayahs that need a clip, one «surah:ayah» per line', () => {
    const r = cli(['--refs']);
    expect(r.status).toBe(0);
    const lines = r.stdout.split('\n').filter((l) => l.trim() !== '');
    expect(lines).toHaveLength(139);
    for (const l of lines) expect(l, l).toMatch(/^\d{1,3}:\d{1,3}$/);
  });

  it('the vendored copy has SOURCE.md with the pinned commit', () => {
    const md = readFileSync(join(ROOT, 'src/tajwid/source/SOURCE.md'), 'utf8');
    expect(md).toContain('426b71f660f45e97661f436646b4a3b17549c7ae');
    expect(md).toContain('edriso/learn-tajweed');
    expect(md).toMatch(new RegExp(esc('0BSD')));
  });
});
