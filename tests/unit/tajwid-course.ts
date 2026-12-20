// Shared helpers for the S33 tajwid tests (not a test file: vitest runs only *.test.ts / *.test.tsx).
// The course is read from the built JSON files, so the tests check what the app ships, not a copy.
import { readFileSync } from 'node:fs';

export type Run = { t: string; b?: boolean };

export interface Quiz {
  q: string;
  options: string[];
  answer: number;
  why: string;
  s?: number;
  a?: number;
  w?: [number, number];
}

export interface Listen {
  group?: string;
  kind: 'ayah' | 'example';
  s: number;
  a: number;
  show: [number, number] | null;
  lit: [number, number][];
  rule?: string;
  note?: string;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  unit: string;
  order: number;
  minutes: number;
  source: string;
  needs_review: boolean;
  key: string;
  pages: { h: string; blocks: unknown[] }[];
  listen: Listen[];
  quiz: Quiz[];
  resources: { title: string; note?: string }[];
}

export interface Course {
  note: string;
  src: string;
  riwaya: string;
  needs_review: boolean;
  units: { id: string; title: string; description: string }[];
  rules: Record<string, string>;
  lessons: Lesson[];
}

export interface Quran {
  s: { n: string; t: string; v: string[] }[];
}

/** The built course (written by tools/import-tajwid.mjs). Read at call time, so a missing file fails one test, not the file. */
export const readCourse = (): Course => JSON.parse(readFileSync('src/tajwid/data/course.json', 'utf8')) as Course;

export const readQuran = (): Quran => JSON.parse(readFileSync('src/content/quran.json', 'utf8')) as Quran;

/** The lesson with this id (its source file name without .md). */
export const lessonById = (c: Course, id: string): Lesson => {
  const l = c.lessons.find((x) => x.id === id);
  if (!l) throw new Error(`no lesson ${id}`);
  return l;
};

/** Every string inside a value, keys «k» and «kind» left out (they are the block's type, not text). */
export function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) if (k !== 'k' && k !== 'kind') strings(x, out);
  }
  return out;
}

/** Escape a text for use inside a RegExp. */
export const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
