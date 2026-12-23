// «تعلّم القواعد بالأمثلة» (D-TAJWID-5): one rule at a time. The rule (its lesson's definition, letters and key line,
// from the course as written), 3 short ayahs of Juz Amma that show it (the reciter, the word lit), 3 questions on
// other ayahs, then «دورك» (read one of the examples; the words are checked). The ayahs, words and rules come from
// data/by-rule.json (built from data/rules.json and quran.json), never typed here.
import type { QuranData } from '../content';
import type { Store } from '../storage/store';
import { Button, Icon } from '../ui';
import { clipUrl } from './audio';
import { Blocks, Inline } from './Blocks';
import byRuleJson from './data/by-rule.json';
import courseJson from './data/course.json';
import { refLabel, stars } from './logic';
import { Paper } from './Paper';
import { Player } from './Player';
import { readTajwid } from './progress';
import { QuizQuestion } from './Quiz';
import { ruleOwners } from './surah-logic';
import { Recite } from './Surah';
import type { Block, Course, Quiz } from './types';

const course = courseJson as unknown as Course;

/** An ayah and its lit words: word w (to w2 when the rule spans two words, as «قَد تَّبَيَّنَ»). */
export interface Place { s: number; a: number; w: number; w2?: number }
export interface RuleQuiz extends Place { options: string[]; answer: number }
export interface RuleItem { id: string; group: string; from?: 'course'; examples: Place[]; quiz: RuleQuiz[]; turn: { s: number; a: number } }
export interface ByRule { credit: string; groups: { id: string; title: string }[]; rules: RuleItem[] }

export const byRule = byRuleJson as unknown as ByRule;
const owners = ruleOwners(course);
export const ruleKey = (id: string) => `rule:${id}`;
export const ruleName = (id: string) => course.rules[id] ?? id;

/** The word of an ayah, from quran.json. */
const wordOf = (q: QuranData, p: Place) => q.s[p.s - 1]?.v[p.a - 1]?.split(' ').slice(p.w, (p.w2 ?? p.w) + 1).join(' ') ?? '';
/** The lit range of a place, for Paper. */
const litOf = (p: Place): [number, number][] => [[p.w, p.w2 ?? p.w]];
/** «3 أمثلة»، «مثالان»، «مثال واحد». */
export const examplesWord = (n: number) => (n === 1 ? 'مثال واحد' : n === 2 ? 'مثالان' : `${n} أمثلة`);

/** The question as the quiz card shows it: the rule names as options, the word in the question and the reason. */
export function ruleQuestion(q: QuranData, x: RuleQuiz): Quiz {
  const word = wordOf(q, x);
  const right = ruleName(x.options[x.answer]!);
  return { q: 'ما حكم التجويد في الكلمة المظلّلة؟', options: x.options.map(ruleName), answer: x.answer, why: `في «${word}»: ${right}.` };
}

/** The lesson that teaches a rule, with its definition and letters blocks (as written in the course). */
export function ruleLesson(id: string) {
  // «صلة كبرى» is taught in the lesson of «صلة صغرى» (the course marks its ayah with that rule and the note «كبرى»)
  const lesson = course.lessons.find((l) => l.id === (owners.get(id) ?? owners.get(id === 'madd-silah-kubra' ? 'madd-silah-sughra' : '')));
  if (!lesson) return null;
  const all: Block[] = lesson.pages.flatMap((p) => p.blocks);
  const def = all.find((b) => b.k === 'rule');
  const letters = all.find((b) => b.k === 'letters' && (b.rule === id || b.rule === undefined));
  return { lesson, blocks: [def, letters].filter((b): b is Block => !!b) };
}

/** The next rule to learn: the first not done, in order. */
export function nextRule(done: Set<string>): RuleItem | undefined {
  return byRule.rules.find((r) => !done.has(ruleKey(r.id)));
}

const doneSet = (store: Store) => new Set(Object.keys(readTajwid(store).done));

/** The entry on the course list. */
export function RuleEntry({ store, onMap, onOpen }: { store: Store; onMap: () => void; onOpen: (id: string) => void }) {
  const done = doneSet(store);
  const n = byRule.rules.filter((r) => done.has(ruleKey(r.id))).length;
  const next = nextRule(done);
  return (
    <section className="tj-unit tj-byrule" aria-labelledby="tj-byr">
      <div className="tj-uhead">
        <h2 id="tj-byr" className="tj-uh">تعلّم القواعد بالأمثلة</h2>
        <span className="tj-count">جديد</span>
      </div>
      <p className="mute small tj-ud">لكل قاعدة: شرح قصير، آيات تسمعها بصوت القارئ، اختبار، ثم تقرأ أنت.</p>
      <div className="tj-bar" aria-hidden="true"><i style={{ inlineSize: `${(100 * n) / byRule.rules.length}%` }} /></div>
      <p className="mute small">أتممت {n} من {byRule.rules.length}</p>
      {next && (
        <button type="button" className="tj-resume" data-testid="tajwid-rule-next" onClick={() => onOpen(next.id)}>
          <span>{n ? 'تابع' : 'ابدأ'}: {ruleName(next.id)}</span>
          <Icon name="next" size={20} />
        </button>
      )}
      <Button icon="list" onClick={onMap}>كل القواعد</Button>
    </section>
  );
}

