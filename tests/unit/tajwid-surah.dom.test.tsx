// @vitest-environment jsdom
import { Suspense } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { tajwid } from '../../src/tajwid';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend } from '../../src/storage/store';
import { HONEST } from '../../src/tajwid/Surah';

// The course chunk loads lazily and cold on the first test (the page waits up to 10 s for it): give each test 15 s.
vi.setConfig({ testTimeout: 15000 });

// D-TAJWID-3: «التجويد بالسور». Al-Fatiha ayah by ayah: listen (reciter + lit words), the rule (the lessons' key
// lines), the quiz (as written), your turn (the checker loads only on the tap; the result marks the words).
// The checker module is replaced here: no download and no microphone in a unit test.

const fake = vi.hoisted(() => ({
  loads: 0,
  result: { mistakes: [] as { errorClass: string; location: { surah: number; ayah: number; word: number } }[], positions: [] as unknown[] },
}));

vi.mock('../../src/tajwid/check', () => ({
  CHECKER_MB: 45,
  MicError: class extends Error {},
  loadChecker: vi.fn(async (onProgress: (f: number) => void) => { fake.loads += 1; onProgress(0.5); return {}; }),
  prepareMic: vi.fn(() => ({})),
  startTake: vi.fn(async () => ({ stop: async () => ({ ...fake.result, audio: null }), cancel: () => undefined })),
}));

afterEach(() => {
  cleanup();
  fake.loads = 0;
  fake.result = { mistakes: [], positions: [] };
});

const at = (ayah: number, word: number) => ({ state: 'locked', observed: [{ word: { surah: 1, ayah, word } }] });

async function openSurah() {
  render(
    <BackProvider browserHistory={false}>
      <Suspense fallback={null}>
        <tajwid.Page store={createStore(memoryBackend())} onNavigate={vi.fn()} onBack={vi.fn()} />
      </Suspense>
    </BackProvider>,
  );
  await screen.findByTestId('tajwid-index', {}, { timeout: 10000 });
  fireEvent.click(screen.getByTestId('tajwid-surah'));
  await screen.findByTestId('tajwid-s-listen');
}
const next = () => fireEvent.click(document.querySelector('.tj-next') as HTMLElement);

describe('D-TAJWID-3 surah view', () => {
  it('the course list offers «التجويد بالسور» with Al-Fatiha', async () => {
    await openSurah();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('الفاتحة');
    expect(screen.getByText('الآية 1 من 7')).toBeTruthy();
  });

  it('ayah 1: the reciter plays from its clip and the lessons light words', async () => {
    await openSurah();
    const card = screen.getByTestId('tajwid-s-listen');
    expect(card.querySelector('audio')?.getAttribute('src')).toBeTruthy();
    await waitFor(() => expect(card.querySelector('mark')).not.toBeNull());
  });

  it('ayah 7 goes listen → rule → quiz → your turn; the checker is not loaded before the tap', async () => {
    await openSurah();
    for (let a = 1; a < 7; a++) {
      fireEvent.click(screen.getByRole('button', { name: 'دورك' }));
      await screen.findByTestId('tajwid-recite');
      next();
      await screen.findByTestId('tajwid-s-listen');
    }
    expect(screen.getByText('الآية 7 من 7')).toBeTruthy();
    next();
    expect(screen.getByTestId('tajwid-s-rule').textContent).toContain('الإظهار');
    next();
    expect(screen.getByTestId('tajwid-question')).toBeTruthy();
    fireEvent.click(screen.getAllByTestId('tajwid-option')[0]!);
    while (!document.querySelector('[data-testid="tajwid-recite"]')) {
      next();
      const opt = screen.queryAllByTestId('tajwid-option')[0];
      if (opt && !(opt as HTMLButtonElement).disabled) fireEvent.click(opt);
    }
    expect(fake.loads).toBe(0);
    expect(screen.getByText(HONEST)).toBeTruthy();
  });

  it('your turn: download, read, finish → the words are marked and each mistake has its line', async () => {
    await openSurah();
    fireEvent.click(screen.getByRole('button', { name: 'دورك' }));
    await screen.findByTestId('tajwid-recite');
    fake.result = {
      mistakes: [
        { errorClass: 'wrong_word', location: { surah: 1, ayah: 1, word: 2 } },
        { errorClass: 'omitted_word', location: { surah: 1, ayah: 1, word: 3 } },
      ],
      positions: [at(1, 1), at(1, 2), at(1, 3), at(1, 4)],
    };
    fireEvent.click(screen.getByRole('button', { name: 'ابدأ الفحص' }));
    fireEvent.click(await screen.findByRole('button', { name: 'ابدأ القراءة' }));
    expect(fake.loads).toBe(1);
    fireEvent.click(await screen.findByRole('button', { name: 'انتهيت' }));
    const res = await screen.findByTestId('tajwid-result');
    expect(res.textContent).toContain('خطآن');
    const marked = screen.getByTestId('tajwid-marked');
    expect(marked.querySelectorAll('[data-mark="wrong"]')).toHaveLength(1);
    expect(marked.querySelectorAll('[data-mark="missing"]')).toHaveLength(1);
    expect(res.querySelectorAll('.tj-lines li')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'تلاوتي' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'القارئ' })).toBeTruthy();
  });

  it('your turn: a clean reading says the words are right', async () => {
    await openSurah();
    fireEvent.click(screen.getByRole('button', { name: 'دورك' }));
    await screen.findByTestId('tajwid-recite');
    fake.result = { mistakes: [], positions: [at(1, 1), at(1, 2), at(1, 3), at(1, 4)] };
    fireEvent.click(screen.getByRole('button', { name: 'ابدأ الفحص' }));
    fireEvent.click(await screen.findByRole('button', { name: 'ابدأ القراءة' }));
    fireEvent.click(await screen.findByRole('button', { name: 'انتهيت' }));
    expect((await screen.findByTestId('tajwid-result')).textContent).toContain('أحسنت، قراءتك للكلمات صحيحة.');
  });
});

