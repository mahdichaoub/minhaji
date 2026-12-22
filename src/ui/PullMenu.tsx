// The left pull-out menu, copied from v23 (S21; reference navmin / navopen, lines 1072-1080, 2070-2102, 3211-3226,
// 3370-3373). On every page except Home, and over full-screen pages:
//  - a thin saffron tab on the left edge, half way down (16 × 92, it widens when pressed); tapping it opens the menu;
//  - a drag to the right from the left edge also opens it, with a short buzz;
//  - the menu is v23's floating rail of the five main pages; it slides in from the left in 0.42 s and its buttons drop
//    in one after another (0.5 s, 60 ms apart); the current page is saffron;
//  - it closes after 6 s by itself, by a drag back to the left, a tap anywhere else, a page scroll, Esc or back.
// Reduced motion stops the slide and the drop.
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Icon, type IconName } from './icons';
import { useBackLayer } from './back';
import { buzz, motionOff } from './frame';
import { MOTION } from './tokens';

export interface MenuItem {
  id: string;
  label: string;
  /** the word on the bar and the rail, when it differs from the page title */
  short?: string;
  icon: IconName;
}

/** The pages of the app (docs/spec/screens.md). The first five are v23's main pages, on its bar and rail, with v23's own icons. */
export const APP_PAGES: MenuItem[] = [
  { id: 'home', label: 'الرئيسية', icon: 'barHome' },
  { id: 'today', label: 'ورد اليوم', short: 'مهامي', icon: 'barToday' },
  { id: 'library', label: 'المكتبة', icon: 'barLibrary' },
  { id: 'progress', label: 'تقدّمي', icon: 'barProgress' },
  { id: 'programme', label: 'برنامجي', icon: 'tune' },
  { id: 'quran', label: 'المصحف', icon: 'quran' },
  { id: 'nawawi', label: 'الأربعون النووية', short: 'النووية', icon: 'nawawi' },
  { id: 'calendar', label: 'التقويم وأوقات الصلاة', short: 'التقويم', icon: 'calendar' },
  { id: 'tasbih', label: 'عدّاد التسبيح', short: 'التسبيح', icon: 'tasbih' },
];

/** v23's bar and rail: the five main pages. */
export const MAIN_MENU: MenuItem[] = APP_PAGES.slice(0, 5);

/** D-EASY-1: the side menu is the five main pages, then the gear. Home's bar keeps the five; its gear is in the header. */
export const SIDE_MENU: MenuItem[] = [...MAIN_MENU, { id: 'settings', label: 'الإعدادات', icon: 'settings' }];

/** v23 slides the closing rail away in 0.42 s (line 3212). */
export const MENU_LEAVE_MS = MOTION.panel;

/** v23 closes the open rail after 6 s (navOpen, line 2101). */
export const MENU_CLOSE_MS = 6000;

export interface PullMenuState {
  open: boolean;
  setOpen: (v: boolean) => void;
}

export function usePullMenu(): PullMenuState {
  const [open, setOpen] = useState(false);
  return { open, setOpen };
}

