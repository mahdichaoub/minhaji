// v23's short message after a tap (`celebrate`, reference/v23/index.html 1866, toast CSS 825): a dark green bar
// slides up near the bottom with one line, the phone buzzes [20, 40, 60], and it goes away after 3.5 seconds.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

const buzz = (ms: number[]) => { try { navigator.vibrate?.(ms); } catch { /* no vibration */ } };

/** Returns the message bar to put in the page and the function that shows a message in it. */
/** `vibrate: false` for a page that buzzes on its own (the tasbih keeps its own switch). */
export function useCelebrate({ vibrate = true }: { vibrate?: boolean } = {}): [ReactNode, (msg: string) => void] {
  const [msg, setMsg] = useState<{ text: string; n: number } | null>(null);
  const [on, setOn] = useState(false);
  const n = useRef(0);
  const show = useCallback((text: string) => {
    n.current += 1;
    setMsg({ text, n: n.current });
    setOn(true);
    if (vibrate) buzz([20, 40, 60]);
  }, [vibrate]);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setOn(false), 3500);
    return () => clearTimeout(t);
  }, [msg]);
  const node = (
    <div className={`cel-toast${on ? ' on' : ''}`} role="status" aria-live="polite" data-testid="celebrate">
      {msg && <p>{msg.text}</p>}
    </div>
  );
  return [node, show];
}
