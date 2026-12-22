// D-EASY-3: «ليصلك الأذان في وقته», a short sheet that says why before Android's own notification question. It opens
// once, on Home, after the location question, and only while Android has no answer yet. Before it, Android's question
// came by itself 1.5 s after the first opening, over the location question.
import { useEffect, useState } from 'react';
import { askNotifications, canAskNotifications, isPhoneApp } from '../../native/reminders';
import { loadAsk, saveAsk } from '../../storage/ask';
import type { Store } from '../../storage/store';
import { Button, Sheet } from '../../ui';
import './alerts.css';

/** `ready`: Home is on show and no other question is open. `settled`: nothing more to ask, so the banner may speak. */
export function useNotifyAsk(store: Store, ready: boolean) {
  const [step, setStep] = useState<'wait' | 'open' | 'settled'>(() => (!isPhoneApp() || loadAsk(store).notify ? 'settled' : 'wait'));
  useEffect(() => {
    if (step !== 'wait' || !ready) return;
    let live = true;
    canAskNotifications().catch(() => false).then((can) => { if (live) setStep(can ? 'open' : 'settled'); });
    return () => { live = false; };
  }, [step, ready]);
  const done = (allowed: boolean) => {
    // a no is respected: the banner waits its 3 days too
    saveAsk(store, { ...loadAsk(store), notify: true, ...(allowed ? {} : { later: Date.now() }) });
    setStep('settled');
  };
  return {
    open: step === 'open',
    settled: step === 'settled',
    allow: () => { askNotifications().catch(() => false).then(done); },
    later: () => done(false),
  };
}

export function NotifyAsk({ open, onAllow, onLater }: { open: boolean; onAllow: () => void; onLater: () => void }) {
  return (
    <Sheet open={open} title="ليصلك الأذان في وقته" onClose={onLater}>
      <div className="notify-ask" data-testid="notify-ask">
        <p>يؤذّن منهاجي في هاتفك عند كل صلاة، ويذكّرك بأذكارك في وقتها، ولو كان التطبيق مغلقاً.</p>
        <p className="note">سيسألك هاتفك الآن، فاختر «سماح». وتختار ما يصلك من الإعدادات متى شئت.</p>
        <Button kind="primary" onClick={onAllow}>فعّل الأذان والتنبيهات</Button>
        <Button onClick={onLater}>لاحقاً</Button>
      </div>
    </Sheet>
  );
}
