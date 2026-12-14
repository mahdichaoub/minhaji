// Reduced motion (R17) and the phone's dark mode, read once and followed when they change.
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
export const useSystemDark = () => useMedia('(prefers-color-scheme: dark)');
export const prefersReducedMotion = () => query('(prefers-reduced-motion: reduce)')?.matches ?? false;
