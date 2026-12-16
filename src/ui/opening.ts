// Whether the opening page is still playing over the app (premium look, D-PREM-4). Home waits for it, so its first
// entrance and its ring play as the opening fades into it, not hidden underneath.
import { useSyncExternalStore } from 'react';

let playing = false;
const subs = new Set<() => void>();

/** Called by the opening: true while it plays, false once it starts fading into the app. */
export function setOpeningPlaying(on: boolean): void {
  if (playing === on) return;
  playing = on;
  if (typeof document !== 'undefined') {
    if (on) document.documentElement.dataset.opening = 'play';
    else delete document.documentElement.dataset.opening;
  }
  subs.forEach((f) => f());
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => { subs.delete(f); };
};

/** True once no opening is playing over the app. */
export const useOpeningDone = (): boolean => useSyncExternalStore(subscribe, () => !playing, () => true);