/** All the rules, by family, with an example word each. */
export function RuleMap({ store, quran, onOpen }: { store: Store; quran: QuranData | null; onOpen: (id: string) => void }) {
  const done = doneSet(store);
  const next = nextRule(done);
  return (
    <div className="tj-index" data-testid="tajwid-rules">
      {byRule.groups.map((g) => (
        <section key={g.id} className="tj-unit" aria-labelledby={`tj-g-${g.id}`}>
          <h2 id={`tj-g-${g.id}`} className="tj-uh">{g.title}</h2>
          <ul className="tj-rows">
            {byRule.rules.filter((r) => r.group === g.id).map((r) => {
              const i = byRule.rules.indexOf(r) + 1;
              const isDone = done.has(ruleKey(r.id));
              const ex = r.examples[0]!;
              return (
                <li key={r.id}>
                  <button type="button" className={`tj-row${next?.id === r.id ? ' is-next' : ''}`} data-testid="tajwid-rule" onClick={() => onOpen(r.id)}>
                    <span className={`tj-badge${isDone ? ' is-done' : next?.id === r.id ? ' is-next' : ''}`} aria-label={isDone ? 'أتممتها' : undefined}>{isDone ? '✓' : i}</span>
                    <span className="tj-rowtx">
                      <span className="tj-nm">{ruleName(r.id)}</span>
                      <span className="tj-ds">{isDone ? 'أتممتها' : next?.id === r.id ? `التالي · ${examplesWord(r.examples.length)} + اختبار` : `${examplesWord(r.examples.length)} + اختبار`}</span>
                    </span>
                    {quran && <span className="tj-rw" lang="ar">{wordOf(quran, ex)}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="tj-credit">{byRule.credit}</p>
    </div>
  );
}

export type RuleStep = 'rule' | 'ex' | 'quiz' | 'turn' | 'done';
export interface RuleState { id: string; step: RuleStep; i: number; pick: number | null; correct: number; slow: boolean }
export const ruleStart = (id: string): RuleState => ({ id, step: 'rule', i: 0, pick: null, correct: 0, slow: false });
const STEPS: [RuleStep, string][] = [['rule', 'القاعدة'], ['ex', 'أمثلة'], ['quiz', 'اختبار'], ['turn', 'دورك']];

export function RuleView({ st, set, quran, failed, onFinish, onNext, onMap, onLesson }: {
  st: RuleState;
  set: (p: Partial<RuleState>) => void;
  quran: QuranData | null;
  failed: boolean;
  onFinish: (correct: number, of: number) => void;
  onNext: (id: string) => void;
  onMap: () => void;
  onLesson: (id: string) => void;
}) {
  const r = byRule.rules.find((x) => x.id === st.id)!;
  const at = STEPS.findIndex(([k]) => k === st.step);
  let body: React.ReactNode;
  let foot: { label: string; onClick: () => void; disabled?: boolean; kind?: 'primary' | 'gold' } | null = null;

  if (!quran && st.step !== 'rule' && st.step !== 'done') {
    body = <p className="note" role={failed ? 'alert' : undefined}>{failed ? 'تعذّر فتح الآية الآن. ارجع وحاول مرة أخرى.' : 'جارٍ التحميل…'}</p>;
  } else if (st.step === 'rule') {
    const info = ruleLesson(r.id);
    body = (
      <section className="card tj-page" data-testid="tajwid-r-rule" aria-label="القاعدة">
        <p className="tj-names"><span className="tj-chip tj-chip-rule">{ruleName(r.id)}</span></p>
        {info && <Blocks blocks={info.blocks} rules={course.rules} />}
        {info && <div className="tj-key"><Inline t={info.lesson.key} /></div>}
        {quran && (
          <p className="tj-where"><span className="mute">ستسمعها في: </span><span lang="ar" className="tj-where-w">{r.examples.map((e) => `«${wordOf(quran, e)}»`).join('، ')}</span></p>
        )}
        {info && <Button icon="list" onClick={() => onLesson(info.lesson.id)}>الدرس كاملاً: {info.lesson.title}</Button>}
      </section>
    );
    foot = { label: 'التالي: المثال الأول', onClick: () => set({ step: 'ex', i: 0 }) };
  } else if (st.step === 'ex' && quran) {
    const e = r.examples[st.i]!;
    const url = clipUrl(`${e.s}:${e.a}`);
    const last = st.i >= r.examples.length - 1;
    body = (
      <section className="card tj-listen" data-testid="tajwid-r-example" aria-label={`مثال ${st.i + 1}`}>
        <p className="tj-chip">استمع ثم انتبه للكلمة المظلّلة</p>
        <Paper q={quran} s={e.s} a={e.a} lit={litOf(e)} />
        <p className="tj-ref">{refLabel(quran, e.s, e.a)}</p>
        <p className="tj-whyline">في <b lang="ar">«{wordOf(quran, e)}»</b>: {ruleName(r.id)}.</p>
        {url ? <Player key={`${e.s}:${e.a}`} url={url} active slow={st.slow} onSlow={(v) => set({ slow: v })} /> : <p className="note">لا يوجد تسجيل صوتي لهذه الآية بعد.</p>}
        <p className="tj-dots" aria-label={`مثال ${st.i + 1} من ${r.examples.length}`}>{r.examples.map((_, k) => <i key={k} className={k === st.i ? 'is-on' : ''} />)}</p>
      </section>
    );
    foot = { label: last ? 'التالي: اختبار' : `المثال التالي (${st.i + 2} من ${r.examples.length})`, onClick: () => set(last ? { step: 'quiz', i: 0, pick: null, correct: 0 } : { i: st.i + 1 }) };
  } else if (st.step === 'quiz' && quran) {
    const x = r.quiz[st.i]!;
    const last = st.i >= r.quiz.length - 1;
    body = (
      <>
        <section className="card tj-listen" aria-label="الآية">
          <Paper q={quran} s={x.s} a={x.a} lit={litOf(x)} small />
          <p className="tj-ref">{refLabel(quran, x.s, x.a)}</p>
        </section>
        <QuizQuestion key={`${r.id}:${st.i}`} quiz={ruleQuestion(quran, x)} seed={`r${r.id}:${st.i}`} pick={st.pick} quran={null}
          label={`سؤال ${st.i + 1} من ${r.quiz.length}`}
          onPick={(k) => set({ pick: k, correct: st.correct + (k === x.answer ? 1 : 0) })} />
      </>
    );
    foot = { label: last ? 'التالي: دورك' : 'السؤال التالي', disabled: st.pick === null, onClick: () => set(last ? { step: 'turn', pick: null } : { i: st.i + 1, pick: null }) };
  } else if (st.step === 'turn' && quran) {
    const t = r.turn;
    body = <Recite key={`${t.s}:${t.a}`} quran={quran} s={t.s} a={t.a} url={clipUrl(`${t.s}:${t.a}`)} />;
    foot = { label: 'أتممت القاعدة', kind: 'gold', onClick: () => onFinish(st.correct, r.quiz.length) };
  } else {
    const i = byRule.rules.indexOf(r);
    const after = byRule.rules[i + 1];
    const n = stars(st.correct, r.quiz.length);
    body = (
      <section className="card tj-done" data-testid="tajwid-r-done" aria-label="أتممت القاعدة">
        <p className="tj-stars-big" aria-label={`${n} من 3`}>{'★'.repeat(n)}{'☆'.repeat(3 - n)}</p>
        <p className="tj-h">أتممت {ruleName(r.id)}</p>
        <p className="tj-p">الاختبار: {st.correct} / {r.quiz.length}</p>
        {after && <p className="tj-p"><span className="mute">القاعدة التالية: </span><b>{ruleName(after.id)}</b></p>}
      </section>
    );
    foot = after ? { label: 'ابدأ القاعدة التالية', onClick: () => onNext(after.id) } : { label: 'كل القواعد', onClick: onMap };
  }

  return (
    <>
      {st.step !== 'done' && (
        <nav className="tj-steps" aria-label="خطوات القاعدة">
          {STEPS.map(([k, name], i) => (
            <button key={k} type="button" className={`tj-step${i <= at ? ' is-on' : ''}`} aria-current={i === at ? 'step' : undefined}
              onClick={() => set({ step: k, i: 0, pick: null, ...(k === 'quiz' ? { correct: 0 } : {}) })}>
              <i aria-hidden="true" />
              <span>{name}</span>
            </button>
          ))}
        </nav>
      )}
      <div className="tj-main tj-single" data-testid="tajwid-rule-view">{body}</div>
      {foot && (
        <div className="tj-foot">
          <Button kind={foot.kind ?? 'primary'} className="tj-next" disabled={foot.disabled} onClick={foot.onClick}>{foot.label}</Button>
        </div>
      )}
    </>
  );
}
