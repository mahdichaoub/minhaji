import { describe, expect, it } from 'vitest';
import { digitsLatin, nextLesson, practicePick, shuffleOrder, stars } from '../../src/tajwid/logic';
import { readCourse } from './tajwid-course';

// S33: the pure rules of the course (src/tajwid/logic.ts, no UI, no storage). The course is the built one.

describe('S33 tajwid logic: quiz order', () => {
  it('shuffleOrder is a permutation of 0..n-1 and the same for the same seed', () => {
    for (const n of [2, 3, 4]) {
      const a = shuffleOrder('iqlab:0', n);
      expect([...a].sort((x, y) => x - y)).toEqual(Array.from({ length: n }, (_, i) => i));
      expect(shuffleOrder('iqlab:0', n)).toEqual(a);
    }
  });

  it('the right answer stays findable after the shuffle: the option at its new place is the right text', () => {
    const c = readCourse();
    for (const l of c.lessons.slice(0, 6)) {
      l.quiz.forEach((q, i) => {
        const order = shuffleOrder(`${l.id}:${i}`, 4);
        const shown = order.map((k) => q.options[k]);
        expect(shown[order.indexOf(q.answer)]).toBe(q.options[q.answer]);
        expect(shown).toHaveLength(4);
        expect(new Set(shown).size).toBe(4);
      });
    }
  });

  it('different questions can get different orders (the seed is the question id)', () => {
    const orders = new Set<string>();
    for (let i = 0; i < 20; i++) orders.add(shuffleOrder(`seed-${i}`, 4).join(','));
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('S33 tajwid logic: stars and the done record', () => {
  it('3 of 3 is 3 stars; 2 of 3 is 2 (66 %); 1 of 3 is 1; 0 of 3 is 1', () => {
    expect(stars(3, 3)).toBe(3);
    expect(stars(2, 3)).toBe(2);
    expect(stars(1, 3)).toBe(1);
    expect(stars(0, 3)).toBe(1);
  });

  it('at least 60 % is 2 stars: 3 of 5 is 2, 2 of 5 is 1; 5 of 5 is 3', () => {
    expect(stars(3, 5)).toBe(2);
    expect(stars(2, 5)).toBe(1);
    expect(stars(5, 5)).toBe(3);
  });
});

describe('S33 tajwid logic: practice', () => {
  it('no done lesson gives no question', () => {
    expect(practicePick(readCourse(), [], 'seed-a')).toEqual([]);
  });

  it('questions come only from the done lessons, at most 10, and are the same for the same seed', () => {
    const c = readCourse();
    const done = ['iqlab', 'ikhfa-haqiqi'];
    const total = done.reduce((n, id) => n + c.lessons.find((l) => l.id === id)!.quiz.length, 0);
    const a = practicePick(c, done, 'seed-a');
    expect(a.length).toBe(Math.min(10, total));
    for (const p of a) expect(done).toContain(p.lesson);
    expect(practicePick(c, done, 'seed-a')).toEqual(a);
  });

  it('a new seed can give a new set (the «تمارين جديدة» button)', () => {
    const c = readCourse();
    const done = c.lessons.slice(0, 5).map((l) => l.id);
    const sets = new Set<string>();
    for (let i = 0; i < 6; i++) sets.add(JSON.stringify(practicePick(c, done, `new-${i}`)));
    expect(sets.size).toBeGreaterThan(1);
  });
});

describe('S33 tajwid logic: digits and the next lesson', () => {
  it('Arabic-Indic and Persian digits show as Latin digits; other text is untouched', () => {
    expect(digitsLatin('٣ من ١٠')).toBe('3 من 10');
    expect(digitsLatin('۱۲ · ٠')).toBe('12 · 0');
    expect(digitsLatin('الدرس 12 · 5 دقائق')).toBe('الدرس 12 · 5 دقائق');
    expect(digitsLatin('البقرة · 2:18')).toBe('البقرة · 2:18');
  });

  it('nextLesson gives the lesson with the next order; after lesson 34 there is none', () => {
    const c = readCourse();
    const iqlab = c.lessons.find((l) => l.id === 'iqlab')!;
    expect(nextLesson(c, iqlab.id)?.order).toBe(iqlab.order + 1);
    const last = c.lessons.find((l) => l.order === 34)!;
    expect(nextLesson(c, last.id)).toBeNull();
  });
});
