/**
 * Worship content as data (step S02). Texts are copied from v23 by tools/extract-content.mjs and
 * never typed into screens. Field names are v23's:
 * - `t` title or text, `txt` long text, `f` virtue (فضل), `s` short note, `c` / `n` how many times,
 * - `nm` name, `link` [address, label], `when` the day rule ('friday' | 'thursday' | 'fasting_day'),
 * - `source` where it is reported, `grade` its grading (null until a qualified person sets it),
 * - `needs_review` true until source and grade are both checked.
 */
import schedule from './schedule.json';
import library from './library.json';
import adhkar from './adhkar.json';
import quranWords from './quran-words.json';
import tajwidJson from './tajwid.json';
import specialDayLines from './special-days.json';
import programmeLines from './programme.json';
import progressLines from './progress.json';
import alertLines from './alerts.json';
import reminderLines from './reminders.json';
import planLines from './plan.json';
import type { PeriodId } from '../core/day';

export type DayRule = 'friday' | 'thursday' | 'fasting_day';

export interface Sourced {
  source: string | null;
  grade: string | null;
  needs_review: boolean;
}

export interface ScheduleItem extends Partial<Sourced> {
  id: string;
  t: string;
  s?: string;
  f?: string;
  txt?: string;
  n?: number;
  fard?: number;
  link?: [string, string];
  when?: DayRule;
  list?: unknown[];
  /** A row of the day's minute plan «برنامج الوقت» (v23 `planItems`, `g:1`): counted, but not in the acts list. */
  g?: 1;
  /** Shown on this day only (`Date.toDateString()`): the plan is today's. */
  on?: string;
}

export interface Period {
  id: PeriodId;
  name: string;
  tab: string;
  hd?: string;
  items: ScheduleItem[];
}

export interface Dhikr extends Partial<Sourced> {
  nm?: string;
  t?: string;
  c?: number | string;
  f?: string;
  link?: [string, string];
  ph?: [number, string][];
}

export interface LibraryCategory {
  id: string;
  nm: string;
  goal?: string;
  intro?: string;
  items: (Dhikr & { id: string })[];
}

export const periods = (schedule as unknown as { periods: Period[] }).periods;
export const libraryCategories = (library as unknown as { categories: LibraryCategory[] }).categories;
export const adhkarLists = adhkar as unknown as {
  morning: Dhikr[];
  evening: Dhikr[];
  sleep: Dhikr[];
  after_prayer: Dhikr[];
  hour_dhikr: Dhikr[];
  hour_dhikr_target: number;
  /** The tasbih phrases (S06), copied from v23 line 2497. */
  tasbih: string[];
};

/** Whether an item shows on a given day. Items without a rule show every day. */
export function showsOn(item: { when?: DayRule }, day: { friday: boolean; thursday: boolean; fastingDay: boolean }): boolean {
  if (!item.when) return true;
  return item.when === 'friday' ? day.friday : item.when === 'thursday' ? day.thursday : day.fastingDay;
}

export interface Hadith {
  n: number;
  ti: string;
  t: string;
}

/** One surah: name, «م» (Makki) or «د» (Madani), and its ayat. */
export interface Surah { n: string; t: string; v: string[] }
/**
 * The Quran (S02): 114 surahs, and for each of the 604 Madani pages and 30 juz where it starts,
 * as [surah, ayah] (1-based).
 */
export interface QuranData { s: Surah[]; p: [number, number][]; j: [number, number][] }

/** The Quran (Uthmani text, pages and juz) is large, so it loads only when the reader opens. */
export const loadQuran = () => import('./quran.json').then((m) => m.default as unknown as QuranData);
/** The forms of «الله» (and «الرحمن») the Quran page colours red (S07), copied from v23 line 2537. */
export const allahWords: string[] = (quranWords as { allah_words: string[] }).allah_words;
/**
 * Tafsir (D-TAFSIR-1): Arabic tafsir texts copied as they are from QuranEnc.com (their terms: no change, credit the
 * publisher and QuranEnc, show the version). `s[surah - 1][ayah - 1]` is the tafsir of that ayah. Each file is large,
 * so it loads only when a tafsir sheet first asks for it.
 */
