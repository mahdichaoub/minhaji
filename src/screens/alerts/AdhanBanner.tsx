// D-EASY-2: a calm saffron line on Home when a prayer's bell is on but the phone may stop its adhan. It says the one
// thing that matters most, «أصلحها» opens the phone's card in the settings, and «لاحقاً» hides it for 3 days, or until
// an adhan is missed or blocked. It asks the phone for nothing and never covers Home (D-HOME-CLEAN-1).
import { useEffect, useState } from 'react';
import { adhanTrouble, showBanner, troubleAt, type AdhanSetting, type AdhanTrouble } from '../../core/adhan';
import { loadAsk, saveAsk } from '../../storage/ask';
import type { Store } from '../../storage/store';
import { Icon } from '../../ui';
import { usePhoneSwitches } from './PhoneRemindersCard';
import './alerts.css';

const SAYS: Record<AdhanTrouble, string> = {
  off: 'التنبيهات متوقفة لمنهاجي في هاتفك.',
  lock: 'هاتفك لا يسمح بالأذان على شاشة القفل.',
  battery: 'توفير البطارية في هاتفك قد يوقفه.',
};

export function AdhanBanner({ store, rem, onFix, now = Date.now }: { store: Store; rem: AdhanSetting; onFix: () => void; now?: () => number }) {
  const [, adhan] = usePhoneSwitches();
  const [later, setLater] = useState(() => loadAsk(store).later);
  const what = adhan && rem.adhan ? adhanTrouble(adhan) : null;
  const bad = adhan ? troubleAt(adhan, now()) : 0;
  const back = later !== undefined && bad > later;
  // the phone forgets a miss once a new plan is set, so «لاحقاً» is taken back as soon as the miss is seen
  useEffect(() => {
    if (!back) return;
    const { later: _, ...rest } = loadAsk(store);
    saveAsk(store, rest);
    setLater(undefined);
  }, [back, store]);
  if (!what || !showBanner(later, bad, now())) return null;
  return (
    <section className="ad-banner" data-testid="adhan-banner" data-why={what} aria-labelledby="ad-banner-h">
      <span className="ad-banner-i" aria-hidden="true"><Icon name="bell" size={22} /></span>
      <div className="ad-banner-t">
        <h2 id="ad-banner-h">قد لا يصلك الأذان</h2>
        <p>{SAYS[what]}</p>
      </div>
      <div className="ad-banner-b">
        <button type="button" className="ad-fix" onClick={onFix}>أصلحها</button>
        <button type="button" onClick={() => { const at = now(); saveAsk(store, { ...loadAsk(store), later: at }); setLater(at); }}>لاحقاً</button>
      </div>
    </section>
  );
}
