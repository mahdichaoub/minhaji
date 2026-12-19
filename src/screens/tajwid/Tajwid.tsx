// «دروس التجويد» (step S32, D-TAJWID-1): the list of 23 lessons in 6 units, and one lesson as a deck: the rule card
// (a note for now: no rule text exists until a qualified teacher checks one) and its Quran examples on the mushaf
// paper with the example words lit. The Quran words come from quran.json at run time (loadQuran), never typed here.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { loadQuran, tajwid, type QuranData } from '../../content';
import { exampleRef, exampleWords, tajwidLessons, type NumberedLesson } from '../../core/tajwid';
import { Button, Deck, Icon, PageShell, useBackLayer } from '../../ui';
import './tajwid.css';

const LESSONS = tajwidLessons(tajwid.units);
const TOTAL = LESSONS.length;
const TITLE = 'دروس التجويد';

/** Keeps the lit words in view inside their scrolling card (a long ayah), moving only the card, never the deck. */
function useLitInView(ref: React.RefObject<HTMLElement | null>, ready: boolean) {
  useLayoutEffect(() => {
    const paper = ref.current;
    const mark = paper?.querySelector('mark');
    const card = paper?.closest('.card');
    if (!ready || !mark || !card) return;
    const fit = () => {
      const c = card.getBoundingClientRect();
      const m = mark.getBoundingClientRect();
      if (m.top < c.top || m.bottom > c.bottom) card.scrollTop += m.top - c.top - 24;
    };
    fit();
    void document.fonts?.ready.then(fit);
  }, [ref, ready]);
}

function ExampleCard({ lesson, i, q, failed, onNavigate }: {
  lesson: NumberedLesson;
  i: number;
  q: QuranData | null;
  failed: boolean;
  onNavigate: (page: string) => void;
}) {
  const ex = lesson.ex[i]!;
  const words = q ? exampleWords(q, ex) : null;
  const paper = useRef<HTMLParagraphElement>(null);
  useLitInView(paper, !!words?.ok);
  return (
    <section className="card tj-ex" data-testid="tajwid-example" aria-label={`مثال ${i + 1}`}>
      <h2 className="title">مثال {i + 1}</h2>
      {failed ? (
        <p className="note" role="alert">تعذّر فتح الأمثلة الآن. ارجع وافتح الدرس مرة أخرى.</p>
      ) : !q ? (
        <p className="note">جارٍ التحميل…</p>
      ) : words && words.ok ? (
        <>
          <p ref={paper} className="tj-paper" lang="ar" data-testid="tajwid-paper">
            {words.before}{words.before ? ' ' : ''}<mark>{words.lit}</mark>{words.after ? ' ' : ''}{words.after}
          </p>
          <p className="tj-ref" data-testid="tajwid-ref">{exampleRef(q, ex)}</p>
          <p className="mute small">مثال قيد المراجعة</p>
        </>
      ) : (
        <p className="note">تعذّر عرض هذا المثال.</p>
      )}
      {/* the ayah is named by the data, so the button works while the Quran loads */}
      <Button icon="quran" onClick={() => onNavigate(`quran:${ex.s}:${ex.a}`)}>افتح في المصحف</Button>
    </section>
  );
}

function RuleCard({ lesson }: { lesson: NumberedLesson }) {
  return (
    <section className="card" data-testid="tajwid-rule" aria-labelledby="tj-rule-h">
      <h2 id="tj-rule-h" className="title">القاعدة</h2>
      {lesson.rule ? (
        <>
          <p className="tj-rule">{lesson.rule}</p>
          {lesson.source && <p className="mute small">{lesson.source}</p>}
        </>
      ) : (
        <p className="note">نصّ القاعدة يُضاف بعد مراجعته من معلّم تجويد مؤهَّل.</p>
      )}
    </section>
  );
}

export function Tajwid({ onNavigate, onBack }: { onNavigate: (page: string) => void; onBack: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [quran, setQuran] = useState<QuranData | null>(null);
  const [failed, setFailed] = useState(false);
  const lesson = LESSONS.find((l) => l.id === open) ?? null;

  useBackLayer(true, onBack);
  // lesson → list, then list → Library (R14)
  useBackLayer(!!lesson, () => setOpen(null));

  // the Quran loads only when a lesson with examples opens
  const needsQuran = !!lesson && lesson.ex.length > 0;
  useEffect(() => {
    if (!needsQuran || quran) return;
    let live = true;
    setFailed(false);
    loadQuran().then((d) => { if (live) setQuran(d); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [needsQuran, quran]);

  return (
    <PageShell title={lesson ? lesson.nm : TITLE} page="tajwid" onNavigate={onNavigate}>
      <div className="tj" data-testid="tajwid">
        {lesson ? (
          <>
            <div className="tj-head">
              <p className="tj-unit">الوحدة: {lesson.unit.nm}</p>
              <p className="mute small">الدرس {lesson.n} من {TOTAL}</p>
            </div>
            <Deck
              key={lesson.id}
              label={lesson.nm}
              cards={[
                <RuleCard key="rule" lesson={lesson} />,
                ...lesson.ex.map((_, i) => (
                  <ExampleCard key={i} lesson={lesson} i={i} q={quran} failed={failed} onNavigate={onNavigate} />
                )),
              ]}
            />
          </>
        ) : (
          <div className="tj-index" data-testid="tajwid-index">
            <p className="tj-riwaya">رواية {tajwid.riwaya} · {TOTAL} درساً</p>
            <p className="mute small">الدروس قيد المراجعة من معلّم تجويد مؤهَّل.</p>
            {tajwid.units.map((u) => (
              <section key={u.id} className="tj-unitbox" aria-labelledby={`tj-u-${u.id}`}>
                <h2 id={`tj-u-${u.id}`} className="tj-uh">{u.nm}</h2>
                <ul className="tj-list">
                  {LESSONS.filter((l) => l.unit.id === u.id).map((l) => (
                    <li key={l.id}>
                      <button type="button" className="tj-row" data-testid="tajwid-row" data-lesson={l.id} aria-label={l.nm} onClick={() => setOpen(l.id)}>
                        <span className="tj-num" data-testid="tajwid-num">{l.n}</span>
                        <span className="tj-nm">{l.nm}</span>
                        <Icon name="next" size={20} />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}
