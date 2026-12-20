// The recitation player of a listen card (S33): play / pause, repeat ×3, slower ×0.75, a row of static bars lit by the
// play progress. It reacts only to the <audio> element's own events (no timer, R18); nothing moves with reduced motion.
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../ui';
import { manifest } from './audio';

const BARS = 28;
const REPEATS = 3;

export function Player({ url, active, slow, onSlow }: { url: string; active: boolean; slow: boolean; onSlow: (v: boolean) => void }) {
  const audio = useRef<HTMLAudioElement>(null);
  const left = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [ended, setEnded] = useState(0);
  const [progress, setProgress] = useState(0);

  const start = () => {
    const a = audio.current;
    if (!a) return;
    left.current -= 1;
    a.playbackRate = slow ? 0.75 : 1;
    a.currentTime = 0;
    setPlaying(true);
    void Promise.resolve(a.play()).catch(() => setPlaying(false));
  };
  const stop = () => {
    audio.current?.pause();
    left.current = 0;
    setPlaying(false);
  };
  const toggle = () => {
    if (playing) return stop();
    left.current = repeat ? REPEATS : 1;
    setEnded(0);
    setProgress(0);
    start();
  };
  // a card that is not on show is silent
  useEffect(() => {
    if (!active && playing) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
  useEffect(() => () => audio.current?.pause(), []);

  const onEnded = () => {
    setEnded((n) => n + 1);
    setProgress(1);
    if (left.current > 0) start();
    else setPlaying(false);
  };
  const lit = Math.round(progress * BARS);
  return (
    <div className="tj-player">
      <audio
        ref={audio}
        src={url}
        preload="none"
        onEnded={onEnded}
        onPause={() => { if (!audio.current?.ended) setPlaying(false); }}
        onTimeUpdate={() => {
          const a = audio.current;
          if (a && a.duration > 0) setProgress(a.currentTime / a.duration);
        }}
      />
      <div className="tj-bars" aria-hidden="true">
        {Array.from({ length: BARS }, (_, i) => <i key={i} className={i < lit ? 'on' : ''} />)}
      </div>
      <div className="tj-ctl">
        <button type="button" className="tj-tog" aria-label="كرّر ثلاث مرات" aria-pressed={repeat} onClick={() => setRepeat(!repeat)}>↻ ×3</button>
        <div className="tj-playcol">
          <button type="button" className="tj-play" aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'} onClick={toggle}>
            <Icon name={playing ? 'pause' : 'play'} size={26} />
          </button>
          <span className="tj-dots" aria-hidden="true">{Array.from({ length: REPEATS }, (_, i) => <i key={i} className={repeat && i < ended ? 'on' : ''} />)}</span>
        </div>
        <button type="button" className="tj-tog" aria-label="أبطأ" aria-pressed={slow} onClick={() => { onSlow(!slow); if (audio.current) audio.current.playbackRate = slow ? 1 : 0.75; }}>×0.75</button>
      </div>
      <p className="tj-credit">التلاوة: {manifest.reciter} · {manifest.riwaya}</p>
    </div>
  );
}

/** «استمع مرة أخرى»: one play at the chosen speed (the Your turn step). */
export function PlayOnce({ url, slow }: { url: string; slow: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  useEffect(() => () => audio.current?.pause(), []);
  return (
    <>
      <audio ref={audio} src={url} preload="none" />
      <button
        type="button"
        className="btn btn-quiet tj-again"
        onClick={() => {
          const a = audio.current;
          if (!a) return;
          a.playbackRate = slow ? 0.75 : 1;
          a.currentTime = 0;
          void Promise.resolve(a.play()).catch(() => undefined);
        }}
      >
        <Icon name="play" size={22} /><span>استمع مرة أخرى</span>
      </button>
    </>
  );
}
