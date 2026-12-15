// @vitest-environment jsdom
// S15: the backup file goes out by the phone's share menu in the app, and downloads in a browser.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fs = { writeFile: vi.fn() };
const share = { share: vi.fn() };
let native = true;
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => native } }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: {} }));
vi.mock('@capacitor/filesystem', () => ({ Filesystem: fs, Directory: { Cache: 'CACHE' }, Encoding: { UTF8: 'utf8' } }));
vi.mock('@capacitor/share', () => ({ Share: share }));

const { sendBackupFile } = await import('../../src/native/backup-file');

beforeEach(() => {
  native = true;
  fs.writeFile.mockReset().mockResolvedValue({ uri: 'file:///cache/manhaji-backup-2026-12-15.json' });
  share.share.mockReset().mockResolvedValue({});
});

describe('native/backup-file (S15)', () => {
  it('in the app: writes the file to the cache and opens the share menu with it', async () => {
    expect(await sendBackupFile('manhaji-backup-2026-12-15.json', '{"a":1}')).toBe('sent');
    expect(fs.writeFile).toHaveBeenCalledWith({ path: 'manhaji-backup-2026-12-15.json', data: '{"a":1}', directory: 'CACHE', encoding: 'utf8' });
    expect(share.share).toHaveBeenCalledWith({
      title: 'manhaji-backup-2026-12-15.json', files: ['file:///cache/manhaji-backup-2026-12-15.json'], dialogTitle: 'احفظ نسختك الاحتياطية',
    });
  });

  it('in the app: a closed share menu is not an error; a file that cannot be written is', async () => {
    share.share.mockRejectedValueOnce(new Error('Share canceled'));
    expect(await sendBackupFile('f.json', '{}')).toBe('cancelled');
    fs.writeFile.mockRejectedValueOnce(new Error('disk'));
    expect(await sendBackupFile('f.json', '{}')).toBe('failed');
  });

  it('in a browser: downloads the file, and uses no phone package', async () => {
    native = false;
    const url = vi.fn(() => 'blob:x');
    Object.assign(URL, { createObjectURL: url, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    expect(await sendBackupFile('manhaji-backup-2026-12-15.json', '{}')).toBe('sent');
    expect(click).toHaveBeenCalledTimes(1);
    expect((click.mock.instances[0] as unknown as HTMLAnchorElement).download).toBe('manhaji-backup-2026-12-15.json');
    expect(fs.writeFile).not.toHaveBeenCalled();
    expect(share.share).not.toHaveBeenCalled();
  });
});
