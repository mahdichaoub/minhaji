// Page frames, copied from v23 (S21).
// - Home keeps v23's floating bar of the five main pages, with the saffron marker under the current one (MK1.1;
//   reference .nav lines 853-858, 900, 945). It has no pull-out menu. When Home gives way, its bar folds away to the
//   left (line 1072) and the saffron edge tab of the next page appears.
// - The four other main pages (my tasks, library, progress, programme) open under v23's big green header with a
//   title and one line under it (.mhero, lines 676-679, 842-844, 185, 3195), and no back arrow: the menu moves
//   between them.
// - The full-screen pages (Quran, the Forty, calendar, tasbih) and full views have v23's top row: the back arrow, the
//   title in the middle, and their own buttons on the other side (.ovh, lines 962-963, 1101).
// Every page but Home has the pull-out menu (MK1.2), and so does a full view, even one opened from Home (MK1.3).
import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { usePullable } from './pullable';
import { IconButton } from './Button';
import { Icon } from './icons';
import { useBackLayer, useBackStack } from './back';
import { MAIN_MENU, PullMenu, usePullMenu } from './PullMenu';
import { MAIN_PAGES } from './Stage';
import { canAnimate } from './frame';
import { FLIP_IN_EASE, FLIP_MS, FLIP_OUT_EASE, flipInAloneFrames, flipOutAloneFrames } from './flip';

export function PageShell({
  title,
  page,
  onNavigate,
  actions,
  subtitle,
  children,
}: {
  title: string;
  /** this page's id in APP_PAGES */
  page: string;
  onNavigate?: (id: string) => void;
  actions?: ReactNode;
  /** v23's line under the title of a main page */
  subtitle?: string;
  children: ReactNode;
}) {
  const menu = usePullMenu();
  const stack = useBackStack();
  const main = MAIN_PAGES.includes(page);
  const root = useRef<HTMLDivElement>(null);
  const pull = usePagePull(page, onNavigate);
  // v23 pullable: every page stretches at its edges; a main page's deck pulls on to the next main page
  usePullable(root, main ? pull.next : null, main ? pull.go : null);
  // the back arrow does what the phone's back button does: the top open layer closes first (R14)
  const back = () => {
    if (!stack?.handleBack()) onNavigate?.('home');
  };
  return (
    <div ref={root} className={`page${main ? '' : ' page-view'}`} data-page={page}>
      {main ? (
        <header className="page-head green-head mhero">
          <div className="mhero-in">
            <h1 className="page-title">{title}</h1>
            {subtitle && <p className="mhero-sub">{subtitle}</p>}
          </div>
          {actions && <div className="page-actions">{actions}</div>}
        </header>
      ) : (
        <header className="page-head green-head ovh">
          <IconButton icon="prev" label="رجوع" className="ovh-back" onClick={back} />
          <h1 className="page-title">{title}</h1>
          <div className="page-actions">{actions ?? <span className="ovh-gap" aria-hidden="true" />}</div>
        </header>
      )}
      <main className="page-body">{children}</main>
      <PullMenu menu={menu} current={page} onSelect={onNavigate} />
    </div>
  );
}

/** Home's frame: v23's floating bar at the bottom, with its sliding saffron marker; no pull-out menu. */
export function HomeShell({ onNavigate, children }: { onNavigate?: (id: string) => void; children: ReactNode }) {
  const [at, setAt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const pull = usePagePull('home', onNavigate);
  usePullable(root, pull.next, pull.go);
  return (
    <div ref={root} className="page page-home" data-page="home">
      <main className="page-body">{children}</main>
      <nav className="home-bar" aria-label="الأقسام">
        <span className="home-bar-mark" aria-hidden="true" style={{ transform: `translateX(${-100 * at}%)` }} />
        {MAIN_MENU.map((p, i) => (
          <button
            key={p.id}
            type="button"
            aria-current={i === at ? 'page' : undefined}
            onClick={() => {
              // the marker slides to the tapped page first, as in v23 (moveInd, line 2106)
              setAt(i);
              if (p.id !== 'home') onNavigate?.(p.id);
            }}
          >
            <Icon name={p.icon} />
            <span>{p.short ?? p.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

/** A view that covers the whole screen (what is left today, a gallery view…). The back arrow or back closes it. */
export function FullView({
  open,
  title,
  onClose,
  onNavigate,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onNavigate?: (id: string) => void;
  children: ReactNode;
}) {
  const menu = usePullMenu();
  const box = useRef<HTMLDivElement>(null);
  const shutting = useRef(false);
  // it turns in like the Home cards (D-FLIP-1), and turns out before it goes
  useLayoutEffect(() => {
    shutting.current = false;
    const el = box.current;
    if (open && canAnimate(el)) {
      el.animate(flipInAloneFrames(), { duration: Math.round(FLIP_MS * 0.66), easing: FLIP_IN_EASE });
    }
  }, [open]);
  const shut = useCallback(() => {
    const el = box.current;
    if (shutting.current) return;
    if (!canAnimate(el)) {
      onClose();
      return;
    }
    shutting.current = true;
    const a = el.animate(flipOutAloneFrames(), { duration: Math.round(FLIP_MS * 0.5), easing: FLIP_OUT_EASE, fill: 'forwards' });
    a.onfinish = onClose;
    a.oncancel = onClose;
  }, [onClose]);
  useBackLayer(open, shut);
  if (!open) return null;
  return (
    <div ref={box} className="full-view" role="dialog" aria-modal="true" aria-label={title} data-testid="full-view">
      <header className="page-head green-head ovh">
        <IconButton icon="prev" label="رجوع" className="ovh-back" onClick={shut} />
        <h2 className="page-title">{title}</h2>
        <div className="page-actions"><span className="ovh-gap" aria-hidden="true" /></div>
      </header>
      <div className="page-body">{children}</div>
      <PullMenu
        menu={menu}
        onSelect={(id) => {
          onClose();
          onNavigate?.(id);
        }}
      />
    </div>
  );
}

/** v23 VORD order (index.html 2105): a pull to the right (dir 1) leads to the next main page, to the left the one
 * before; the names are v23's NAMEV (line 2713). */
function usePagePull(page: string, onNavigate?: (id: string) => void) {
  const at = MAIN_PAGES.indexOf(page);
  const target = (dir: 1 | -1) => (at < 0 ? undefined : MAIN_MENU.find((p) => p.id === MAIN_PAGES[at + dir]));
  const next = useCallback((dir: 1 | -1) => { const t = target(dir); return t ? t.short ?? t.label : null; },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [at]);
  const go = useCallback((dir: 1 | -1) => { const t = target(dir); if (t) onNavigate?.(t.id); },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [at, onNavigate]);
  return { next, go };
}
