// @vitest-environment jsdom
// D-BRING-1 (Mahdi, 23 Dec 2026: his ticks and Quran place were gone after an install): on a phone with nothing saved,
// the app first asks whether to bring the data back from a backup file.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

vi.mock('@capacitor/core', async (orig) => ({
  ...(await orig<typeof import('@capacitor/core')>()),
  registerPlugin: () => new Proxy({}, { get: (_t, k) => (k === 'then' ? undefined : () => Promise.resolve({ remove() {} })) }),
}));
let native = true;
vi.mock('../../src/native/reminders', async (real) => ({ ...(await real<object>()), isPhoneApp: () => native }));

const { App } = await import('../../src/App');
const { BringBack } = await import('../../src/screens/bring-back/BringBack');
const { backupText, makeBackup, undoAt } = await import('../../src/storage/backup');
const { createStore, memoryBackend } = await import('../../src/storage/store');
const { loadMarks, saveMarks } = await import('../../src/storage/day-marks');

const NOW = new Date(2026, 11, 23, 9, 0), DAY = new Date(2026, 11, 22, 12, 0);
const LAST = { pg: 5, s: 2, a: 30, n: '', t: 0 };
function backup() {
  const s = createStore(memoryBackend(), () => DAY);
  saveMarks(s, DAY, { ff: true });
  s.set('quran.last', LAST);
  return backupText(makeBackup(s, DAY));
}
const sheet = () => screen.queryByTestId('bring-back');
const tap = (name: string) => fireEvent.click(within(screen.getByTestId('bring-back')).getByRole('button', { name }));
const pick = (text: string) => fireEvent.change(screen.getByTestId('bring-file'), { target: { files: [new File([text], 'b.json')] } });

beforeEach(() => { native = true; });
afterEach(cleanup);

describe('D-BRING-1 when the question comes', () => {
  it('on a phone with nothing saved it comes first, then the location question', async () => {
    render(<App backend={memoryBackend()} />);
    expect(sheet()).toBeTruthy();
    expect(screen.queryByTestId('place-ask')).toBeNull();
    tap('ابدأ من جديد');
    await waitFor(() => expect(sheet()).toBeNull());
    expect(screen.getByTestId('place-ask')).toBeTruthy();
  });

  it('asking writes nothing, so the phone\'s safe copy is never replaced by an empty one', () => {
    const b = memoryBackend();
    render(<App backend={b} />);
    tap('ابدأ من جديد');
    expect(createStore(b).keys()).toEqual([]);
  });

  it('never comes with saved records, nor in a browser', () => {
    const b = memoryBackend();
    saveMarks(createStore(b), DAY, { ff: true });
    render(<App backend={b} />);
    expect(sheet()).toBeNull();
    cleanup();
    native = false;
    render(<App backend={memoryBackend()} />);
    expect(sheet()).toBeNull();
  });
});

describe('D-BRING-1 bringing the data back', () => {
  function show(refuse = false) {
    const inner = memoryBackend();
    const store = createStore(refuse ? { ...inner, getItem: (k) => inner.getItem(k), removeItem: (k) => inner.removeItem(k), key: (i) => inner.key(i), length: 0, setItem: () => { throw new Error('full'); } } : inner);
    const reload = vi.fn(), close = vi.fn();
    render(<BringBack open store={store} onClose={close} onReload={reload} now={() => NOW} />);
    return { store, reload, close };
  }

  it('shows the file\'s date and days first, then ticks and the Quran place come back', async () => {
    const { store, reload } = show();
    pick(backup());
    await waitFor(() => expect(screen.getByTestId('bring-found').textContent).toContain('2026-12-22'));
    expect(within(screen.getByTestId('bring-found')).getByText('1')).toBeTruthy();
    expect(store.keys()).toEqual([]);
    tap('استرجع');
    expect(loadMarks(store, DAY)).toEqual({ ff: true });
    expect(store.get('quran.last')).toEqual(LAST);
    expect(undoAt(store), 'an undo here would only erase everything again').toBeNull();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('a wrong file says so and keeps the question open', async () => {
    const { store, close } = show();
    pick('{"a":1}');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('هذا الملف ليس نسخة احتياطية من منهاجي.'));
    expect(store.keys()).toEqual([]);
    expect(close).not.toHaveBeenCalled();
  });

  it('a phone that cannot save says so and does not start again', async () => {
    const { reload } = show(true);
    pick(backup());
    await waitFor(() => expect(screen.getByTestId('bring-found')).toBeTruthy());
    tap('استرجع');
    expect(screen.getByRole('alert').textContent).toContain('تعذّر الحفظ على هذا الهاتف');
    expect(reload).not.toHaveBeenCalled();
  });

  it('the picker does not grey out a file that Drive gave another type', () => {
    show();
    expect(screen.getByTestId('bring-file').getAttribute('accept')).toContain('application/octet-stream');
  });
});
