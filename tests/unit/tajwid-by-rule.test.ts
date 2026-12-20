import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import quran from '../../src/content/quran.json';
import rulesJson from '../../src/tajwid/data/rules.json';
import { byRule, nextRule, ruleKey, ruleLesson, ruleName, ruleQuestion } from '../../src/tajwid/ByRule';
import courseJson from '../../src/tajwid/data/course.json';
import type { Course } from '../../src/tajwid/types';
import type { QuranData } from '../../src/content';

// D-TAJWID-5: «تعلّم القواعد بالأمثلة». Each rule: 3 short ayahs from Juz Amma as examples, 3 ayahs as a quiz,
// one ayah for «دورك». Every word comes from the rules data (cpfair/quran-tajweed, CC BY 4.0) on our text.

const q = quran as unknown as QuranData;
const course = courseJson as unknown as Course;
const words = (s: number, a: number) => (quran as { s: { v: string[] }[] }).s[s - 1]!.v[a - 1]!.split(' ');
const found = (rulesJson as unknown as { surahs: Record<string, Record<string, [number, string][]>> }).surahs;
const rulesOn = (s: number, a: number, w: number) => (found[String(s)]?.[String(a)] ?? []).filter(([t]) => t === w).map(([, r]) => r);

describe('D-TAJWID-5 learn by rule (data)', () => {
  it('has every rule of the course (31), each with a name, a group and a lesson', () => {
    expect(byRule.rules).toHaveLength(31);
    expect(new Set(byRule.rules.map((r) => r.id))).toEqual(new Set(Object.keys(course.rules)));
    const groups = new Set(byRule.groups.map((g) => g.id));
    for (const r of byRule.rules) {
      expect(course.rules[r.id], r.id).toBeTruthy();
      expect(groups.has(r.group), r.id).toBe(true);
      expect(ruleLesson(r.id), r.id).toBeTruthy();
    }
    expect(new Set(byRule.rules.map((r) => r.id)).size).toBe(31);
  });

  it('every example is a short Juz Amma ayah whose lit word carries that rule', () => {
    for (const r of byRule.rules.filter((x) => !x.from)) {
      expect(r.examples, r.id).toHaveLength(3);
      for (const e of r.examples) {
        expect(e.s, r.id).toBeGreaterThanOrEqual(78);
        expect(words(e.s, e.a).length, `${r.id} ${e.s}:${e.a}`).toBeLessThanOrEqual(8);
        expect(e.w).toBeLessThan(words(e.s, e.a).length);
        expect(rulesOn(e.s, e.a, e.w), `${r.id} ${e.s}:${e.a}:${e.w}`).toContain(r.id);
      }
    }
  });

  it('every quiz answer is right for its word, and no other option is on that word', () => {
    for (const r of byRule.rules.filter((x) => !x.from)) {
      expect(r.quiz, r.id).toHaveLength(3);
      for (const x of r.quiz) {
        const on = rulesOn(x.s, x.a, x.w);
        expect(on, `${r.id} ${x.s}:${x.a}`).toContain(x.options[x.answer]);
        x.options.forEach((o, k) => { if (k !== x.answer) expect(on, `${r.id} ${x.s}:${x.a} ${o}`).not.toContain(o); });
        expect(new Set(x.options).size).toBe(x.options.length);
        for (const o of x.options) expect(course.rules[o], o).toBeTruthy();
      }
      expect(r.quiz.some((x) => x.options[x.answer] === r.id), r.id).toBe(true);
    }
  });

  it('the quiz never repeats an example ayah, and the turn ayah has a voice clip in the plan', () => {
    for (const r of byRule.rules.filter((x) => !x.from)) {
      const ex = new Set(r.examples.map((e) => `${e.s}:${e.a}`));
      for (const x of r.quiz) expect(ex.has(`${x.s}:${x.a}`), r.id).toBe(false);
      expect(words(r.turn.s, r.turn.a).length).toBeGreaterThan(0);
    }
  });

  it('rules the words data does not mark take the course own ayahs: each example and question is a course listen ayah with that rule on those words', () => {
    const tagged = new Map<string, Set<string>>();
    for (const l of course.lessons) {
      for (const x of l.listen) {
        if (!x.rule || !x.lit?.[0]) continue;
        const rule = x.rule === 'madd-silah-sughra' && (x.note ?? '').includes('كبرى') ? 'madd-silah-kubra' : x.rule;
        const k = `${x.s}:${x.a}:${x.lit[0][0]}:${x.lit[0][1]}`;
        tagged.set(k, new Set([...(tagged.get(k) ?? []), rule]));
      }
    }
    const key = (p: { s: number; a: number; w: number; w2?: number }) => `${p.s}:${p.a}:${p.w}:${p.w2 ?? p.w}`;
    const fromCourse = byRule.rules.filter((x) => x.from === 'course');
    expect(fromCourse).toHaveLength(16);
    for (const r of fromCourse) {
      expect(r.examples.length, r.id).toBeGreaterThanOrEqual(1);
      expect(r.examples.length, r.id).toBeLessThanOrEqual(3);
      for (const e of r.examples) expect([...(tagged.get(key(e)) ?? [])], `${r.id} ${key(e)}`).toContain(r.id);
      expect(r.quiz.length, r.id).toBeGreaterThanOrEqual(2);
      for (const x of r.quiz) {
        expect([...(tagged.get(key(x)) ?? [])], `${r.id} quiz ${key(x)}`).toContain(x.options[x.answer]);
        x.options.forEach((o, k) => { if (k !== x.answer) expect([...(tagged.get(key(x)) ?? [])], `${r.id} quiz ${key(x)} ${o}`).not.toContain(o); });
        expect(new Set(x.options).size).toBe(x.options.length);
      }
      expect(r.quiz.some((x) => x.options[x.answer] === r.id), r.id).toBe(true);
    }
  });

  it('the question names the lit word and the right rule', () => {
    const x = byRule.rules[0]!.quiz[0]!;
    const qz = ruleQuestion(q, x);
    expect(qz.q).toBe('ما حكم التجويد في الكلمة المظلّلة؟');
    expect(qz.options[qz.answer]).toBe(ruleName(x.options[x.answer]!));
    expect(qz.why).toContain(words(x.s, x.a)[x.w]!);
  });

  it('progress: the next rule is the first one not done; ids are kept apart from lessons', () => {
    expect(ruleKey('iqlab')).toBe('rule:iqlab');
    expect(nextRule(new Set())?.id).toBe(byRule.rules[0]!.id);
    expect(nextRule(new Set([ruleKey(byRule.rules[0]!.id)]))?.id).toBe(byRule.rules[1]!.id);
    expect(nextRule(new Set(byRule.rules.map((r) => ruleKey(r.id))))).toBeUndefined();
  });

  it('credits the rules data source', () => {
    expect(byRule.credit).toContain('CC BY 4.0');
  });
});

