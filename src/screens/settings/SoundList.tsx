// A list of sounds (D-EASY-6): a tap on a name chooses it, the round button plays it so it can be heard first. One sound
// plays at a time; leaving the page stops it.
import { useEffect, useId, useState } from 'react';
import { onSoundEnded, stopSound } from '../../native/adhan';
import { Icon, IconButton } from '../../ui';

export interface Sound<T extends string> { id: T; name: string; small?: string }

export function SoundList<T extends string>({ name, items, value, onPick, play, id }: {
  name: string; items: readonly Sound<T>[]; value: T; onPick: (v: T) => void;
  /** Plays one sound on the phone; without it (a browser) there are no play buttons. */
  play?: ((v: T) => Promise<void>) | undefined;
  id?: string;
}) {
  const h = useId();
  const [playing, setPlaying] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const off = onSoundEnded((s) => setPlaying((p) => (p === s ? null : p)));
    return () => { off(); stopSound().catch(() => { /* an older app without the link */ }); };
  }, []);
  const toggle = (v: T) => {
    setFailed(false);
    if (playing === v) { setPlaying(null); stopSound().catch(() => {}); return; }
    play?.(v).then(() => setPlaying(v), () => { setPlaying(null); setFailed(true); });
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
            {play && <IconButton icon={playing === x.id ? 'pause' : 'play'} label={`${playing === x.id ? 'أوقف' : 'اسمع'} ${x.name}`} onClick={() => toggle(x.id)} />}
          </div>
        ))}
      </div>
      {failed && <p className="note" role="alert">لم يعمل الصوت الآن. تأكّد من صوت هاتفك ثم أعد المحاولة.</p>}
    </div>
  );
}
