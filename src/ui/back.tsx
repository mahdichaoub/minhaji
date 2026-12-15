// Back button (R14): the top open view (sheet, menu, full-screen view) closes first, and back never
// quits the app by surprise. Android's own back button is wired to handleBack() in S13; in a browser
// each open layer adds one history entry, so the browser's back does the same.
import { createContext, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';

type Closer = () => void;

export interface BackStack {
  /** Adds an open layer. Returns a function that removes it again (when it closed by itself). */
  push(close: Closer): () => void;
  /** Closes the top layer. Returns false when nothing was open (the caller decides: Home, or ask before quitting). */
  handleBack(): boolean;
  size(): number;
  /** Called after each change in the number of layers. */
  onChange?: (size: number, closedByBack: boolean) => void;
}

export function createBackStack(): BackStack {
  const layers: { close: Closer }[] = [];
  const stack: BackStack = {
    push(close) {
      const layer = { close };
      layers.push(layer);
      stack.onChange?.(layers.length, false);
      return () => {
        const i = layers.indexOf(layer);
        if (i >= 0) {
          layers.splice(i, 1);
          stack.onChange?.(layers.length, false);
        }
      };
    },
    handleBack() {
      const top = layers.pop();
      if (!top) return false;
      stack.onChange?.(layers.length, true);
      top.close();
      return true;
    },
    size: () => layers.length,
  };
  return stack;
}

const BackContext = createContext<BackStack | null>(null);

/** One back stack for the app. With `browserHistory`, the browser's back button closes the top layer. */
export function BackProvider({ children, browserHistory = true }: { children: ReactNode; browserHistory?: boolean }) {
  const stack = useMemo(createBackStack, []);
  const entries = useRef(0);
  const ignorePops = useRef(0);

  useEffect(() => {
    if (!browserHistory || typeof window === 'undefined') return;
    // A page that opens another page closes its layer and opens the next one in the same render.
    // Syncing history once, after that render, keeps one entry instead of a back() and a push racing
    // each other (S17: a stray back took the user Home after the second page hop).
    let queued = false;
    const sync = () => {
      queued = false;
      const size = stack.size();
      while (entries.current < size) {
        window.history.pushState({ manhajiLayer: entries.current + 1 }, '');
        entries.current++;
      }
      while (entries.current > size) {
        // closed from the screen (✕, scrim, a choice): take its history entry away too
        entries.current--;
        ignorePops.current++;
        window.history.back();
      }
    };
    stack.onChange = (_size, closedByBack) => {
      if (closedByBack) {
        entries.current = Math.max(0, entries.current - 1);
        return;
      }
      if (!queued) {
        queued = true;
        queueMicrotask(sync);
      }
    };
    const onPop = () => {
      if (ignorePops.current > 0) {
        ignorePops.current--;
        return;
      }
      stack.handleBack();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      stack.onChange = undefined;
    };
  }, [stack, browserHistory]);

  return <BackContext.Provider value={stack}>{children}</BackContext.Provider>;
}

export function useBackStack(): BackStack | null {
  return useContext(BackContext);
}

/** While `open` is true, back closes this layer by calling onClose. */
export function useBackLayer(open: boolean, onClose: () => void): void {
  const stack = useBackStack();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open || !stack) return;
    return stack.push(() => closeRef.current());
  }, [open, stack]);
}