export type TafsirId = 'muyassar' | 'mukhtasar';
export interface TafsirData { id: TafsirId; name: string; publisher: string; source: string; version: string; needs_review: boolean; s: string[][] }
export const TAFSIR_IDS: readonly TafsirId[] = ['muyassar', 'mukhtasar'];
/** The chip names and the source line under each text (the name and publisher are also in each file). */
export const TAFSIR_INFO: Record<TafsirId, { short: string; name: string; publisher: string }> = {
  muyassar: { short: 'الميسّر', name: 'التفسير الميسّر', publisher: 'مجمع الملك فهد لطباعة المصحف الشريف' },
  mukhtasar: { short: 'المختصر', name: 'المختصر في تفسير القرآن الكريم', publisher: 'مركز تفسير للدراسات القرآنية' },
};
const tafsirFiles: Record<TafsirId, () => Promise<{ default: unknown }>> = {
  muyassar: () => import('./tafsir-muyassar.json'),
  mukhtasar: () => import('./tafsir-mukhtasar.json'),
};
export const loadTafsir = (id: TafsirId) => tafsirFiles[id]().then((m) => m.default as TafsirData);
/**
 * Tajwid lessons (S32, D-TAJWID-1): unit and lesson names and examples as {surah, ayah, word range} only; the Quran
 * words are read from quran.json at run time. `rule` and `source` stay null until a qualified teacher checks a text.
 */
export interface TajwidExample { s: number; a: number; w: [number, number] }
export interface TajwidLesson { id: string; nm: string; rule: string | null; source: string | null; needs_review: boolean; ex: TajwidExample[] }
export interface TajwidUnit { id: string; nm: string; lessons: TajwidLesson[] }
export const tajwid = tajwidJson as unknown as { note: string; riwaya: string; needs_review: boolean; units: TajwidUnit[] };
export const loadNawawi = () => import('./nawawi.json').then((m) => m.default as unknown as Hadith[]);

/** v23 special-day kinds: r Ramadan, e feast, g season, f fasting, w weekday. */
export type SpecialKind = 'r' | 'e' | 'g' | 'f' | 'w';
/** The calendar's special-day lines (S09), copied from v23 `special()` (lines 2572–2586), by rule name. */
export const specialDays = (specialDayLines as unknown as { days: Record<string, { t: string; kind: SpecialKind }> }).days;

/** «برنامجي» words (S10), copied from v23 `MYPRE` (line 2880, the ready dhikr texts) and `WHEN` (line 1464, «متى؟»). */
export const programmeWords = programmeLines as unknown as {
  presets: string[];
  when: Record<'after' | 'time' | 'morning' | 'evening' | 'sleep', string>;
};

/** «تقدّمي» words (S11), copied from v23 `IMNOTE` (the note under the score's parts) and `ILV` (the level words). */
export const progressWords = progressLines as unknown as {
  score_note: string;
  levels: { from80: string; from60: string; from40: string; below40: string };
};

/** The alerts' words (S12), copied from v23 by the extractor. A {name} is filled in by `core/alerts`. */
export type AlertWord = keyof typeof alertLines.words;
export const alertWords: Record<AlertWord, string> = alertLines.words;

/** D-REMIND-1: the words of the reminders added after v23 (task list when a bell is off, missed tasks, the test). */
export type ReminderWord = keyof typeof reminderLines.words;
export const reminderWords: Record<ReminderWord, string> = reminderLines.words;

/** «وقتي» (S30): the plan's six parts, the prayer blocks' minutes, the time zones and the two virtues on plan rows (v23 `CATS`, `PDUR`, `ZN`, `ZNM`, `placePieces`). */
export type PlanZone = 'fajr' | 'morning' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PlanCatId = 'din' | 'ahl' | 'sport' | 'read' | 'nafs' | 'proj';
export const planWords = planLines as unknown as {
  cats: { id: PlanCatId; nm: string; pref: PlanZone[] }[];
  pdur: Record<'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', number>;
  zones: PlanZone[];
  zone_names: Record<PlanZone, string>;
  virtues: Record<'din_fajr' | 'ahl', { f: string; source: string | null }>;
};
