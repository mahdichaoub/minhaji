// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Library } from '../../src/screens/library/Library';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { loadProgramme } from '../../src/storage/programme';
import { libraryCategories } from '../../src/content';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function show(store: Store = createStore(memoryBackend())) {
  const go = vi.fn();
  render(
    <BackProvider browserHistory={false}>
      <Library store={store} onNavigate={go} onBack={vi.fn()} />
    </BackProvider>,
  );
  return { go, store };
}
const first = libraryCategories[0]!;

describe('«مكتبة الأذكار» (S10)', () => {
  it('opens on the categories, four to a card, with their goal and count', () => {
    show();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('مكتبة الأذكار');
    expect(screen.getAllByTestId('lib-cats')).toHaveLength(Math.ceil(libraryCategories.length / 4));
    const tile = screen.getByRole('button', { name: new RegExp(first.nm) });
    expect(tile.textContent).toContain(`${first.items.length} أذكار وأعمال`);
  });

  it('a category opens on its intro, then one dhikr per card, and «أضف إلى برنامجي» saves it to the time chosen', () => {
    const { store } = show();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(first.nm) }));
    expect(screen.getByTestId('lib-cat').textContent).toContain(first.nm);
    const cards = screen.getAllByTestId('lib-item');
    expect(cards).toHaveLength(first.items.length);
    const card = cards[0]!;
    fireEvent.click(within(card).getByRole('button', { name: 'أضف إلى برنامجي', hidden: true }));
    const group = within(card).getByRole('group', { name: 'في أي وقت تريد هذا الذكر؟', hidden: true });
    fireEvent.click(within(group).getAllByRole('button', { hidden: true })[0]!);
    expect(loadProgramme(store).added).toEqual([{ id: `c_${first.items[0]!.id}_fajr`, lid: first.items[0]!.id, pid: 'fajr' }]);
    expect(card.textContent).toContain('✓');
    fireEvent.click(within(card).getByRole('button', { name: 'أضف لوقت آخر', hidden: true }));
    expect((within(card).getAllByRole('button', { hidden: true }).find((b) => b.closest('.lib-chips')) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(within(card).getByRole('button', { name: /^إزالة من/, hidden: true }));
    expect(loadProgramme(store).added).toEqual([]);
  });

  it('search finds adhkar whatever the tashkeel, and says when nothing matches', () => {
    show();
    const box = screen.getByRole('searchbox', { name: 'بحث في الأذكار' });
    fireEvent.change(box, { target: { value: 'الهم' } });
    expect(screen.getAllByTestId('lib-results')[0]!.textContent).toMatch(/\d+ نتيجة/);
    fireEvent.change(box, { target: { value: 'zzzz' } });
    expect(screen.getByTestId('lib-none').textContent).toContain('لا نتائج');
  });

  it('«كل الفئات» goes back to the categories', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: new RegExp(first.nm) }));
    fireEvent.click(screen.getByRole('button', { name: 'كل الفئات' }));
    expect(screen.getAllByTestId('lib-cats').length).toBeGreaterThan(0);
  });
});
