import { describe, expect, it } from 'vitest';
import { loadNawawi } from '../../src/content';
import { HADITHS, hadithOfDay, splitWords, toggleRead, wordsOf } from '../../src/core/nawawi';
import { createStore, memoryBackend } from '../../src/storage/store';
import {
  loadNawawiDay, loadNawawiLast, loadRead, NAWAWI_LAST_KEY, nawawiDayKey, READ_KEY, saveNawawiDay, saveNawawiLast, saveRead,
} from '../../src/storage/nawawi';

const TUE = new Date(2026, 11, 15, 14, 30);
const all = Array.from({ length: HADITHS }, (_, i) => i + 1);

describe('the data file', () => {
  it('holds 42 hadiths numbered 1 to 42, each with a title and a text', async () => {
    const list = await loadNawawi();
    expect(list.map((h) => h.n)).toEqual(all);
    for (const h of list) expect(h.ti.length > 0 && h.t.length > 40).toBe(true);
    expect(list[0]!.ti).toBe('إنما الأعمال بالنيات');
  });
});

describe('today’s hadith (v23 nwToday)', () => {
  it('MK9.2: a fresh start is hadith 1', () => expect(hadithOfDay([], TUE)).toBe(1));
  it('is the first one not read yet', () => expect(hadithOfDay([1, 2, 4], TUE)).toBe(3));
  it('stays on the hadith read as today’s', () => expect(hadithOfDay([1, 2, 3], TUE, HADITHS, 3)).toBe(3));
  it('goes by the date once all 42 are read, and changes the next day', () => {
    const a = hadithOfDay(all, TUE), b = hadithOfDay(all, new Date(2026, 11, 16, 14, 30));
    expect(a).toBeGreaterThanOrEqual(1);
    expect(a).toBeLessThanOrEqual(HADITHS);
    expect(b).toBe((a % HADITHS) + 1);
  });
});

describe('read marks', () => {
  it('marks, keeps the order, and takes the mark back', () => {
    expect(toggleRead([3], 1)).toEqual({ read: [1, 3], event: 'read' });
    expect(toggleRead([1, 3], 3)).toEqual({ read: [1], event: 'unread' });
  });
  it('says when the 42nd is read', () => {
    expect(toggleRead(all.slice(0, 41), 42).event).toBe('all');
  });
});

describe('a long hadith over cards (v23 nwShow)', () => {
  it('fills each card with as many words as fit; the first card holds fewer (it has the title)', () => {
    // a card fits 10 words, the first 6 (the title takes room)
    const pages = splitWords(25, (from, to, first) => to - from <= (first ? 6 : 10));
    expect(pages).toEqual([[0, 6], [6, 16], [16, 25]]);
  });
  it('one card when everything fits, and at least one word a card when nothing does', () => {
    expect(splitWords(12, () => true)).toEqual([[0, 12]]);
    expect(splitWords(3, () => false)).toEqual([[0, 1], [1, 2], [2, 3]]);
  });
  it('never loses a word, even past the card limit', () => {
    const p = splitWords(100, () => false, 5);
    expect(p).toHaveLength(5);
    expect(p[4]![1]).toBe(100);
  });
  it('splits text into words on any space', () => expect(wordsOf(' قال:\n "إنما  الأعمال ')).toEqual(['قال:', '"إنما', 'الأعمال']));
});

describe('records', () => {
  it('read marks, the last hadith and today’s hadith are saved and read back', () => {
    const s = createStore(memoryBackend());
    expect(loadRead(s)).toEqual([]);
    expect(loadNawawiLast(s)).toBeNull();
    expect(loadNawawiDay(s, TUE)).toBeNull();
    saveRead(s, [2, 1]);
    saveNawawiLast(s, 7, 99);
    saveNawawiDay(s, TUE, 3);
    expect(loadRead(s)).toEqual([1, 2]);
    expect(loadNawawiLast(s)).toEqual({ n: 7, t: 99 });
    expect(loadNawawiDay(s, '2026-12-15')).toBe(3);
    expect(nawawiDayKey(TUE)).toBe('nawawi.day.2026-12-15');
    saveNawawiDay(s, TUE, null);
    expect(loadNawawiDay(s, TUE)).toBeNull();
  });
  it('broken values read as nothing saved', () => {
    const s = createStore(memoryBackend());
    s.set(READ_KEY, { r: [1, 1, 0, 43, 'x', 2.5, 5] });
    s.set(NAWAWI_LAST_KEY, { n: 99 });
    s.set(nawawiDayKey(TUE), { n: 'a' });
    expect(loadRead(s)).toEqual([1, 5]);
    expect(loadNawawiLast(s)).toBeNull();
    expect(loadNawawiDay(s, TUE)).toBeNull();
    s.set(READ_KEY, 'x');
    expect(loadRead(s)).toEqual([]);
  });
});
