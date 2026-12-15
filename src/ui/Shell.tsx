// Page frames (S17, D-S17-1). Every page, Home included, has the bottom tab bar: الرئيسية، الورد، المسبحة، المزيد.
// A full-screen view (a Quran page, a hadith…) keeps ✕ and back, and its «الأقسام» button lists every page in a sheet.
import { useState, type ReactNode } from 'react';
import { IconButton } from './Button';
import { Icon } from './icons';
import { useBackLayer } from './back';
import { Sheet } from './Sheet';
import { MORE_PAGES, TABS, tabOf, type MenuItem } from './pages';

/** The bottom tab bar. The current tab's icon sits on the amber pill. */
export function TabBar({ page, onNavigate }: { page: string; onNavigate?: ((id: string) => void) | undefined }) {
  const current = tabOf(page);
  return (
    <nav className="tab-bar" aria-label="الأقسام">
      {TABS.map((t) => (
        <button key={t.id} type="button" aria-current={t.id === current ? 'page' : undefined} onClick={() => onNavigate?.(t.id)}>
          <span className="tab-pill"><Icon name={t.icon} /></span>
          <span className="tab-label">{t.label}</span>
        </button>
      ))}
    </nav>
  );
}

/** Rows that open pages (used by «المزيد» and the «الأقسام» sheet). */
export function PageList({ items, onSelect }: { items: MenuItem[]; onSelect?: ((id: string) => void) | undefined }) {
  return (
    <ul className="page-list">
      {items.map((it) => (
        <li key={it.id}>
          <button type="button" className="page-row" onClick={() => onSelect?.(it.id)}>
            <span className="page-row-icon"><Icon name={it.icon} /></span>
            <span className="page-row-label">{it.label}</span>
            <Icon name="next" size={20} className="ic page-row-go" />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function PageShell({
  title,
  page,
  onNavigate,
  actions,
  children,
}: {
  title: string;
  /** this page's id: the tab bar lights its tab */
  page: string;
  onNavigate?: (id: string) => void;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="page" data-page={page}>
      <header className="page-head">
        <h1 className="page-title">{title}</h1>
        {actions && <div className="page-actions">{actions}</div>}
      </header>
      <main className="page-body">{children}</main>
      <TabBar page={page} onNavigate={onNavigate} />
    </div>
  );
}

/** Home's frame: no title row (Home draws its own teal header), the tab bar at the bottom. */
export function HomeShell({ onNavigate, children }: { onNavigate?: (id: string) => void; children: ReactNode }) {
  return (
    <div className="page page-home" data-page="home">
      <main className="page-body">{children}</main>
      <TabBar page="home" onNavigate={onNavigate} />
    </div>
  );
}

/** Every page, for the «الأقسام» sheet of a full-screen view. */
const ALL_PAGES: MenuItem[] = [...TABS.filter((t) => t.id !== 'more'), ...MORE_PAGES];

/** A view that covers the whole screen (a Quran page, a hadith…). Back or ✕ closes it; «الأقسام» reaches every page. */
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
  const [pages, setPages] = useState(false);
  useBackLayer(open, onClose);
  if (!open) return null;
  return (
    <div className="full-view" role="dialog" aria-modal="true" aria-label={title} data-testid="full-view">
      <header className="page-head">
        <IconButton icon="close" label="إغلاق" onClick={onClose} />
        <h2 className="page-title small">{title}</h2>
        <IconButton icon="more" label="الأقسام" aria-expanded={pages} onClick={() => setPages(true)} />
      </header>
      <div className="page-body">{children}</div>
      <Sheet open={pages} title="الأقسام" onClose={() => setPages(false)}>
        <PageList
          items={ALL_PAGES}
          onSelect={(id) => {
            setPages(false);
            onClose();
            onNavigate?.(id);
          }}
        />
      </Sheet>
    </div>
  );
}
