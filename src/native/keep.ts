// Keeping the progress safe on the phone (D-KEEP-1). Two things, both only inside the Android app:
// 1. After each save, one copy of every record goes to the app's own files (not the web view's storage, which
//    Android may clear). At launch, if the web view lost every record, they come back from that copy.
// 2. Once a day, a backup file (the same as «احفظ نسخة في ملف») goes to the phone's Documents/Manhaji folder,
//    which stays when the app is removed; the newest 7 are kept. «استرجع من ملف» reads it.
// The Java side is android/app/src/main/java/com/mahdicorp/manhaji/KeepPlugin.java. In a browser nothing runs.
import { registerPlugin } from '@capacitor/core';
import { isPhoneApp } from './reminders';
import { copyOf, readCopy, restoreCopy, watchedBackend, autoBackupName, AUTO_BACKUPS_KEPT } from '../storage/keep';
import { backupText, daysIn, makeBackup } from '../storage/backup';
import type { Backend, Store } from '../storage/store';
import { dayKey } from '../core/time';

export interface KeepPlugin {
  save(o: { text: string }): Promise<void>;
  load(): Promise<{ text?: string }>;
  backup(o: { name: string; text: string; keep: number }): Promise<{ saved: boolean }>;
}
const Keep = registerPlugin<KeepPlugin>('Keep');

/** Wait after a change before the copy is written, so a run of taps writes once. */
export const KEEP_WAIT_MS = 700;

/** At launch, before the app draws: put the records back if the web view lost them all. Never waits over 1.5 s. */
export async function restoreFromPhone(backend?: Backend, plugin: KeepPlugin = Keep): Promise<number> {
  if (!isPhoneApp()) return 0;
  try {
    const into = backend ?? localStorage;
    const r = await Promise.race([plugin.load(), new Promise<{ text?: string }>((ok) => setTimeout(() => ok({}), 1500))]);
    return restoreCopy(into, readCopy(r.text));
  } catch {
    return 0;
  }
}

/** The storage the app saves in, with the phone copy written a moment after each change (and when the app hides). */
export function keptBackend(inner: Backend, plugin: KeepPlugin = Keep, doc: Document = document): Backend {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const write = () => {
    clearTimeout(timer);
    timer = undefined;
    const copy = copyOf(inner, new Date());
    // Never an empty copy: if the web view lost everything, the good copy on the phone must stay.
    if (Object.keys(copy.items).length === 0) return;
    plugin.save({ text: JSON.stringify(copy) }).catch(() => undefined);
  };
  doc.addEventListener('visibilitychange', () => { if (doc.hidden && timer !== undefined) write(); });
  // A first copy at launch, so the records saved before this version are kept too.
  timer = setTimeout(write, KEEP_WAIT_MS);
  return watchedBackend(inner, () => { clearTimeout(timer); timer = setTimeout(write, KEEP_WAIT_MS); });
}

/** Once a day (at launch and when the app comes back into view), the backup file in Documents/Manhaji. */
export function installDailyBackup(store: Store, plugin: KeepPlugin = Keep, doc: Document = document): () => void {
  if (!isPhoneApp()) return () => undefined;
  let done = '';
  const run = () => {
    if (doc.hidden) return;
    const now = new Date();
    const day = dayKey(now);
    if (day === done) return;
    const file = makeBackup(store, now);
    if (daysIn(file.records) === 0) return; // nothing ticked yet: no empty file
    done = day;
    plugin.backup({ name: autoBackupName(now), text: backupText(file), keep: AUTO_BACKUPS_KEPT })
      .then((r) => { if (!r.saved) done = ''; })
      .catch(() => { done = ''; });
  };
  run();
  doc.addEventListener('visibilitychange', run);
  return () => doc.removeEventListener('visibilitychange', run);
}
