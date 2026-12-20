// @vitest-environment jsdom
import { Suspense } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { tajwid } from '../../src/tajwid';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { readTajwid } from '../../src/tajwid/progress';
import { byRule } from '../../src/tajwid/ByRule';

// The course chunk loads lazily and cold on the first test (the page waits up to 10 s for it): give each test 15 s.
vi.setConfig({ testTimeout: 15000 });

// D-TAJWID-5: «تعلّم القواعد بالأمثلة» on the course list: the rule, 3 examples (voice + lit word), a quiz of 3,
// your turn, then done. The result is saved as «rule:<id>» in tajwid.v1 (no change of shape).

vi.mock('../../src/tajwid/check', () => ({
  CHECKER_MB: 45,
  MicError: class extends Error {},
  loadChecker: vi.fn(async () => ({})),
  prepareMic: vi.fn(() => ({})),
  startTake: vi.fn(async () => ({ stop: async () => ({ mistakes: [], positions: [], audio: null }), cancel: () => undefined })),
}));

afterEach(cleanup);

async function openList(store: Store) {
  render(
    <BackProvider browserHistory={false}>
      <Suspense fallback={null}>
        <tajwid.Page store={store} onNavigate={vi.fn()} onBack={vi.fn()} />
      </Suspense>
    </BackProvider>,
  );
  await screen.findByTestId('tajwid-index', {}, { timeout: 10000 });
}
const next = () => fireEvent.click(document.querySelector('.tj-next') as HTMLElement);

describe('D-TAJWID-5 learn by rule (screens)', () => {
  it('the course list offers the rules, and «كل القواعد» lists all 31 with an example word', async () => {
    await openList(createStore(memoryBackend()));
    expect(screen.getByText('تعلّم القواعد بالأمثلة')).toBeTruthy();
    expect(screen.getByTestId('tajwid-rule-next').textContent).toContain('ابدأ');
    fireEvent.click(screen.getByRole('button', { name: /كل القواعد/ }));
    await screen.findByTestId('tajwid-rules');
    expect(screen.getAllByTestId('tajwid-rule')).toHaveLength(31);
    await screen.findAllByText((_, el) => !!el?.classList.contains('tj-rw') && !!el.textContent);
  });

  it('a rule goes rule → 3 examples with voice → 3 questions → your turn → done, and is saved', async () => {
    const store = createStore(memoryBackend());
    await openList(store);
    fireEvent.click(screen.getByTestId('tajwid-rule-next'));
    const first = byRule.rules[0]!;
    expect((await screen.findByTestId('tajwid-r-rule')).textContent).toContain('الإظهار');
    next();
    for (let i = 0; i < first.examples.length; i++) {
      const ex = await screen.findByTestId('tajwid-r-example');
      expect(ex.querySelector('mark')).not.toBeNull();
      expect(ex.querySelector('audio')?.getAttribute('src')).toBeTruthy();
      next();
    }
    for (let i = 0; i < first.quiz.length; i++) {
      expect((await screen.findByTestId('tajwid-question')).textContent).toContain('ما حكم التجويد في الكلمة المظلّلة؟');
      expect(document.querySelector('.tj-next')?.hasAttribute('disabled')).toBe(true);
      const x = first.quiz[i]!;
      const right = screen.getAllByTestId('tajwid-option').find((b) => b.textContent?.includes(x.options[x.answer]!) || false);
      fireEvent.click(right ?? screen.getAllByTestId('tajwid-option')[0]!);
      next();
    }
    await screen.findByTestId('tajwid-recite');
    next();
    expect((await screen.findByTestId('tajwid-r-done')).textContent).toContain('أتممت');
    expect(readTajwid(store).done[`rule:${first.id}`]?.of).toBe(first.quiz.length);
    expect(screen.getByRole('button', { name: /ابدأ القاعدة التالية/ })).toBeTruthy();
  });
});