export function PullMenu({
  menu,
  items = SIDE_MENU,
  current,
  onSelect,
}: {
  menu: PullMenuState;
  items?: MenuItem[];
  current?: string;
  onSelect?: (id: string) => void;
}) {
  const rail = useRef<HTMLElement>(null);
  const tab = useRef<HTMLButtonElement>(null);
  const { open, setOpen } = menu;
  const close = () => setOpen(false);
  // v23 closes the rail by sliding it back off the left edge (transform .42s, fade .25s, line 3212)
  const [leaving, setLeaving] = useState(false);
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open && !motionOff()) {
      setLeaving(true);
      const t = window.setTimeout(() => setLeaving(false), MENU_LEAVE_MS);
      wasOpen.current = open;
      return () => window.clearTimeout(t);
    }
    wasOpen.current = open;
    setLeaving(false);
  }, [open]);
  useBackLayer(open, close);

  useEffect(() => {
    if (!open) return;
    rail.current?.querySelector<HTMLElement>('[aria-current="page"], button')?.focus({ preventScroll: true });
    // closes by itself after 6 s, once: one timer while the rail is open, none otherwise (R18)
    const t = window.setTimeout(() => setOpen(false), MENU_CLOSE_MS);
    const outside = (e: Event) => {
      const el = e.target as Node | null;
      if (el && (rail.current?.contains(el) || tab.current?.contains(el))) return;
      setOpen(false);
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const scrolled = (e: Event) => { if (!rail.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('click', outside, true);
    document.addEventListener('keydown', key);
    document.addEventListener('scroll', scrolled, true);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('click', outside, true);
      document.removeEventListener('keydown', key);
      document.removeEventListener('scroll', scrolled, true);
    };
  }, [open, setOpen]);

  // a drag back to the left on the rail closes it (more than 36 px, mostly sideways)
  const start = useRef<{ x: number; y: number } | null>(null);
  const down = (e: PointerEvent) => { start.current = { x: e.clientX, y: e.clientY }; };
  const move = (e: PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dy) > Math.abs(dx) * 1.5 && Math.abs(dy) > 20) start.current = null;
    else if (dx < -36) { start.current = null; close(); }
  };
  const up = () => { start.current = null; };

  // a drag to the right that starts on the tab opens the menu too, as from the edge (v23's edge touch, x ≤ 24)
  const tabStart = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const tabDown = (e: PointerEvent<HTMLButtonElement>) => {
    tabStart.current = { x: e.clientX, y: e.clientY };
    dragged.current = false;
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { /* the finger already lifted */ }
  };
  const tabMove = (e: PointerEvent) => {
    const s = tabStart.current;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dy) > Math.abs(dx) * 1.5 && Math.abs(dy) > 20) tabStart.current = null;
    else if (dx > 28) { tabStart.current = null; dragged.current = true; setOpen(true); buzz(12); }
  };
  const tabUp = () => { tabStart.current = null; };

  return (
    <>
      <EdgeSwipe onOpen={() => { setOpen(true); buzz(12); }} disabled={open} />
      <button
        ref={tab}
        type="button"
        className="menu-tab"
        aria-label="القائمة"
        aria-expanded={open}
        tabIndex={open ? -1 : 0}
        onClick={() => {
          if (dragged.current) { dragged.current = false; return; }
          setOpen(!open);
        }}
        onPointerDown={tabDown}
        onPointerMove={tabMove}
        onPointerUp={tabUp}
        onPointerCancel={tabUp}
      >
        <span className="menu-tab-bar" aria-hidden="true" />
      </button>
      <div className={`menu-layer${open ? ' is-open' : ''}${leaving ? ' is-leaving' : ''}`} hidden={!open && !leaving} inert={!open || undefined} data-testid="pull-menu">
        <nav
          className="menu-panel"
          aria-label="الأقسام"
          ref={rail}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          <ul>
            {items.map((it) => (
              <li key={it.id}>
                <button
                  type="button"
                  className="menu-item"
                  aria-current={it.id === current ? 'page' : undefined}
                  onClick={() => {
                    close();
                    if (it.id !== current) onSelect?.(it.id);
                  }}
                >
                  <Icon name={it.icon} />
                  <span>{it.short ?? it.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}

/** The left edge (24 px): drag right from it to open the menu. A sheet or a full view on top covers it. */
function EdgeSwipe({ onOpen, disabled }: { onOpen: () => void; disabled: boolean }) {
  const start = useRef<{ x: number; y: number } | null>(null);
  if (disabled) return null;
  const down = (e: PointerEvent<HTMLDivElement>) => {
    start.current = { x: e.clientX, y: e.clientY };
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch { /* the finger already lifted */ }
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dy) > Math.abs(dx) * 1.5 && Math.abs(dy) > 20) start.current = null;
    else if (dx > 28) { start.current = null; onOpen(); }
  };
  const up = () => { start.current = null; };
  return <div className="edge-swipe" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />;
}
