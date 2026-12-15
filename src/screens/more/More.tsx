// «المزيد» (S17, D-S17-1): the fourth tab lists every page that has no tab of its own.
import { MORE_PAGES, PageList, PageShell, useBackLayer } from '../../ui';
import './more.css';

export function More({ onNavigate, onBack }: { onNavigate: (page: string) => void; onBack: () => void }) {
  useBackLayer(true, onBack);
  return (
    <PageShell title="المزيد" page="more" onNavigate={onNavigate}>
      <div className="more" data-testid="more">
        <PageList items={MORE_PAGES} onSelect={onNavigate} />
      </div>
    </PageShell>
  );
}
