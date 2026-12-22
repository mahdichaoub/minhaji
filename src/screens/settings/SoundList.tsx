// A list of sounds (D-EASY-6): a tap on a name chooses it, the round button plays it so it can be heard first. One sound
// plays at a time; leaving the page stops it.
import { useEffect, useId, useRef, useState } from 'react';
import { onSoundEnded, stopSound } from '../../native/adhan';
import { Icon, IconButton } from '../../ui';

export interface Sound<T extends string> { id: T; name: string; small?: string }

export function SoundList<T extends string>({ name, items, value, onPick, play, id }: {
  name: string; items: readonly Sound<T>[]; /** null: not known yet. */ value: T | null; onPick: (v: T) => void;
  /** Plays one sound on the phone; without it (a browser) there are no play buttons. A number: it ends by itself after so many ms. */
  play?: ((v: T) => Promise<number | void>) | undefined;
  id?: string;
}) {
  const h = useId();
  const [playing, setPlaying] = useState<string | null>(null);
  const on = useRef<string | null>(null);
  on.current = playing;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const off = onSoundEnded((s) => setPlaying((p) => (p === s ? null : p)));
    return () => {
      off();
      clearTimeout(timer.current);
      if (on.current) stopSound().catch(() => { /* an older app without the link */ });
    };
  }, []);
  const toggle = (v: T) => {
    setFailed(false);
    clearTimeout(timer.current);
    if (playing === v) { setPlaying(null); stopSound().catch(() => {}); return; }
    play?.(v).then((ms) => { setPlaying(v); if (ms) timer.current = setTimeout(() => setPlaying(null), ms); }, () => { setPlaying(null); setFailed(true); });
  };
  return (
    <div className="st-choice" role="group" aria-labelledby={h} data-testid={id}>
      <span className="st-text"><b id={h}>{name}</b></span>
      <div className="st-sounds">
        {items.map((x) => (
          <div key={x.id} className="st-sound">
            <button type="button" className="st-row" aria-pressed={x.id === value} aria-label={x.name} onClick={() => onPick(x.id)}>
              <i className="st-dot" aria-hidden="true">{x.id === value && <Icon name="check" size={16} />}</i>
              <span className="st-text"><b>{x.name}</b>{x.small && <small>{x.small}</small>}</span>
            </button>
            {play && <IconButton icon={playing === x.id ? 'pause' : 'play'} label={`${playing === x.id ? 'أوقف' : x.id === 'vibrate' ? 'جرّب' : 'اسمع'} ${x.name}`} onClick={() => toggle(x.id)} />}
          </div>
        ))}
      </div>
      {failed && <p className="note" role="alert">لم يعمل الآن. تأكّد من صوت هاتفك ثم أعد المحاولة.</p>}
    </div>
  );
}
