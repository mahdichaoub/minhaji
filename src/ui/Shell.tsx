// Page frames. Home keeps its horizontal bottom bar and has no pull-out menu (MK1.1).
// S19: page headers are v23's dark green with the star lattice; Home's bar is v23's floating pill.
// Every other page (MK1.2) and every full-screen view, even one opened from Home (MK1.3), has the menu.
import type { ReactNode } from 'react';
import { IconButton } from './Button';
import { Icon } from './icons';
import { useBackLayer } from './back';
import { MenuHandle, PullMenu, usePullMenu, APP_PAGES } from './PullMenu';

export function PageShell({
  title,
  page,
  onNavigate,
  actions,
  children,
}: {
  title: string;
  /** this page's id in APP_PAGES */
  page: string;
  onNavigate?: (id: string) => void;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const menu = usePullMenu();
  return (
    <div className="page" data-page={page}>
      <header className="page-head green-head">
        <h1 className="page-title">{title}</h1>
        <div className="page-actions">
          {actions}
          <MenuHandle menu={menu} />
        </div>
      </header>
      <main className="page-body">{children}</main>
      <PullMenu menu={menu} current={page} onSelect={onNavigate} />
    </div>
  );
}

/** Home's frame: the horizontal bar at the bottom, no pull-out menu. */
export function HomeShell({ onNavigate, children }: { onNavigate?: (id: string) => void; children: ReactNode }) {
  const bar = APP_PAGES.filter((p) => ['home', 'today', 'library', 'progress', 'programme'].includes(p.id));
  return (
    <div className="page page-home" data-page="home">
      <main className="page-body">{children}</main>
      <nav className="home-bar" aria-label="الأقسام">
        {bar.map((p) => (
          <button key={p.id} type="button" aria-current={p.id === 'home' ? 'page' : undefined} onClick={() => onNavigate?.(p.id)}>
            <Icon name={p.icon} />
            <span>{p.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

/** A view that covers the whole screen (a Quran page, a hadith…). Back or ✕ closes it; the menu stays reachable. */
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
  useBackLayer(open, onClose);
  if (!open) return null;
  return (
    <div className="full-view" role="dialog" aria-modal="true" aria-label={title} data-testid="full-view">
      <header className="page-head">
        <IconButton icon="close" label="إغلاق" onClick={onClose} />
        <h2 className="page-title small">{title}</h2>
        <MenuHandle menu={menu} />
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
