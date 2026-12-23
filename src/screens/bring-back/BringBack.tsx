// D-BRING-1 (Mahdi, 23 Dec 2026): the first question on a phone with nothing saved. After a reinstall the ticks and the
// Quran place come back from a backup file: the phone's own (Documents/Manhaji) or one kept in Google Drive, both in the
// phone's file picker. The file's date and days show before anything is saved. «ابدأ من جديد» writes nothing.
import { useRef, useState, type ChangeEvent } from 'react';
import { BACKUP_TYPES, readPicked, restoreRecords, UNDO_KEY, type Records } from '../../storage/backup';
import type { Store } from '../../storage/store';
import { Button, Sheet } from '../../ui';
import './bring-back.css';

export function BringBack({ open, store, onClose, onReload = () => window.location.reload(), now = () => new Date() }: {
  open: boolean;
  store: Store;
  onClose: () => void;
  /** After the records are back the app starts again on them. */
  onReload?: () => void;
  now?: () => Date;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [found, setFound] = useState<{ at: string; days: number; records: Records } | null>(null);
  const [msg, setMsg] = useState('');

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setMsg('');
    void readPicked(f).then((r) => {
      setFound(r.ok ? r : null);
      if (!r.ok) setMsg(r.why);
    });
  };
  const apply = () => {
    if (!found) return;
    const r = restoreRecords(store, found.records, now());
    if (!r.ok) { setMsg('تعذّر الحفظ على هذا الهاتف. تأكّد من مساحة الهاتف ثم أعد المحاولة.'); return; }
    store.remove(UNDO_KEY); // there was nothing before: an undo would only erase it all again
    onReload();
  };
  const choose = () => file.current?.click();

  return (
    <Sheet open={open} title="هل لديك نسخة من بياناتك؟" onClose={onClose}>
      <div className="bring-back" data-testid="bring-back">
        {found ? (
          <>
            <p data-testid="bring-found">
              وجدنا نسختك{found.at && <> من يوم <bdi className="num">{found.at}</bdi></>}، وفيها أيام مسجّلة: <span className="num">{found.days}</span>
            </p>
            <Button kind="primary" onClick={apply}>استرجع</Button>
            <Button onClick={choose}>اختر ملفاً آخر</Button>
          </>
        ) : (
          <>
            <p>إن كان منهاجي على هاتفك من قبل، فاسترجع أعمالك وموضع قراءتك.</p>
            <p className="note">افتح مجلد Documents ثم Manhaji واختر أحدث ملف، أو اختر نسختك من Google Drive إن حفظتها هناك.</p>
            <Button kind="primary" onClick={choose}>استرجع بياناتي</Button>
            <Button onClick={onClose}>ابدأ من جديد</Button>
          </>
        )}
        {msg && <p className="bring-msg" role="alert">{msg}</p>}
        <input ref={file} type="file" accept={BACKUP_TYPES} hidden data-testid="bring-file" onChange={pick} />
      </div>
    </Sheet>
  );
}
