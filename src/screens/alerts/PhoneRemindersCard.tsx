// «التنبيهات على الهاتف» (S14), on «برنامجي» › «الصلاة والتنبيهات», only inside the Android app: says whether the
// phone will show the reminders at their exact minute, and opens the phone's setting when it will not.
import { useEffect, useState } from 'react';
import { fixReminders, reminderState, type ReminderState } from '../../native/reminders';
import { Button } from '../../ui';

const SAYS: Record<Exclude<ReminderState, 'no-app'>, string> = {
  on: 'تصلك التنبيهات على الهاتف في دقيقتها، ولو كان التطبيق مغلقاً.',
  late: 'تصلك التنبيهات والتطبيق مغلق، وقد يؤخّرها الهاتف دقائق. اسمح بالتنبيه في وقته الدقيق.',
  off: 'التنبيهات متوقفة لهذا التطبيق. فعّلها، وإن لم تظهر لك نافذة فافتح إعدادات التطبيق في الهاتف.',
};
const ACT: Partial<Record<ReminderState, string>> = { late: 'اسمح بالتنبيه في وقته', off: 'فعّل التنبيهات' };

export function PhoneRemindersCard() {
  const [state, setState] = useState<ReminderState | null>(null);
  useEffect(() => {
    let live = true;
    const read = () => { reminderState().then((s) => { if (live) setState(s); }).catch(() => {}); };
    const onShow = () => { if (document.visibilityState === 'visible') read(); };
    read();
    document.addEventListener('visibilitychange', onShow);
    return () => { live = false; document.removeEventListener('visibilitychange', onShow); };
  }, []);
  const act = state ? ACT[state] : undefined;
  return (
    <section className="card pg-card" data-testid="pg-phone" aria-labelledby="pg-phone-h">
      <h2 id="pg-phone-h" className="title">التنبيهات على الهاتف</h2>
      <p className="note" data-testid="pg-phone-state">{state && state !== 'no-app' ? SAYS[state] : '…'}</p>
      <p className="note">عند كل أذان، وعند ذكرك في وقته، وقبل خروج وقت الصلاة بنصف ساعة، وليلة الجمعة وأيام الصيام.</p>
      {act && state && (
        <Button kind="primary" onClick={() => { fixReminders(state).then(() => reminderState()).then(setState).catch(() => {}); }}>{act}</Button>
      )}
    </section>
  );
}
