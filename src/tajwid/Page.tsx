// The page of the course, loaded when it opens (the course file is large). While it loads: «جارٍ التحميل…».
import { lazy, Suspense } from 'react';
import type { Store } from '../storage/store';
import { PageShell, useBackLayer } from '../ui';

const Course = lazy(() => import('./Course'));

export interface PageProps { store: Store; onNavigate: (page: string) => void; onBack: () => void }

function Loading({ onNavigate, onBack }: Pick<PageProps, 'onNavigate' | 'onBack'>) {
  useBackLayer(true, onBack);
  return (
    <PageShell title="دروس التجويد" page="tajwid" onNavigate={onNavigate}>
      <p className="note" style={{ padding: '16px var(--page-pad)' }}>جارٍ التحميل…</p>
    </PageShell>
  );
}

export function Page(props: PageProps) {
  return (
    <Suspense fallback={<Loading onNavigate={props.onNavigate} onBack={props.onBack} />}>
      <Course {...props} />
    </Suspense>
  );
}
