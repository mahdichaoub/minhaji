// The cards of a lesson (S33): a rule page, a listening item and a «your turn» item.
import { Button } from '../ui';
import type { QuranData } from '../content';
import { Blocks, Inline } from './Blocks';
import { clipUrl } from './audio';
import { pageChip, refLabel } from './logic';
import { Paper } from './Paper';
import { PlayOnce, Player } from './Player';
import type { Course, Lesson, Listen } from './types';

export const REVIEW = 'قيد مراجعة معلّم';
export const FAILED = 'تعذّر فتح الأمثلة الآن. ارجع وافتح الدرس مرة أخرى.';

export function RuleCard({ course, lesson, i }: { course: Course; lesson: Lesson; i: number }) {
  const page = lesson.pages[i]!;
  const last = i === lesson.pages.length - 1;
  return (
    <section className="card tj-page" aria-label={`القاعدة ${i + 1}`}>
      <p className="tj-chip">{pageChip(i + 1, page.h)}</p>
      {i === 0 && <div className="tj-key"><Inline t={lesson.key} /></div>}
      <Blocks blocks={page.blocks} rules={course.rules} />
      {last && lesson.resources.length > 0 && (
        <div className="tj-more">
          <p className="tj-box-h">للاستزادة</p>
          <ul className="tj-list">
            {lesson.resources.map((r, k) => (
              <li key={k}><b>{r.title}</b>{r.note ? <span> · {r.note}</span> : null}</li>
            ))}
          </ul>
        </div>
      )}
      {last && (
        <div className="tj-src">
          <p className="tj-chip tj-chip-review">{REVIEW}</p>
          <p className="note">المصدر: «تعلَّم التجويد» (dartajweed.com)</p>
        </div>
      )}
    </section>
  );
}

function where(item: Listen, q: QuranData | null, failed: boolean) {
  if (failed) return <p className="note" role="alert">{FAILED}</p>;
  if (!q) return <p className="note">جارٍ التحميل…</p>;
  return (
    <>
      <Paper q={q} s={item.s} a={item.a} lit={item.lit} show={item.show} />
      <p className="tj-ref" data-testid="tajwid-ref">{refLabel(q, item.s, item.a)}</p>
    </>
  );
}

export function ListenCard({ course, item, i, quran, failed, active, slow, onSlow, onNavigate }: {
  course: Course;
  item: Listen;
  i: number;
  quran: QuranData | null;
  failed: boolean;
  active: boolean;
  slow: boolean;
  onSlow: (v: boolean) => void;
  onNavigate: (page: string) => void;
}) {
  const url = clipUrl(`${item.s}:${item.a}`);
  const names = (item.rules ?? (item.rule ? [item.rule] : [])).map((id) => course.rules[id]).filter((x): x is string => !!x);
  return (
    <section className="card tj-listen" data-testid="tajwid-listen" aria-label={`مثال ${i + 1}`}>
      <p className="tj-chip">استمع ثلاث مرات</p>
      {item.group && <p className="tj-group">{item.group}</p>}
      {where(item, quran, failed)}
      {/* the ayah is named by the data, so the button works while the Quran loads */}
      <Button icon="quran" onClick={() => onNavigate(`quran:${item.s}:${item.a}`)}>افتح في المصحف</Button>
      {names.length > 0 && <p className="tj-names">{names.map((n) => <span key={n} className="tj-chip tj-chip-rule">{n}</span>)}</p>}
      {item.note && <p className="tj-p"><Inline t={item.note} /></p>}
      {url ? <Player url={url} active={active} slow={slow} onSlow={onSlow} /> : <p className="note">لا يوجد تسجيل صوتي لهذه الآية بعد.</p>}
    </section>
  );
}

export function TurnCard({ item, i, quran, failed, slow, onNavigate }: {
  item: Listen;
  i: number;
  quran: QuranData | null;
  failed: boolean;
  slow: boolean;
  onNavigate: (page: string) => void;
}) {
  const url = clipUrl(`${item.s}:${item.a}`);
  return (
    <section className="card tj-listen" data-testid="tajwid-turn" aria-label={`دورك ${i + 1}`}>
      <p className="tj-chip">اقرأها أنت بصوتٍ مسموع</p>
      {where(item, quran, failed)}
      <Button icon="quran" onClick={() => onNavigate(`quran:${item.s}:${item.a}`)}>افتح في المصحف</Button>
      <p className="tj-p">استمع إلى القارئ، ثم اقرأ مثله بصوتك</p>
      {url && <PlayOnce url={url} slow={slow} />}
    </section>
  );
}