describe('D-TAJWID-5 Juz Amma voice', () => {
  const dir = 'src/tajwid/audio-juz';
  const m = JSON.parse(fs.readFileSync(`${dir}/manifest.json`, 'utf8')) as { licence: string; clips: Record<string, { file: string; sha256: string; cut: [number, number] }> };
  const ayahs = (s: number) => (quran as { s: { v: string[] }[] }).s[s - 1]!.v.length;

  it('every ayah of surahs 78–114 has its clip, CC0, named jSSSAAA.ogg so it never meets a course clip', () => {
    expect(m.licence).toBe('CC0 1.0');
    for (let s = 78; s <= 114; s++) {
      for (let a = 1; a <= ayahs(s); a++) expect(m.clips[`${s}:${a}`]?.file).toBe(`j${String(s).padStart(3, '0')}${String(a).padStart(3, '0')}.ogg`);
    }
  });

  it('each file matches its sha256; the folder is at most 10 MB, each clip at most 200 KB', () => {
    let total = 0;
    for (const c of Object.values(m.clips)) {
      const raw = fs.readFileSync(`${dir}/${c.file}`);
      expect(crypto.createHash('sha256').update(raw).digest('hex')).toBe(c.sha256);
      expect(raw.length).toBeLessThanOrEqual(200 * 1024);
      total += raw.length;
    }
    expect(total).toBeLessThanOrEqual(10 * 1024 * 1024);
    expect(fs.readdirSync(dir).filter((f) => f.endsWith('.ogg'))).toHaveLength(Object.keys(m.clips).length);
  });

  it('the cuts of a surah follow each other without overlap', () => {
    for (let s = 78; s <= 114; s++) {
      for (let a = 1; a < ayahs(s); a++) expect(m.clips[`${s}:${a}`]!.cut[1]).toBeLessThanOrEqual(m.clips[`${s}:${a + 1}`]!.cut[0] + 0.3);
    }
  });

  it('every example and «دورك» ayah of the short-surah rules has its voice here', () => {
    for (const r of byRule.rules.filter((x) => !x.from)) for (const p of [...r.examples, r.turn]) expect(m.clips[`${p.s}:${p.a}`], `${r.id} ${p.s}:${p.a}`).toBeTruthy();
  });

  it('no exception (Mahdi, 20 Dec): every example, question and «دورك» ayah of all 31 rules has a voice clip in the app', () => {
    const all = new Set<string>();
    for (const f of ['src/tajwid/audio/manifest.json', 'src/tajwid/audio-baqara/manifest.json', `${dir}/manifest.json`]) {
      for (const k of Object.keys((JSON.parse(fs.readFileSync(f, 'utf8')) as { clips: Record<string, unknown> }).clips)) all.add(k);
    }
    for (const r of byRule.rules) for (const p of [...r.examples, ...r.quiz, r.turn]) expect(all.has(`${p.s}:${p.a}`), `${r.id} ${p.s}:${p.a}`).toBe(true);
  });
});
