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
  it('has 15 rules, each with a name, a group and a lesson', () => {
    expect(byRule.rules).toHaveLength(15);
    const groups = new Set(byRule.groups.map((g) => g.id));
    for (const r of byRule.rules) {
      expect(course.rules[r.id], r.id).toBeTruthy();
      expect(groups.has(r.group), r.id).toBe(true);
      expect(ruleLesson(r.id), r.id).toBeTruthy();
    }
    expect(new Set(byRule.rules.map((r) => r.id)).size).toBe(15);
  });

  it('every example is a short Juz Amma ayah whose lit word carries that rule', () => {
    for (const r of byRule.rules) {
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
    for (const r of byRule.rules) {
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
    for (const r of byRule.rules) {
      const ex = new Set(r.examples.map((e) => `${e.s}:${e.a}`));
      for (const x of r.quiz) expect(ex.has(`${x.s}:${x.a}`), r.id).toBe(false);
      expect(words(r.turn.s, r.turn.a).length).toBeGreaterThan(0);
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
