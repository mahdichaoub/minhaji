// The sheet of one act (S25), v23 sheetHTML (reference 1835–1850): opened from the list, it shows the dhikr, its
// count, the Quran wird's pages and buttons, the virtue, and the act itself: the counter for a counted dhikr, or
// «تمّ بحمد الله», which marks the act and closes the sheet (v23 `data-close`).
import { doneCount, unitDone, type DayMarks, type Unit } from '../../core/today';
import { Button, Counter } from '../../ui';
import { isWird, type WirdQuran } from './quranWird';

export function TaskSheetBody({
  u, marks, quran = null, onTap, onMinus, onReset, onDone, onQuran, onQuranPage,
}: {
  u: Unit;
  marks: DayMarks;
  quran?: WirdQuran | null;
  onTap: (u: Unit) => void;
  onMinus: (u: Unit) => void;
  onReset: (u: Unit) => void;
  /** after «تمّ بحمد الله»: close the sheet */
  onDone: () => void;
  onQuran: (href: string) => void;
  onQuranPage: (pg: number) => void;
}) {
  const done = unitDone(u, marks);
  return (
    <div className="tk-sheet" data-testid="task-sheet">
      {u.parentTitle && <p className="note">{u.parentTitle}</p>}
      {u.text && <p className="text tk-sheet-text">{u.text}</p>}
      {u.parentId && u.sub && <p className="tk-cn">التكرار: <b>{u.sub}</b></p>}
      {quran && isWird(u) && (
        <>
          <p className="tk-cn">
            قرأت اليوم <b className="num">{quran.read}</b> صفحة · هدف ختمتك اليوم <b className="num">{quran.target}</b> صفحة · الختمة <b className="num">{quran.count}</b>/604
          </p>
          <Button kind="quiet" icon="quran" onClick={() => onQuranPage(quran.last)}>{`أكمل القراءة من صفحة ${quran.last} ‹`}</Button>
        </>
      )}
      {u.link && <Button kind="quiet" icon="quran" onClick={() => onQuran(u.link![0])}>{`${u.link[1]} ‹`}</Button>}
      {u.virtue && (
        <p className="tk-fadl-full"><b>الفضل:</b> {u.virtue}{u.source ? <small> ({u.source})</small> : null}</p>
      )}
      {!u.text && !u.virtue && !u.parentId && u.sub && <p>{u.sub}</p>}
      {u.target > 1 ? (
        <div className="tk-sheet-act">
          <Counter
            value={doneCount(u, marks)}
            target={u.target}
            label={u.title}
            doneText="تمّ بحمد الله"
            onTap={() => onTap(u)}
            onMinus={() => onMinus(u)}
            onReset={() => onReset(u)}
          />
          <p className="note">اضغط على الدائرة مع كل ذكر.</p>
        </div>
      ) : (
        <Button
          kind={done ? 'gold' : 'primary'}
          className="tk-sheet-done"
          aria-pressed={done}
          onClick={() => { onTap(u); onDone(); }}
        >
          {done ? '✓ تمّ، بارك الله فيك (اضغط للتراجع)' : 'تمّ بحمد الله'}
        </Button>
      )}
    </div>
  );
}