// D-TAJWID-4: Al-Baqara by mushaf pages, the rules found on its words.
describe('D-TAJWID-4 Al-Baqara by pages', () => {
  async function openBaqara() {
    render(
      <BackProvider browserHistory={false}>
        <Suspense fallback={null}>
          <tajwid.Page store={createStore(memoryBackend())} onNavigate={vi.fn()} onBack={vi.fn()} />
        </Suspense>
      </BackProvider>,
    );
    await screen.findByTestId('tajwid-index', {}, { timeout: 10000 });
    fireEvent.click(screen.getByTestId('tajwid-surah-2'));
    await screen.findByTestId('tajwid-pages', {}, { timeout: 10000 });
  }

  it('the course list offers Al-Baqara; it opens on its 48 pages', async () => {
    await openBaqara();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('البقرة');
    expect(screen.getByText('48 صفحة · 286 آية')).toBeTruthy();
    const pages = screen.getAllByTestId('tajwid-page');
    expect(pages).toHaveLength(48);
    expect(pages[0]!.textContent).toContain('صفحة 2');
    expect(pages[0]!.textContent).toContain('الآيات 1–5');
  });

  it('page 2: ayah by ayah; the rule card names the words; the last ayah leads to page 3', async () => {
    await openBaqara();
    fireEvent.click(screen.getAllByTestId('tajwid-page')[0]!);
    await screen.findByTestId('tajwid-s-listen');
    expect(screen.getByText('صفحة 2 · الآية 1 من 286')).toBeTruthy();
    for (let a = 1; a < 5; a++) {
      fireEvent.click(screen.getByRole('button', { name: 'دورك' }));
      await screen.findByTestId('tajwid-recite');
      next();
      await screen.findByTestId('tajwid-s-listen');
    }
    expect(screen.getByText('صفحة 2 · الآية 5 من 286')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'القاعدة' }));
    expect(screen.getAllByTestId('tajwid-where').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'دورك' }));
    await screen.findByTestId('tajwid-recite');
    expect(document.querySelector('.tj-next')!.textContent).toBe('الصفحة التالية (3)');
    next();
    await screen.findByTestId('tajwid-s-listen');
    expect(screen.getByText('صفحة 3 · الآية 6 من 286')).toBeTruthy();
    expect(fake.loads).toBe(0);
  });
});
