// The left pull-out menu (must-keep since v16/v19): on every page except Home, and over full-screen views.
// S19: it has v23's look, a narrow rail that slides in from the left edge with the current page in saffron
// (reference lines 3211 to 3226). R17 allows this one slide; reduced motion stops it.
// It stays open until closed (R11): by ✕, the dimmed area, back, or choosing a page. Its handle sits in the
// page header, so it never covers text (R11). A swipe from the left edge also opens it, but the edge strip
// is switched off while a sheet or view is open on top (v23 gap).
import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';
import { IconButton } from './Button';
import { Icon, type IconName } from './icons';
import { useBackLayer, useBackStack } from './back';

export interface MenuItem {
  id: string;
  label: string;
  /** the word under the icon on the narrow rail, when the full name is too long (it stays part of the name read aloud) */
  short?: string;
  icon: IconName;
}

/** The pages of the app, in menu order (docs/spec/screens.md). */
export const APP_PAGES: MenuItem[] = [
  { id: 'home', label: 'الرئيسية', icon: 'home' },
  { id: 'today', label: 'ورد اليوم', icon: 'today' },
  { id: 'library', label: 'المكتبة', icon: 'library' },
  { id: 'progress', label: 'تقدّمي', icon: 'progress' },
  { id: 'programme', label: 'برنامجي', icon: 'programme' },
  { id: 'quran', label: 'المصحف', icon: 'quran' },
  { id: 'nawawi', label: 'الأربعون النووية', short: 'النووية', icon: 'nawawi' },
  { id: 'calendar', label: 'التقويم وأوقات الصلاة', short: 'التقويم', icon: 'calendar' },
  { id: 'tasbih', label: 'عدّاد التسبيح', short: 'التسبيح', icon: 'tasbih' },
];

export interface PullMenuState {
  open: boolean;
  setOpen: (v: boolean) => void;
}

export function usePullMenu(): PullMenuState {
  const [open, setOpen] = useState(false);
  return { open, setOpen };
}

/** The handle that opens the menu. Place it in a page or view header. */
export function MenuHandle({ menu }: { menu: PullMenuState }) {
  return (
    <IconButton
      icon="menu"
      label="القائمة"
      className="menu-handle"
      aria-expanded={menu.open}
      onClick={() => menu.setOpen(true)}
    />
  );
}

export function PullMenu({
  menu,
  items = APP_PAGES,
  current,
  onSelect,
}: {
  menu: PullMenuState;
  items?: MenuItem[];
  current?: string;
  onSelect?: (id: string) => void;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = () => menu.setOpen(false);
  useBackLayer(menu.open, close);

  useEffect(() => {
    if (menu.open) panel.current?.querySelector<HTMLElement>('[aria-current="page"], button')?.focus();
  }, [menu.open]);

  return (
    <>
      <EdgeSwipe onOpen={() => menu.setOpen(true)} disabled={menu.open} />
      <div className={`menu-layer ${menu.open ? 'is-open' : ''}`} hidden={!menu.open} data-testid="pull-menu">
        <div className="scrim" onClick={close} aria-hidden="true" />
        <div className="menu-panel" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={panel}>
          <div className="menu-head">
            <h2 id={titleId}>منهاجي</h2>
            <IconButton icon="close" label="إغلاق القائمة" onClick={close} />
          </div>
          <nav aria-label="صفحات التطبيق">
            <ul>
              {items.map((it) => (
                <li key={it.id}>
                  <button
                    type="button"
                    className="menu-item"
                    aria-label={it.short ? it.label : undefined}
                    aria-current={it.id === current ? 'page' : undefined}
                    onClick={() => {
                      onSelect?.(it.id);
                      close();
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
      </div>
    </>
  );
}

/** A thin strip on the left edge: drag right from it to open the menu. Off while anything else is open on top. */
function EdgeSwipe({ onOpen, disabled }: { onOpen: () => void; disabled: boolean }) {
  const stack = useBackStack();
  const start = useRef<number | null>(null);
  if (disabled || (stack && stack.size() > 0)) return null;
  const down = (e: PointerEvent<HTMLDivElement>) => {
    start.current = e.clientX;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current !== null && e.clientX - start.current > 40) {
      start.current = null;
      onOpen();
    }
  };
  const up = () => { start.current = null; };
  return <div className="edge-swipe" aria-hidden="true" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />;
}
