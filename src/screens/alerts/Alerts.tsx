// The alerts (S12), kept from v23 (reference/v23/index.html 1621 «alHTML», 2192 the bell): a list of alerts, each
// with «سجّلها الآن» when a prayer is not logged yet; a bell with how many need you, which opens them all in a sheet;
// and a card that shows the most urgent one on Home and in «تقدّمي».
import { useState } from 'react';
import { alertWords } from '../../content';
import { needsYou, type Alert } from '../../core/alerts';
import { Button, Icon, Sheet } from '../../ui';
import './alerts.css';

function AlertRow({ alert, onGo }: { alert: Alert; onGo: (page: string) => void }) {
  return (
    <div className={`al al-${alert.level}`} role={alert.level === 'd' ? 'alert' : 'status'} data-testid="alert">
      <p>{alert.text}</p>
      {alert.go && <Button onClick={() => onGo(`today:${alert.go}`)}>{alertWords.log_now}</Button>}
    </div>
  );
}

/** Every alert, or the bell's empty line. */
export function AlertList({ alerts, onGo }: { alerts: readonly Alert[]; onGo: (page: string) => void }) {
  if (!alerts.length) return <p className="al-none">{alertWords.none}</p>;
  return <div className="al-list">{alerts.map((a, i) => <AlertRow key={i} alert={a} onGo={onGo} />)}</div>;
}

/** The bell: how many alerts need you; a tap opens them all. */
export function AlertBell({ alerts, onGo }: { alerts: readonly Alert[]; onGo: (page: string) => void }) {
  const [open, setOpen] = useState(false);
  const n = needsYou(alerts).length;
  const go = (page: string) => { setOpen(false); onGo(page); };
  return (
    <>
      <button type="button" className="al-bell" data-testid="alert-bell" onClick={() => setOpen(true)}
        aria-label={n ? `${alertWords.title}: ${n}` : alertWords.title}>
        <Icon name="bell" />
        {n > 0 && <span className="al-count num" aria-hidden="true">{n}</span>}
      </button>
      <Sheet open={open} title={alertWords.title} onClose={() => setOpen(false)}>
        <AlertList alerts={alerts} onGo={go} />
      </Sheet>
    </>
  );
}

/** A card with the most urgent alert, and a button to see them all when there are more. */
export function AlertCard({ alerts, onGo }: { alerts: readonly Alert[]; onGo: (page: string) => void }) {
  const [open, setOpen] = useState(false);
  const list = needsYou(alerts);
  const first = list[0] ?? alerts[0];
  const go = (page: string) => { setOpen(false); onGo(page); };
  return (
    <section className="card al-card" data-testid="alert-card" aria-labelledby="al-card-h">
      <h2 id="al-card-h" className="title">{alertWords.title}</h2>
      {first ? <AlertRow alert={first} onGo={onGo} /> : <p className="al-none">{alertWords.none}</p>}
      {list.length > 1 && (
        <Button className="al-all" onClick={() => setOpen(true)}>{`${alertWords.title} (${list.length})`}</Button>
      )}
      <Sheet open={open} title={alertWords.title} onClose={() => setOpen(false)}>
        <AlertList alerts={alerts} onGo={go} />
      </Sheet>
    </section>
  );
}
