// «نسختك الاحتياطية» (step S15), in «الإعدادات» › «النسخة الاحتياطية» (D-SET-2; v23 kept it in its settings too)
// (reference/v23/index.html 1931–1933): save every record in one file, restore from a file (this app's or v23's)
// after showing its date and days, and undo the last restore once.
import { useRef, useState, type ChangeEvent } from 'react';
import { isPhoneApp } from '../../native/reminders';
import { sendBackupFile } from '../../native/backup-file';
import {
  BACKUP_TYPES, backupName, backupText, makeBackup, readPicked, restoreRecords, undoAt, undoRestore, type Records,
} from '../../storage/backup';
import type { Store } from '../../storage/store';
import { Button } from '../../ui';

interface Pending { kind: 'manhaji' | 'v23'; at: string; days: number; records: Records }

export function BackupCard({
  store,
  now = () => new Date(),
  onReload = () => window.location.reload(),
}: {
  store: Store;
  now?: () => Date;
  /** After a restore or an undo the app starts again on the new data. */
  onReload?: () => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const undo = undoAt(store);
  const where = isPhoneApp() ? 'على هذا الهاتف' : 'في هذا المتصفح';

  const save = () => {
    setBusy(true);
    setMsg('');
    const t = now();
    sendBackupFile(backupName(t), backupText(makeBackup(store, t)))
      .then((r) => setMsg(r === 'sent' ? 'حُفظت النسخة الاحتياطية.' : r === 'failed' ? 'تعذّر حفظ الملف هنا.' : ''))
      .finally(() => setBusy(false));
  };

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setMsg('');
    void readPicked(f).then((r) => {
      setPending(r.ok ? { kind: r.kind, at: r.at, days: r.days, records: r.records } : null);
      if (!r.ok) setMsg(r.why);
    });
  };

  const apply = () => {
    if (!pending) return;
    const r = restoreRecords(store, pending.records, now());
    if (!r.ok) { setMsg(`تعذّر الحفظ ${where}، وبقيت بياناتك كما كانت.`); return; }
    setPending(null);
    setMsg('استُرجعت بياناتك.');
    onReload();
  };

  const back = () => {
    const r = undoRestore(store);
    if (!r.ok) { setMsg(`تعذّر الحفظ ${where}.`); return; }
    setMsg('عادت بياناتك كما كانت قبل الاسترجاع.');
    onReload();
  };

  return (
    <section className="card pg-card" data-testid="pg-backup" aria-labelledby="pg-backup-h">
      <h2 id="pg-backup-h" className="title">نسختك الاحتياطية</h2>
      {pending ? (
        <div className="pg-backup-ask" role="alert" data-testid="pg-backup-ask">
          <p className="note">
            <b>سيستبدل هذا بياناتك الحالية</b> بنسخة {pending.kind === 'v23' ? 'من منهاجي القديم' : ''}
            {pending.at ? ` يوم ${pending.at}` : ''} (أيام مسجّلة: <span className="num">{pending.days}</span>).
          </p>
          <div className="pg-act">
            <Button kind="primary" onClick={apply}>استرجع</Button>
            <Button onClick={() => setPending(null)}>إلغاء</Button>
          </div>
        </div>
      ) : (
        <>
          <p className="note">بياناتك محفوظة {where} فقط. احفظ نسخة في ملف من حين لآخر، لتسترجعها إن غيّرت هاتفك.</p>
          <div className="pg-act">
            <Button kind="primary" disabled={busy} onClick={save}>احفظ نسخة في ملف</Button>
            <Button onClick={() => file.current?.click()}>استرجع من ملف</Button>
          </div>
          {isPhoneApp() && (
            <p className="note" data-testid="pg-backup-auto">ويحفظ التطبيق نسخة بنفسه كلما خرجت منه بعد تغيير، في مجلد Documents/Manhaji على هاتفك، تبقى حتى لو حذفت التطبيق.</p>
          )}
          <p className="note">يُقرأ هنا أيضاً ملف النسخة من منهاجي القديم.</p>
          {undo && (
            <div className="pg-act">
              <Button onClick={back}>تراجع عن آخر استرجاع</Button>
            </div>
          )}
        </>
      )}
      <input ref={file} type="file" accept={BACKUP_TYPES} hidden data-testid="pg-backup-file" onChange={pick} />
      {msg && <p className="note" role="status" data-testid="pg-backup-msg">{msg}</p>}
    </section>
  );
}
