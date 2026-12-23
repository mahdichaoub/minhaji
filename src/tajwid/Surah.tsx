// «التجويد بالسور» (D-TAJWID-3): learn a surah ayah by ayah. Each ayah: «استمع» (the reciter, the words the lessons
// light), «القاعدة» (the key line of each lesson that uses it), «اختبار» (its questions, as written), «دورك» (record
// yourself; Tilawa checks the words; play yours next to the reciter). The text of rules and questions comes from the
// course data only, the ayah from quran.json, never typed here.
import { useEffect, useRef, useState } from 'react';
import type { QuranData } from '../content';
import { Button, Icon } from '../ui';
import { clipUrl } from './audio';
import { Inline } from './Blocks';
import { CHECKER_MB, loadChecker, MicError, prepareMic, startTake, type Take } from './check';
import rulesJson from './data/rules.json';
import courseJson from './data/course.json';
import { refLabel } from './logic';
import { Paper } from './Paper';
import { Player } from './Player';
import { QuizQuestion } from './Quiz';
import { ayahPlan, ayahSteps, ayahWords, readCheck, SURAHS, surahPages, type CheckResult, type Found, type SurahPage } from './surah-logic';
import type { Course } from './types';

const course = courseJson as unknown as Course;
const rules = rulesJson as unknown as { credit: string; surahs: Record<string, Record<string, Found>> };
/** The rules found on the words of an ayah (data/rules.json; Al-Fatiha uses the course's own examples). */
export const foundFor = (s: number, a: number): Found => rules.surahs[String(s)]?.[String(a)] ?? [];
export const RULES_CREDIT = rules.credit;
const SURAH_NAME: Record<number, string> = { 1: 'سورة الفاتحة', 2: 'سورة البقرة' };
/** The pages of a surah that goes by pages, or null. */
export function pagesOf(quran: QuranData | null, s: number): SurahPage[] | null {
  const x = SURAHS.find((y) => y.s === s);
  if (!x?.pages || !quran) return null;
  return surahPages(quran.p, s, x.ayahs);
}
const STEP_NAME = { listen: 'استمع', rule: 'القاعدة', quiz: 'اختبار', turn: 'دورك' } as const;
export const HONEST = 'الفحص الآلي يتأكد من الكلمات. أما دقائق التجويد (طول الغنّة والمدّ، الإخفاء، القلقلة) فقارن تلاوتك بتلاوة القارئ بأذنك، واعرضها على معلّم.';

/** The entry on the course list. */
export function SurahEntry({ onOpen }: { onOpen: (s: number) => void }) {
  return (
    <section className="tj-unit tj-bysurah" aria-labelledby="tj-bys">
      <div className="tj-uhead">
        <h2 id="tj-bys" className="tj-uh">التجويد بالسور</h2>
        <span className="tj-count">جديد</span>
      </div>
      <p className="mute small tj-ud">تعلّم الأحكام وأنت تقرأ سورةً، آيةً بعد آية: استمع، القاعدة، اختبار، ثم اقرأ أنت ويُفحص نطقك للكلمات.</p>
      {SURAHS.map(({ s, ayahs, pages }) => (
        <button key={s} type="button" className="tj-resume" data-testid={s === 1 ? 'tajwid-surah' : `tajwid-surah-${s}`} onClick={() => onOpen(s)}>
          <span>{SURAH_NAME[s]} · {ayahs} {ayahs > 10 ? 'آية' : 'آيات'}{pages ? ' · صفحةً صفحة' : ''}</span>
          <Icon name="next" size={20} />
        </button>
      ))}
    </section>
  );
}

/** page: the mushaf page open (a surah by pages), or null for its page list. */
export interface SurahState { s: number; a: number; step: number; qi: number; pick: number | null; slow: boolean; page: number | null }
export const surahStart = (s: number): SurahState => ({ s, a: 1, step: 0, qi: 0, pick: null, slow: false, page: null });

