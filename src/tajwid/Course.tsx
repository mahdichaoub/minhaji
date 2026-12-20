// «دروس التجويد» (S33, D-TAJWID-2): the course list, a lesson in 4 steps, the done card, practice and the about card.
// One page of the app («tajwid»). The course text comes from data/course.json (written by tools/import-tajwid.mjs);
// the Quran words come from quran.json at run time (loadQuran), never typed here.
import { useEffect, useMemo, useState } from 'react';
import { loadQuran, type QuranData } from '../content';
import type { Store } from '../storage/store';
import { Button, Deck, Icon, PageShell, useBackLayer } from '../ui';
import { clipCount, manifest } from './audio';
import courseJson from './data/course.json';
import summaryJson from './data/summary.json';
import { ListenCard, REVIEW, RuleCard, TurnCard } from './Cards';
import { dayKey, digitsLatin, nextLesson, practicePick, stars, type PracticeItem } from './logic';
import { QuizQuestion } from './Quiz';
import { readTajwid, recordResult, setLast } from './progress';
import { PageList, pagesOf, SurahEntry, SurahView, surahStart, type SurahState } from './Surah';
import { byRule, ruleKey, RuleEntry, RuleMap, ruleName, ruleStart, RuleView, type RuleState } from './ByRule';
import type { Course as CourseData, Lesson, Quiz, Summary } from './types';
import './tajwid.css';

const course = courseJson as unknown as CourseData;
const summary = summaryJson as unknown as Summary;
const TITLE = 'دروس التجويد';
const STEPS = ['القاعدة', 'استمع', 'دورك', 'اختبار'] as const;
const MAX_TURNS = 3;

type View = 'list' | 'lesson' | 'done' | 'practice' | 'about' | 'surah' | 'rules' | 'rule';

interface LessonState {
  id: string;
  step: number;
  rule: number;
  listen: number;
  turn: number;
  qi: number;
  pick: number | null;
  correct: number;
  slow: boolean;
}

interface PracticeState { seed: string; items: PracticeItem[]; qi: number; pick: number | null; correct: number; over: boolean }

const lessonOf = (id: string): Lesson => course.lessons.find((l) => l.id === id)!;
const unitOf = (l: Lesson) => course.units.find((u) => u.id === l.unit)!;
const freshSeed = () => `p${Math.random().toString(36).slice(2)}`;
const startState = (id: string): LessonState => ({ id, step: 0, rule: 0, listen: 0, turn: 0, qi: 0, pick: null, correct: 0, slow: false });

