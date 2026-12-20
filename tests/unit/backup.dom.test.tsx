// @vitest-environment jsdom
// S15: the «نسختك الاحتياطية» card: save a file, restore from a file after showing its date and days, undo once.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const send = vi.fn(async (_name: string, _text: string) => 'sent' as 'sent' | 'cancelled' | 'failed');
vi.mock('../../src/native/backup-file', () => ({ sendBackupFile: (n: string, t: string) => send(n, t) }));
let native = false;
vi.mock('../../src/native/reminders', () => ({ isPhoneApp: () => native }));

const { BackupCard } = await import('../../src/screens/programme/BackupCard');
const { createStore, memoryBackend } = await import('../../src/storage/store');
const { loadMarks, saveMarks } = await import('../../src/storage/day-marks');

const NOW = new Date(2026, 11, 15, 9, 0);
const MON = new Date(2026, 11, 14, 12, 0);

function show() {
  const store = createStore(memoryBackend(), () => NOW);
  saveMarks(store, MON, { fajr_fard: true });
  const reload = vi.fn();
  const view = render(<BackupCard store={store} now={() => NOW} onReload={reload} />);
  return { store, reload, view };
}
const pick = (text: string, name = 'b.json') =>
  fireEvent.change(screen.getByTestId('pg-backup-file'), { target: { files: [new File([text], name, { type: 'application/json' })] } });
const v23 = JSON.stringify({ app: 'manhaj', v: 1, at: '2026-12-10T08:00:00Z', S: { d: { '2026-12-09': { isha_fard: true }, '2026-12-10': { sabah: 1 } } } });

beforeEach(() => { native = false; send.mockClear(); });
afterEach(cleanup);

describe('«نسختك الاحتياطية» (S15)', () => {
  it('says where the data lives, in the browser and in the phone app', () => {
    show();
    expect(screen.getByTestId('pg-backup').textContent).toContain('بياناتك محفوظة في هذا المتصفح فقط');
    cleanup();
    native = true;
    show();
    expect(screen.getByTestId('pg-backup').textContent).toContain('بياناتك محفوظة على هذا الهاتف فقط');
  });

  it('D-KEEP-1: on the phone it says a backup is made by itself each day in Documents/Manhaji', () => {
    show();
    expect(screen.queryByTestId('pg-backup-auto')).toBeNull();
    cleanup();
    native = true;
    show();
    expect(screen.getByTestId('pg-backup-auto').textContent).toContain('Documents/Manhaji');
  });

  it('saves every record in one file named by the day', async () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'احفظ نسخة في ملف', hidden: true }));
    await waitFor(() => expect(screen.getByTestId('pg-backup-msg').textContent).toBe('حُفظت النسخة الاحتياطية.'));
    const [name, text] = send.mock.calls[0]!;
    expect(name).toBe('manhaji-backup-2026-12-15.json');
    expect(JSON.parse(text).records).toEqual({ 'day.2026-12-14': { fajr_fard: true } });
  });

  it('says nothing when the share menu is closed, and says so when the file could not be saved', async () => {
    show();
    send.mockResolvedValueOnce('cancelled');
    fireEvent.click(screen.getByRole('button', { name: 'احفظ نسخة في ملف', hidden: true }));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId('pg-backup-msg')).toBeNull();
    send.mockResolvedValueOnce('failed');
    fireEvent.click(screen.getByRole('button', { name: 'احفظ نسخة في ملف', hidden: true }));
    await waitFor(() => expect(screen.getByTestId('pg-backup-msg').textContent).toBe('تعذّر حفظ الملف هنا.'));
  });

  it('turns away a file that is not a backup, and changes nothing', async () => {
    const { store } = show();
    pick('{"hello":1}');
    await waitFor(() => expect(screen.getByTestId('pg-backup-msg').textContent).toBe('هذا الملف ليس نسخة احتياطية من منهاجي.'));
    expect(loadMarks(store, MON)).toEqual({ fajr_fard: true });
  });

  it('shows a v23 file’s date and days first; «إلغاء» keeps the data', async () => {
    const { store, reload } = show();
    pick(v23);
    const ask = await screen.findByTestId('pg-backup-ask');
    expect(ask.textContent).toContain('سيستبدل هذا بياناتك الحالية');
    expect(ask.textContent).toContain('من منهاجي القديم');
    expect(ask.textContent).toContain('2026-12-10');
    expect(ask.textContent).toContain('أيام مسجّلة: 2');
    fireEvent.click(screen.getByRole('button', { name: 'إلغاء', hidden: true }));
    expect(screen.queryByTestId('pg-backup-ask')).toBeNull();
    expect(loadMarks(store, MON)).toEqual({ fajr_fard: true });
    expect(reload).not.toHaveBeenCalled();
  });

  it('«استرجع» replaces the data and starts the app again; «تراجع» puts it back', async () => {
    const { store, reload, view } = show();
    pick(v23);
    await screen.findByTestId('pg-backup-ask');
    fireEvent.click(screen.getByRole('button', { name: 'استرجع', hidden: true }));
    expect(reload).toHaveBeenCalledTimes(1);
    expect(loadMarks(store, MON)).toEqual({});
    expect(loadMarks(store, new Date(2026, 11, 9, 12))).toEqual({ isha_fard: true });
    // After the app starts again, the card offers the undo.
    view.unmount();
    render(<BackupCard store={store} now={() => NOW} onReload={reload} />);
    fireEvent.click(screen.getByRole('button', { name: 'تراجع عن آخر استرجاع', hidden: true }));
    expect(reload).toHaveBeenCalledTimes(2);
    expect(loadMarks(store, MON)).toEqual({ fajr_fard: true });
  });
});
