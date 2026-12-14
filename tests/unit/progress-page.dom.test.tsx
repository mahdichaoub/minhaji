// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Progress } from '../../src/screens/progress/Progress';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { saveMarks } from '../../src/storage/day-marks';
import { saveTasbihDay } from '../../src/storage/tasbih';
import { emptyTasbihDay } from '../../src/core/tasbih';
import { addDays } from '../../src/core/time';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

// Tuesday 15 Dec 2026, 14:30, Marrakech: Fajr and Dhuhr have come.
const TUE = new Date(2026, 11, 15, 14, 30);
const all5 = { ff: true, zf: true, af: true, mf: true, if: true } as const;

function show(store: Store = createStore(memoryBackend())) {
  const go = vi.fn();
  const back = vi.fn();
  render(
    <BackProvider browserHistory={false}>
      <Progress store={store} now={TUE} onNavigate={go} onBack={back} />
    </BackProvider>,
  );
  return { go, back, store };
}

describe('«تقدّمي» (S11)', () => {
  it('opens with the title and six cards, the faith score first', () => {
    show();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('تقدّمي');
    for (const id of ['pr-score', 'pr-today', 'pr-range', 'pr-numbers', 'pr-parts', 'pr-tasbih']) expect(screen.getByTestId(id)).toBeTruthy();
    expect(screen.getByRole('img', { name: /مقياس الإيمان 0 من 100/ })).toBeTruthy();
  });

  it('a new user sees no tasbih yet and an even start', () => {
    show();
    expect(screen.getByTestId('pr-tasbih').textContent).toContain('لم تبدأ التسبيح في هذه المدة بعد.');
    expect(screen.getByTestId('pr-numbers').textContent).toContain('تبدأ من الغد');
  });

  it('counts the saved days: the streak, the prayers, the score and the tasbih', () => {
    const store = createStore(memoryBackend());
    for (let b = 1; b <= 3; b++) saveMarks(store, addDays(TUE, -b), { ...all5 });
    saveMarks(store, TUE, { ff: true, zf: true });
    saveTasbihDay(store, TUE, { ...emptyTasbihDay(), tsb: { 0: 33 }, hz: 100 });
    show(store);
    expect(screen.getByTestId('pr-score').textContent).toContain('أيام الثبات');
    expect(screen.getByRole('img', { name: /مقياس الإيمان \d+ من 100/ }).getAttribute('aria-label')).not.toContain(' 0 من');
    expect(screen.getByTestId('pr-numbers').textContent).toContain('آخر 3 أيام');
    expect(screen.getByTestId('pr-tasbih').textContent).toContain('ذكر الساعة');
  });

  it('days before the first saved day are not counted', () => {
    const store = createStore(memoryBackend());
    saveMarks(store, addDays(TUE, -1), { ...all5 });
    show(store);
    expect(screen.getByTestId('pr-numbers').textContent).toContain('أمس');
  });

  it('the week and month chips change the chart, and «افتح العدّاد» opens the tasbih', () => {
    const { go } = show();
    const month = screen.getByRole('button', { name: 'شهر', hidden: true });
    fireEvent.click(month);
    expect(month.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('pr-range').querySelectorAll('.pr-chart > div')).toHaveLength(30);
    fireEvent.click(screen.getByRole('button', { name: 'أسبوع', hidden: true }));
    expect(screen.getByTestId('pr-range').querySelectorAll('.pr-chart > div')).toHaveLength(7);
    fireEvent.click(screen.getByRole('button', { name: 'افتح العدّاد', hidden: true }));
    expect(go).toHaveBeenCalledWith('tasbih');
  });

  it('saves nothing', () => {
    const store = createStore(memoryBackend());
    const before = store.keys().length;
    show(store);
    expect(store.keys().length).toBe(before);
  });
});