export default function CoursePage({ store, onNavigate, onBack }: { store: Store; onNavigate: (page: string) => void; onBack: () => void }) {
  const [view, setView] = useState<View>('list');
  const [prog, setProg] = useState(() => readTajwid(store));
  const [ls, setLs] = useState<LessonState | null>(null);
  const [result, setResult] = useState<{ id: string; correct: number; of: number } | null>(null);
  const [practice, setPractice] = useState<PracticeState | null>(null);
  const [quran, setQuran] = useState<QuranData | null>(null);
  const [failed, setFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [sv, setSv] = useState<SurahState | null>(null);
  const [rs, setRs] = useState<RuleState | null>(null);

  useBackLayer(true, onBack);
  // lesson, done, practice and about → the list, then the list → the Library (R14)
  useBackLayer(view !== 'list', () => setView('list'));
  // a rule → all the rules
  useBackLayer(view === 'rule', () => setView('rules'));
  // an Al-Baqara page → its page list
  useBackLayer(view === 'surah' && !!sv && sv.page !== null, () => setSv((x) => (x ? { ...x, page: null } : x)));

  const lesson = ls ? lessonOf(ls.id) : null;
  const doneIds = useMemo(() => course.lessons.filter((l) => prog.done[l.id]).map((l) => l.id), [prog]);

  // The Quran loads only when a step that shows its words opens.
  const needsQuran =
    (view === 'lesson' && !!lesson && !!ls && ls.step >= 1 && (lesson.listen.length > 0 || lesson.quiz.some((q) => q.w))) ||
    (view === 'practice' && !!practice && practice.items.some((p) => p.q.w)) ||
    view === 'surah' || view === 'rules' || view === 'rule';
  useEffect(() => {
    if (!needsQuran || quran) return;
    let live = true;
    setFailed(false);
    loadQuran().then((d) => { if (live) setQuran(d); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [needsQuran, quran]);

  const noteSave = (ok: boolean) => setSaveFailed(!ok);
  const openLesson = (id: string) => {
    noteSave(setLast(store, id).ok);
    setProg(readTajwid(store));
    setLs(startState(id));
    setView('lesson');
  };
  const openRule = (id: string) => { setRs(ruleStart(id)); setView('rule'); };
  const finishRule = (correct: number, of: number) => {
    if (!rs) return;
    noteSave(recordResult(store, { lesson: ruleKey(rs.id), correct, of, at: dayKey(new Date()) }).ok);
    setProg(readTajwid(store));
    setRs({ ...rs, step: 'done', correct });
  };
  const patch = (p: Partial<LessonState>) => setLs((s) => (s ? { ...s, ...p } : s));
  const goStep = (step: number) => patch({ step, listen: 0, turn: 0, qi: 0, pick: null, correct: 0 });

  const finishLesson = (correct: number) => {
    if (!lesson) return;
    const of = lesson.quiz.length;
    noteSave(recordResult(store, { lesson: lesson.id, correct, of, at: dayKey(new Date()) }).ok);
    setProg(readTajwid(store));
    setResult({ id: lesson.id, correct, of });
    setView('done');
  };

  // ---------- the header ----------
  let title = TITLE;
  let sub: string | null = null;
  if (view === 'lesson' && lesson && ls) {
    if (ls.step === 3) {
      title = 'اختبار قصير';
      sub = `${lesson.title} · سؤال ${ls.qi + 1} من ${lesson.quiz.length}`;
    } else {
      title = lesson.title;
      sub = ls.step === 0 ? `الدرس ${lesson.order} · ${lesson.minutes} دقائق` : `${ls.step + 1} · ${STEPS[ls.step]}`;
    }
  } else if (view === 'done' && result) {
    title = stars(result.correct, result.of) === 3 ? 'أحسنت!' : 'أتممت الدرس';
  } else if (view === 'practice') title = 'تدرّب';
  else if (view === 'about') title = 'عن هذه الدروس';
  else if (view === 'rules') {
    title = 'تعلّم القواعد بالأمثلة';
    sub = `${byRule.rules.length} قاعدة · لكلّ قاعدة مثال بصوت القارئ`;
  } else if (view === 'rule' && rs) {
    title = rs.step === 'done' ? 'أحسنت!' : ruleName(rs.id);
    const n = byRule.rules.findIndex((r) => r.id === rs.id) + 1;
    sub = rs.step === 'done' ? null : `القاعدة ${n} من ${byRule.rules.length}`;
  } else if (view === 'surah' && sv) {
    title = quran?.s[sv.s - 1]?.n ?? 'التجويد بالسور';
    const pages = pagesOf(quran, sv.s);
    const total = quran?.s[sv.s - 1]?.v.length ?? 0;
    if (!pages) sub = `الآية ${sv.a} من ${total || 7}`;
    else if (sv.page === null) sub = `${pages.length} صفحة · ${total} آية`;
    else sub = `صفحة ${sv.page} · الآية ${sv.a} من ${total}`;
  }
  else sub = `رواية ${course.riwaya} · ${summary.lessons} درساً`;

  return (
    <PageShell title={title} page="tajwid" onNavigate={onNavigate}>
      <div className="tj" data-testid="tajwid">
        {sub && <p className="tj-sub">{sub}</p>}
        {saveFailed && <p className="note tj-err" role="alert">لم يُحفظ التغيير على هذا الهاتف. حاول مرة أخرى.</p>}
        {view === 'surah' && sv && sv.page === null && pagesOf(quran, sv.s) && (
          <PageList pages={pagesOf(quran, sv.s)!} onOpen={(p) => setSv((x) => (x ? { ...x, page: p.page, a: p.from, step: 0, qi: 0, pick: null } : x))} />
        )}
        {view === 'surah' && sv && !(sv.page === null && pagesOf(quran, sv.s)) && <SurahView st={sv} set={(p) => setSv((x) => (x ? { ...x, ...p } : x))} quran={quran} failed={failed} onDone={() => setView('list')} onLesson={openLesson} />}
        {view === 'rules' && <RuleMap store={store} quran={quran} onOpen={openRule} />}
        {view === 'rule' && rs && <RuleView st={rs} set={(p) => setRs((x) => (x ? { ...x, ...p } : x))} quran={quran} failed={failed} onFinish={finishRule} onNext={openRule} onMap={() => setView('rules')} onLesson={openLesson} />}
        {view === 'list' && <ListView store={store} onRules={() => setView('rules')} onRule={openRule} onSurah={(n) => { setSv(surahStart(n)); setView('surah'); }} prog={prog} doneIds={doneIds} onOpen={openLesson} onPractice={() => { setPractice(newPractice(doneIds, freshSeed())); setView('practice'); }} onAbout={() => setView('about')} />}
        {view === 'lesson' && lesson && ls && <LessonView lesson={lesson} ls={ls} patch={patch} goStep={goStep} quran={quran} failed={failed} onNavigate={onNavigate} onFinish={finishLesson} />}
        {view === 'done' && result && <DoneView result={result} onOpen={openLesson} onList={() => setView('list')} onPractice={() => { setPractice(newPractice(doneIds, freshSeed())); setView('practice'); }} />}
        {view === 'practice' && practice && <PracticeView practice={practice} setPractice={setPractice} doneIds={doneIds} quran={quran} onList={() => setView('list')} />}
        {view === 'about' && <AboutView />}
      </div>
    </PageShell>
  );
}

const newPractice = (done: string[], seed: string): PracticeState => ({ seed, items: practicePick(course, done, seed), qi: 0, pick: null, correct: 0, over: false });

// ---------- the list ----------

function ListView({ store, onRules, onRule, prog, doneIds, onOpen, onPractice, onAbout, onSurah }: {
  store: Store;
  onRules: () => void;
  onRule: (id: string) => void;
  onSurah: (s: number) => void;
  prog: ReturnType<typeof readTajwid>;
  doneIds: string[];
  onOpen: (id: string) => void;
  onPractice: () => void;
  onAbout: () => void;
}) {
  const lessons = [...course.lessons].sort((a, b) => a.order - b.order);
  const resume = prog.last && !prog.done[prog.last] ? course.lessons.find((l) => l.id === prog.last) : undefined;
  const start = resume ?? (doneIds.length === 0 ? lessons[0] : undefined);
  const none = doneIds.length === 0;
  return (
    <div className="tj-index" data-testid="tajwid-index">
      <div className="tj-intro">
        <p className="tj-chip tj-chip-review">{REVIEW}</p>
        <p className="mute small">من دورة «تعلَّم التجويد» المجّانية</p>
      </div>
      {start && (
        <button type="button" className="tj-resume" onClick={() => onOpen(start.id)}>
          <span>{resume ? `تابع: ${resume.title}` : `ابدأ: ${start.title}`}</span>
          <Icon name="next" size={20} />
        </button>
      )}
      <div className="tj-actions">
        <Button icon="programme" disabled={none} onClick={onPractice}>تدرّب</Button>
        <Button icon="list" onClick={onAbout}>عن هذه الدروس</Button>
      </div>
      {none && <p className="note tj-hint">أتمم درساً واحداً لتتدرّب</p>}
      <RuleEntry store={store} onMap={onRules} onOpen={onRule} />
      <SurahEntry onOpen={onSurah} />
      {course.units.map((u) => {
        const mine = lessons.filter((l) => l.unit === u.id);
        const n = mine.filter((l) => prog.done[l.id]).length;
        return (
          <section key={u.id} className="tj-unit" aria-labelledby={`tj-u-${u.id}`}>
            <div className="tj-uhead">
              <h2 id={`tj-u-${u.id}`} className="tj-uh">{u.title}</h2>
              <span className="tj-count" aria-label={`أتممت ${n} من ${mine.length}`}>{n} / {mine.length}</span>
            </div>
            <p className="mute small tj-ud">{digitsLatin(u.description)}</p>
            <ul className="tj-rows">
              {mine.map((l) => {
                const d = prog.done[l.id];
                return (
                  <li key={l.id}>
                    <button type="button" className="tj-row" data-testid="tajwid-row" data-lesson={l.id} aria-label={l.title} onClick={() => onOpen(l.id)}>
                      <span className={`tj-num${d ? ' is-done' : ''}`} data-testid="tajwid-num">{d ? '✓' : l.order}</span>
                      <span className="tj-rowtx">
                        <span className="tj-nm">{l.title}</span>
                        <span className="tj-ds">{digitsLatin(l.description)}</span>
                        <span className="tj-mn2">{l.minutes} دقائق{d ? <span className="tj-stars" aria-hidden="true"> {'★'.repeat(stars(d.best, d.of))}</span> : null}</span>
                      </span>
                      <Icon name="next" size={20} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

// ---------- a lesson ----------

function LessonView({ lesson, ls, patch, goStep, quran, failed, onNavigate, onFinish }: {
  lesson: Lesson;
  ls: LessonState;
  patch: (p: Partial<LessonState>) => void;
  goStep: (n: number) => void;
  quran: QuranData | null;
  failed: boolean;
  onNavigate: (page: string) => void;
  onFinish: (correct: number) => void;
}) {
  const hasListen = lesson.listen.length > 0;
  const turns = lesson.listen.slice(0, MAX_TURNS);
  const lastQ = ls.qi >= lesson.quiz.length - 1;
  const afterRule = hasListen ? 'استمع' : 'اختبار';

  let body: React.ReactNode;
  let foot: { label: string; onClick: () => void; kind: 'primary' | 'gold'; disabled?: boolean };
  if (ls.step === 0) {
    const n = lesson.pages.length;
    body = (
      <Deck
        key={`${lesson.id}:0`}
        label={`قاعدة ${lesson.title}`}
        index={ls.rule}
        onIndexChange={(i) => patch({ rule: i })}
        cards={lesson.pages.map((_, i) => <RuleCard key={i} course={course} lesson={lesson} i={i} />)}
      />
    );
    foot = ls.rule < n - 1
      ? { label: 'التالي', onClick: () => patch({ rule: ls.rule + 1 }), kind: 'primary' }
      : { label: `التالي: ${afterRule}`, onClick: () => goStep(hasListen ? 1 : 3), kind: 'primary' };
  } else if (ls.step === 1) {
    const n = lesson.listen.length;
    body = (
      <Deck
        key={`${lesson.id}:1`}
        label={`استمع إلى أمثلة ${lesson.title}`}
        index={ls.listen}
        onIndexChange={(i) => patch({ listen: i })}
        cards={lesson.listen.map((item, i) => (
          <ListenCard key={i} course={course} item={item} i={i} quran={quran} failed={failed} active={i === ls.listen} slow={ls.slow} onSlow={(v) => patch({ slow: v })} onNavigate={onNavigate} />
        ))}
      />
    );
    foot = ls.listen < n - 1
      ? { label: 'التالي', onClick: () => patch({ listen: ls.listen + 1 }), kind: 'primary' }
      : { label: 'التالي: دورك', onClick: () => goStep(2), kind: 'primary' };
  } else if (ls.step === 2) {
    body = (
      <Deck
        key={`${lesson.id}:2`}
        label={`دورك في ${lesson.title}`}
        index={ls.turn}
        onIndexChange={(i) => patch({ turn: i })}
        cards={turns.map((item, i) => <TurnCard key={i} item={item} i={i} quran={quran} failed={failed} slow={ls.slow} onNavigate={onNavigate} />)}
      />
    );
    foot = { label: 'قرأتها ✓', kind: 'gold', onClick: () => (ls.turn < turns.length - 1 ? patch({ turn: ls.turn + 1 }) : goStep(3)) };
  } else {
    const q: Quiz = lesson.quiz[ls.qi]!;
    body = (
      <div className="tj-single">
        <QuizQuestion
          key={`${lesson.id}:${ls.qi}`}
          quiz={q}
          seed={`${lesson.id}:${ls.qi}`}
          pick={ls.pick}
          quran={quran}
          onPick={(k) => patch({ pick: k, correct: ls.correct + (k === q.answer ? 1 : 0) })}
        />
      </div>
    );
    foot = {
      label: lastQ ? 'النتيجة' : 'السؤال التالي',
      kind: 'primary',
      disabled: ls.pick === null,
      onClick: () => (lastQ ? onFinish(ls.correct) : patch({ qi: ls.qi + 1, pick: null })),
    };
  }
  const count: [number, number] | null = ls.step === 0 ? [ls.rule, lesson.pages.length] : ls.step === 1 ? [ls.listen, lesson.listen.length] : ls.step === 2 ? [ls.turn, turns.length] : null;

  return (
    <>
      <nav className="tj-steps" aria-label="خطوات الدرس">
        {STEPS.map((name, i) => {
          const na = (i === 1 || i === 2) && !hasListen;
          return (
            <button key={name} type="button" className={`tj-step${i <= ls.step ? ' is-on' : ''}`} aria-current={i === ls.step ? 'step' : undefined} disabled={na} onClick={() => goStep(i)}>
              <i aria-hidden="true" />
              <span>{name}</span>
            </button>
          );
        })}
      </nav>
      {count && count[1] > 7 && <p className="tj-counter">{count[0] + 1} / {count[1]}</p>}
      <div className="tj-main" data-step={ls.step}>{body}</div>
      <div className="tj-foot">
        <Button kind={foot.kind} className="tj-next" disabled={foot.disabled} onClick={foot.onClick}>{foot.label}</Button>
      </div>
    </>
  );
}

// ---------- the done card ----------

function DoneView({ result, onOpen, onList, onPractice }: { result: { id: string; correct: number; of: number }; onOpen: (id: string) => void; onList: () => void; onPractice: () => void }) {
  const l = lessonOf(result.id);
  const n = stars(result.correct, result.of);
  const next = nextLesson(course, l.id);
  return (
    <div className="tj-done" data-testid="tajwid-done">
      <section className="card tj-donecard">
        <p className="tj-sub2">أتممت درس {l.title}</p>
        <p className="tj-bigstars" aria-label={`${n} من 3 نجوم`} role="img">{'★'.repeat(n)}<span className="tj-off">{'☆'.repeat(3 - n)}</span></p>
        <p className="tj-score">{result.correct} من {result.of} إجابات صحيحة</p>
        <p className="mute small">الدرس {l.order} من {summary.lessons} · وحدة {unitOf(l).title}</p>
        <p className="tj-donerow"><span className="tj-num is-done" aria-hidden="true">✓</span><span>{l.title} · تمّ ✓</span></p>
        {next && (
          <p className="tj-donerow"><span className="tj-num" aria-hidden="true">{next.order}</span><span><b>{next.title}</b><br /><small>الدرس التالي · {next.minutes} دقائق</small></span></p>
        )}
      </section>
      <div className="tj-foot tj-foot-col">
        {next ? <Button kind="gold" onClick={() => onOpen(next.id)}>ابدأ الدرس التالي</Button> : <Button kind="gold" onClick={onList}>عُد إلى الدروس</Button>}
        <Button onClick={onPractice}>تدرّب على كل ما تعلّمته</Button>
      </div>
    </div>
  );
}

// ---------- practice ----------

function PracticeView({ practice, setPractice, doneIds, quran, onList }: {
  practice: PracticeState;
  setPractice: (p: PracticeState) => void;
  doneIds: string[];
  quran: QuranData | null;
  onList: () => void;
}) {
  const total = practice.items.length;
  if (practice.over || total === 0) {
    return (
      <div className="tj-done">
        <section className="card tj-donecard">
          <p className="tj-score">{practice.correct} من {total}</p>
          <p className="mute small">تمارين من الدروس التي أتممتها</p>
        </section>
        <div className="tj-foot tj-foot-col">
          <Button kind="gold" onClick={() => setPractice(newPractice(doneIds, freshSeed()))}>تمارين جديدة</Button>
          <Button onClick={onList}>عُد إلى الدروس</Button>
        </div>
      </div>
    );
  }
  const it = practice.items[practice.qi]!;
  const last = practice.qi >= total - 1;
  return (
    <>
      <p className="tj-sub">سؤال {practice.qi + 1} من {total}</p>
      <div className="tj-main">
        <div className="tj-single">
          <QuizQuestion
            key={`${practice.seed}:${practice.qi}`}
            quiz={it.q}
            seed={`${it.lesson}:${it.i}`}
            pick={practice.pick}
            quran={quran}
            label={lessonOf(it.lesson).title}
            onPick={(k) => setPractice({ ...practice, pick: k, correct: practice.correct + (k === it.q.answer ? 1 : 0) })}
          />
        </div>
      </div>
      <div className="tj-foot">
        <Button
          kind="primary"
          className="tj-next"
          disabled={practice.pick === null}
          onClick={() => setPractice(last ? { ...practice, over: true } : { ...practice, qi: practice.qi + 1, pick: null })}
        >
          {last ? 'النتيجة' : 'السؤال التالي'}
        </Button>
      </div>
    </>
  );
}

// ---------- about ----------

function AboutView() {
  return (
    <div className="tj-index" data-testid="tajwid-about">
      <section className="card tj-about">
        <p className="title">عن هذه الدروس</p>
        <p className="tj-p"><b>الدورة:</b> «تعلَّم التجويد» لمحمد إدريس (Mohamed Idris)، dartajweed.com.</p>
        <p className="tj-p"><b>الترخيص:</b> 0BSD، أي نسخٌ وتعديلٌ بلا شروط. النسخة المأخوذة: {course.src.split('commit ')[1]}.</p>
        <p className="tj-p">يطلب المؤلّف أن تبقى المسائل الخلافية خلافيةً كما كُتبت.</p>
        <p className="tj-p"><b>المراجعة:</b> الدروس قيد المراجعة من معلّم تجويد مؤهَّل.</p>
        <p className="tj-p">الآيات القصيرة داخل نصّ الدروس من مشروع تنزيل (Tanzil، tanzil.net) بترخيص CC BY 3.0 كما تذكر الدورة. والآيات على ورقة المصحف من مصحف التطبيق نفسه.</p>
        <p className="tj-p"><b>التلاوة:</b> {manifest.reciter} ({manifest.reciterLatin})، رواية {manifest.riwaya}، من {manifest.from}، {manifest.licence} (بلا قيود).</p>
        <p className="tj-p">الآيات المسجَّلة: {clipCount()} / {summary.refs}</p>
        <p className="note">تعمل الدروس كلّها بلا إنترنت.</p>
      </section>
    </div>
  );
}
