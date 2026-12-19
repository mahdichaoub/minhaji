// One quiz question (S33): the phrase on a small paper when it is mapped, the question text, four options in a fixed
// shuffled order, and after one tap the right one (✓, green edge) and a wrong pick (✗, red edge) with the source's «why».
import type { QuranData } from '../content';
import { digitsLatin, shuffleOrder } from './logic';
import { Inline } from './Blocks';
import { Paper } from './Paper';
import type { Quiz } from './types';

export function QuizQuestion({ quiz, seed, pick, onPick, quran, label }: {
  quiz: Quiz;
  /** the question id, for the fixed option order */
  seed: string;
  /** the option the user picked (its place in the source's list), or null */
  pick: number | null;
  onPick: (option: number) => void;
  quran: QuranData | null;
  /** a small line above the question (practice: the lesson it came from) */
  label?: string;
}) {
  const order = shuffleOrder(seed, quiz.options.length);
  return (
    <section className="card tj-q" data-testid="tajwid-question" aria-label="سؤال">
      {label && <p className="tj-qlabel">{label}</p>}
      {quran && quiz.s !== undefined && quiz.a !== undefined && quiz.w && (
        <Paper q={quran} s={quiz.s} a={quiz.a} lit={[quiz.w]} show={quiz.w} small />
      )}
      <p className="tj-qtext">{digitsLatin(quiz.q)}</p>
      <div className="tj-opts" role="group" aria-label="الخيارات">
        {order.map((k) => {
          const right = k === quiz.answer;
          const mine = pick === k;
          const state = pick === null ? '' : right ? ' is-right' : mine ? ' is-wrong' : '';
          return (
            <button key={k} type="button" className={`tj-opt${state}`} data-testid="tajwid-option" disabled={pick !== null} onClick={() => onPick(k)}>
              {pick !== null && right && <span className="tj-mk" role="img" aria-label="الإجابة الصحيحة">✓</span>}
              {pick !== null && !right && mine && <span className="tj-mk" role="img" aria-label="إجابتك خاطئة">✗</span>}
              <span>{digitsLatin(quiz.options[k]!)}</span>
            </button>
          );
        })}
      </div>
      {pick !== null && (
        <div className="tj-whybox" role="status">
          <p className="tj-box-h">{pick === quiz.answer ? 'أحسنت' : 'الجواب الصحيح'}</p>
          <p className="tj-p"><Inline t={quiz.why} /></p>
        </div>
      )}
    </section>
  );
}
