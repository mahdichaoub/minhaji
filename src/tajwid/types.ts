// The shape of data/course.json (written only by tools/import-tajwid.mjs) and of the audio manifest.

/** A piece of text; b is true for a bold run. */
export interface Run { t: string; b?: boolean }
export type Inline = Run[];

export type Block =
  | { k: 'h'; t: Inline }
  | { k: 'p'; t: Inline }
  | { k: 'quote'; t: Inline }
  | { k: 'ul' | 'ol'; items: Inline[] }
  | { k: 'table'; head: Inline[]; rows: Inline[][] }
  | { k: 'rule' | 'tip' | 'note' | 'warning'; body: Block[] }
  | { k: 'mistake'; wrong: Inline; right: Inline; why: Inline }
  | { k: 'letters'; title: string; items: string[]; mnemonic?: string; note?: string; rule?: string }
  | { k: 'compare'; columns: { title: string; rule?: string; points: Inline[] }[] };

export interface Quiz { q: string; options: string[]; answer: number; why: string; s?: number; a?: number; w?: [number, number] }

export interface Listen {
  group?: string;
  kind: 'ayah' | 'example';
  s: number;
  a: number;
  show: [number, number] | null;
  lit: [number, number][];
  rule?: string;
  rules?: string[];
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
  pages: { h: string; blocks: Block[] }[];
  listen: Listen[];
  quiz: Quiz[];
  resources: { title: string; note?: string }[];
}

export interface Unit { id: string; title: string; description: string }

export interface Course {
  note: string;
  src: string;
  riwaya: string;
  needs_review: boolean;
  units: Unit[];
  rules: Record<string, string>;
  lessons: Lesson[];
}

export interface Summary { lessons: number; units: number; refs: number; ids: string[] }

export interface Clip { file: string; url: string; sha256: string; seconds: number }
export interface Manifest {
  reciter: string;
  reciterLatin: string;
  riwaya: string;
  licence: string;
  from: string;
  clips: Record<string, Clip>;
}