/** The page list of a surah by pages: each page with its ayahs. */
export function PageList({ pages, onOpen }: { pages: SurahPage[]; onOpen: (p: SurahPage) => void }) {
  return (
    <div className="tj-main tj-single" data-testid="tajwid-pages">
      <section className="card tj-page" aria-label="الصفحات">
        <p className="mute small">اختر صفحةً من المصحف، ثم تعلّم آياتها آيةً بعد آية.</p>
        <ul className="tj-pages">
          {pages.map((p) => (
            <li key={p.page}>
              <button type="button" className="tj-pagebtn" data-testid="tajwid-page" onClick={() => onOpen(p)}>
                <b>صفحة {p.page}</b>
                <span>{p.from === p.to ? `الآية ${p.from}` : `الآيات ${p.from}–${p.to}`}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="tj-credit">{RULES_CREDIT}</p>
      </section>
    </div>
  );
}

export function SurahView({ st, set, quran, failed, onDone, onLesson }: {
  st: SurahState;
  set: (p: Partial<SurahState>) => void;
  quran: QuranData | null;
  failed: boolean;
  onDone: () => void;
  onLesson: (id: string) => void;
}) {
  const total = SURAHS.find((x) => x.s === st.s)?.ayahs ?? 1;
  const tokens = quran?.s[st.s - 1]?.v[st.a - 1]?.split(' ') ?? [];
  const plan = ayahPlan(course, st.s, st.a, foundFor(st.s, st.a), tokens);
  const pages = pagesOf(quran, st.s);
  const page = pages?.find((p) => p.page === st.page) ?? null;
  const steps = ayahSteps(plan);
  const step = steps[st.step] ?? 'listen';
  const url = clipUrl(`${st.s}:${st.a}`);
  const lastAyah = st.a >= total;
  const pageEnd = !!page && st.a >= page.to && !lastAyah;
  const nextPage = page ? pages?.find((p) => p.page === page.page + 1) : undefined;
  const nextAyah = () => {
    if (lastAyah) onDone();
    else if (pageEnd && nextPage) set({ page: nextPage.page, a: nextPage.from, step: 0, qi: 0, pick: null });
    else set({ a: st.a + 1, step: 0, qi: 0, pick: null });
  };
  const goStep = (i: number) => set({ step: i, qi: 0, pick: null });

  let body: React.ReactNode;
  let foot: { label: string; onClick: () => void; disabled?: boolean; kind?: 'primary' | 'gold' } = { label: 'التالي', onClick: () => goStep(st.step + 1) };
  if (!quran) {
    body = <p className="note" role={failed ? 'alert' : undefined}>{failed ? 'تعذّر فتح الآية الآن. ارجع وحاول مرة أخرى.' : 'جارٍ التحميل…'}</p>;
  } else if (step === 'listen') {
    body = (
      <section className="card tj-listen" data-testid="tajwid-s-listen" aria-label="استمع">
        <p className="tj-chip">{plan.lit.length ? 'استمع ثم انتبه للكلمات المظلّلة' : 'استمع إلى الآية'}</p>
        <Paper q={quran} s={st.s} a={st.a} lit={plan.lit} />
        <p className="tj-ref">{refLabel(quran, st.s, st.a)}</p>
        {plan.rules.length > 0 && <p className="tj-names">{plan.rules.map((r) => <span key={r} className="tj-chip tj-chip-rule">{course.rules[r] ?? r}</span>)}</p>}
        {url ? <Player url={url} active slow={st.slow} onSlow={(v) => set({ slow: v })} /> : <p className="note">لا يوجد تسجيل صوتي لهذه الآية بعد.</p>}
      </section>
    );
    foot.label = `التالي: ${STEP_NAME[steps[st.step + 1] ?? 'turn']}`;
  } else if (step === 'rule') {
    body = (
      <section className="card tj-page" data-testid="tajwid-s-rule" aria-label="القاعدة">
        {plan.lessons.map((l) => (
          <div key={l.id} className="tj-srule">
            <p className="tj-names">{(l.rules.length ? l.rules : [l.id]).map((r) => <span key={r} className="tj-chip tj-chip-rule">{course.rules[r] ?? l.title}</span>)}</p>
            {l.rules.filter((r) => l.words[r]?.length).map((r) => (
              <p key={r} className="tj-where" data-testid="tajwid-where">
                <span className="mute">{course.rules[r]} في: </span>
                <span lang="ar" className="tj-where-w">{l.words[r]!.slice(0, 3).map((w) => `«${w}»`).join('، ')}</span>
              </p>
            ))}
            <div className="tj-key"><Inline t={l.key} /></div>
            <Button icon="list" onClick={() => onLesson(l.id)}>الدرس كاملاً: {l.title}</Button>
          </div>
        ))}
      </section>
    );
    foot.label = `التالي: ${STEP_NAME[steps[st.step + 1] ?? 'turn']}`;
  } else if (step === 'quiz') {
    const q = plan.quiz[st.qi]!;
    const lastQ = st.qi >= plan.quiz.length - 1;
    body = <QuizQuestion key={`${st.s}:${st.a}:${st.qi}`} quiz={q} seed={`s${st.s}:${st.a}:${st.qi}`} pick={st.pick} quran={quran} onPick={(k) => set({ pick: k })} />;
    foot = { label: lastQ ? 'التالي: دورك' : 'السؤال التالي', disabled: st.pick === null, onClick: () => (lastQ ? goStep(st.step + 1) : set({ qi: st.qi + 1, pick: null })) };
  } else {
    body = <Recite key={`${st.s}:${st.a}`} quran={quran} s={st.s} a={st.a} url={url} />;
    foot = { label: lastAyah ? 'أتممت السورة' : pageEnd ? `الصفحة التالية (${page!.page + 1})` : `الآية التالية (${st.a + 1})`, kind: 'gold', onClick: nextAyah };
  }

  return (
    <>
      <nav className="tj-steps" aria-label="خطوات الآية">
        {steps.map((k, i) => (
          <button key={k} type="button" className={`tj-step${i <= st.step ? ' is-on' : ''}`} aria-current={i === st.step ? 'step' : undefined} onClick={() => goStep(i)}>
            <i aria-hidden="true" />
            <span>{STEP_NAME[k]}</span>
          </button>
        ))}
      </nav>
      <div className="tj-main tj-single" data-testid="tajwid-surah-view">{body}</div>
      <div className="tj-foot">
        <Button kind={foot.kind ?? 'primary'} className="tj-next" disabled={foot.disabled} onClick={foot.onClick}>{foot.label}</Button>
      </div>
    </>
  );
}

type Phase =
  | { k: 'idle' }
  | { k: 'loading'; f: number }
  | { k: 'ready' }
  | { k: 'rec' }
  | { k: 'checking' }
  | { k: 'done'; r: CheckResult; mine: string | null }
  | { k: 'error'; msg: string };

const MIC_MSG: Record<string, string> = {
  denied: 'لم يُسمح باستعمال الميكروفون. اسمح به من إعدادات الهاتف ثم حاول مرة أخرى.',
  unavailable: 'تعذّر فتح الميكروفون على هذا الهاتف.',
  'insecure-context': 'تعذّر فتح الميكروفون على هذا الهاتف.',
};

/** «دورك»: record one ayah, check it, show the words and the lines, play mine next to the reciter. */
export function Recite({ quran, s, a, url }: { quran: QuranData; s: number; a: number; url: string | undefined }) {
  const [ph, setPh] = useState<Phase>({ k: 'idle' });
  const take = useRef<Take | null>(null);
  const checker = useRef<Awaited<ReturnType<typeof loadChecker>> | null>(null);
  const mineUrl = useRef<string | null>(null);
  const text = quran.s[s - 1]?.v[a - 1] ?? '';
  const words = ayahWords(text);

  useEffect(() => () => {
    take.current?.cancel();
    if (mineUrl.current) URL.revokeObjectURL(mineUrl.current);
  }, []);

  const load = () => {
    setPh({ k: 'loading', f: 0 });
    loadChecker((f) => setPh({ k: 'loading', f }))
      .then((t) => { checker.current = t; setPh({ k: 'ready' }); })
      .catch(() => setPh({ k: 'error', msg: 'تعذّر تنزيل أداة الفحص. تأكّد من الاتصال بالإنترنت ثم حاول مرة أخرى.' }));
  };
  const record = () => {
    const t = checker.current;
    if (!t) return load();
    let prepared;
    try {
      prepared = prepareMic();
    } catch {
      return setPh({ k: 'error', msg: MIC_MSG.unavailable! });
    }
    setPh({ k: 'rec' });
    startTake(t, s, a, prepared)
      .then((tk) => { take.current = tk; })
      .catch((e: unknown) => setPh({ k: 'error', msg: MIC_MSG[e instanceof MicError ? e.reason : 'unavailable'] ?? MIC_MSG.unavailable! }));
  };
  const finish = () => {
    const tk = take.current;
    if (!tk) return;
    take.current = null;
    setPh({ k: 'checking' });
    tk.stop()
      .then(({ mistakes, positions, audio }) => {
        if (mineUrl.current) URL.revokeObjectURL(mineUrl.current);
        mineUrl.current = audio ? URL.createObjectURL(audio) : null;
        setPh({ k: 'done', r: readCheck(s, a, words.length, mistakes, positions), mine: mineUrl.current });
      })
      .catch(() => setPh({ k: 'error', msg: 'تعذّر الفحص هذه المرة. حاول مرة أخرى.' }));
  };

  const r = ph.k === 'done' ? ph.r : null;
  return (
    <section className="card tj-listen tj-recite" data-testid="tajwid-recite" aria-label="دورك">
      <p className="tj-chip">اقرأ الآية بصوتك</p>
      {r ? <Marked text={text} r={r} /> : <Paper q={quran} s={s} a={a} lit={[]} />}
      <p className="tj-ref">{refLabel(quran, s, a)}</p>

      {ph.k === 'idle' && (
        <>
          <Button kind="primary" icon="play" onClick={load}>ابدأ الفحص</Button>
          <p className="note">أول مرة فقط: تُنزَّل أداة الفحص (نحو {CHECKER_MB} م.ب) ثم تعمل دون إنترنت. صوتك يبقى في هاتفك.</p>
        </>
      )}
      {ph.k === 'loading' && (
        <div role="status">
          <p className="tj-p">جارٍ تنزيل أداة الفحص… {Math.round(ph.f * 100)}%</p>
          <div className="tj-bar" aria-hidden="true"><i style={{ inlineSize: `${Math.round(ph.f * 100)}%` }} /></div>
        </div>
      )}
      {ph.k === 'ready' && <Button kind="primary" icon="play" onClick={record}>ابدأ القراءة</Button>}
      {ph.k === 'rec' && (
        <div role="status" className="tj-rec">
          <span className="tj-mic" aria-hidden="true" />
          <p className="tj-p">أستمع إليك… اقرأ الآية كاملة ثم اضغط «انتهيت».</p>
          <Button kind="gold" onClick={finish}>انتهيت</Button>
        </div>
      )}
      {ph.k === 'checking' && <p className="tj-p" role="status">جارٍ الفحص…</p>}
      {ph.k === 'error' && (
        <>
          <p className="note" role="alert">{ph.msg}</p>
          <Button onClick={() => (checker.current ? setPh({ k: 'ready' }) : load())}>حاول مرة أخرى</Button>
        </>
      )}
      {r && ph.k === 'done' && (
        <div role="status" data-testid="tajwid-result">
          <p className={`tj-verdict${r.kind === 'ok' ? ' is-ok' : ''}`}>{verdict(r, quran, s)}</p>
          {r.lines.length > 0 && (
            <ul className="tj-lines">
              {r.lines.map((l, i) => (
                <li key={i} className={l.hint ? 'is-hint' : ''}><b>{words[l.word - 1] ?? `الكلمة ${l.word}`}</b>: {l.text}</li>
              ))}
            </ul>
          )}
          {r.short && <p className="tj-p">لم تُكمل الآية: أكملها إلى آخرها.</p>}
          <div className="tj-ab">
            <PlayButton url={ph.mine} label="تلاوتي" />
            <PlayButton url={url ?? null} label="القارئ" />
          </div>
          <Button kind="primary" onClick={record}>أعد المحاولة</Button>
        </div>
      )}
      <p className="note tj-honest">{HONEST}</p>
    </section>
  );
}

function verdict(r: CheckResult, q: QuranData, s: number): string {
  if (r.kind === 'ok') return r.lines.length ? 'الكلمات صحيحة. انتبه للتنبيهات أدناه.' : 'أحسنت، قراءتك للكلمات صحيحة.';
  if (r.kind === 'other') return `يبدو أنك قرأت آيةً أخرى (${refLabel(q, s, r.other ?? 0)}).`;
  if (r.kind === 'unclear') return 'لم أستطع متابعة القراءة. اقترب من الهاتف واقرأ بصوتٍ واضح.';
  const n = r.lines.filter((l) => !l.hint).length + (r.short ? 1 : 0);
  return n === 1 ? 'خطأ واحد' : n === 2 ? 'خطآن' : `${n} أخطاء`;
}

/** The ayah with each word marked: right, wrong, missing, a hint, or not yet read. */
function Marked({ text, r }: { text: string; r: CheckResult }) {
  let w = -1;
  return (
    <p className="tj-paper tj-marked" lang="ar" data-testid="tajwid-marked">
      {text.split(' ').map((tok, i) => {
        const isWord = /[\u0621-\u064A\u0671-\u06D3]/.test(tok);
        if (isWord) w += 1;
        const m = isWord ? r.marks[w] : undefined;
        return (
          <span key={i}>
            {i > 0 ? ' ' : ''}
            <span className={m ? `tj-w tj-w-${m}` : undefined} data-mark={m}>{tok}</span>
          </span>
        );
      })}
    </p>
  );
}

function PlayButton({ url, label }: { url: string | null; label: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  useEffect(() => () => audio.current?.pause(), []);
  return (
    <>
      {url && <audio ref={audio} src={url} preload="none" />}
      <button
        type="button"
        className="btn btn-quiet tj-again"
        disabled={!url}
        onClick={() => {
          const a = audio.current;
          if (!a) return;
          a.currentTime = 0;
          void Promise.resolve(a.play()).catch(() => undefined);
        }}
      >
        <Icon name="play" size={22} /><span>{label}</span>
      </button>
    </>
  );
}
