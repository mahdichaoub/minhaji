// Reduced motion (R17), read once and followed when it changes. The phone's dark mode is not read (D-LOOK-2).
import { useEffect, useState } from 'react';

function query(q: string): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(q) : null;
}

function useMedia(q: string): boolean {
  const [on, setOn] = useState(() => query(q)?.matches ?? false);
  useEffect(() => {
    const m = query(q);
    if (!m) return;
    const f = () => setOn(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [q]);
  return on;
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)');
export const prefersReducedMotion = () => query('(prefers-reduced-motion: reduce)')?.matches ?? false;
