// Keeping the progress safe on the phone (D-KEEP-1). Two things, both only inside the Android app:
// 1. After each save, one copy of every record goes to the app's own files (not the web view's storage, which
//    Android may clear). At launch, if the web view lost every record, they come back from that copy.
// 2. One backup file a day (the same as «احفظ نسخة في ملف»), written again when you leave the app after a change
//    (D-BRING-1), goes to the phone's Documents/Manhaji folder, which stays when the app is removed; the newest 7 are kept. «استرجع من ملف» reads it.
// The Java side is android/app/src/main/java/com/mahdicorp/manhaji/KeepPlugin.java. In a browser nothing runs.
import { registerPlugin } from '@capacitor/core';
import { isPhoneApp } from './reminders';
import { copyOf, hasData, mergeCopy, readCopy, restoreCopy, watchedBackend, autoBackupName, AUTO_BACKUPS_KEPT } from '../storage/keep';
import { backupText, hasProgress, makeBackup } from '../storage/backup';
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

/** How long the app waits at launch for the phone's copy before it opens without it. */
export const RESTORE_WAIT_MS = 1500;

/** Set while the phone's copy is still unread, so an app closed before the answer asks again at its next opening. */
const UNREAD = '__manhaji_copy_unread__';

// D-SAFE-1: until the phone's copy was read, nothing is written over it (nor over the day's backup file).
let copyRead = true;
const waiting = new Set<() => void>();
const whenCopyRead = (fn: () => void) => { if (copyRead) fn(); else waiting.add(fn); };
function copyWasRead() {
  copyRead = true;
  const run = [...waiting];
  waiting.clear();
  for (const fn of run) fn();
}

/**
 * At launch, before the app draws: put the records back if the web view lost them all. With records in place there is
 * nothing to wait for. If the phone answers after RESTORE_WAIT_MS, the app is already open and empty: the records come
 * back then, and `restart` opens the app again on them.
 */
export async function restoreFromPhone(backend?: Backend, plugin: KeepPlugin = Keep, restart: () => void = () => window.location.reload()): Promise<number> {
  if (!isPhoneApp()) return 0;
  try {
    const into = backend ?? localStorage;
    const unread = into.getItem(UNREAD) != null;
    if (hasData(into) && !unread) return 0;
    copyRead = false;
    try { into.setItem(UNREAD, '1'); } catch { /* a full storage: this opening still waits for the copy */ }
    const done = () => { into.removeItem(UNREAD); copyWasRead(); };
    let late = false;
    const loading = plugin.load().then(
      (r) => {
        const copy = readCopy(r.text);
        const n = late || unread ? mergeCopy(into, copy) : restoreCopy(into, copy);
        done();
        if (late && n > 0) restart();
        return n;
      },
      () => { done(); return 0; },
    ).catch(() => 0); // the storage refused the records: the phone's copy stays as it is
    const wait = new Promise<number>((ok) => setTimeout(() => { late = true; ok(0); }, RESTORE_WAIT_MS));
    return await Promise.race([loading, wait]);
  } catch {
    return 0;
  }
}

/** The storage the app saves in, with the phone copy written a moment after each change (and when the app hides). */
export function keptBackend(inner: Backend, plugin: KeepPlugin = Keep, doc: Document = document): Backend {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const write = () => whenCopyRead(writeNow);
  const writeNow = () => {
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

/**
 * The day's backup file in Documents/Manhaji: at launch, on a new day, and each time you leave the app after a change
 * (D-BRING-1), so a removed app leaves a file as fresh as its last use.
 */
export function installDailyBackup(store: Store, plugin: KeepPlugin = Keep, doc: Document = document): () => void {
  if (!isPhoneApp()) return () => undefined;
  let day = '', kept = '';
  const run = () => whenCopyRead(runNow);
  const runNow = () => {
    const now = new Date();
    const today = dayKey(now);
    if (!doc.hidden && today === day) return;
    const file = makeBackup(store, now);
    if (!hasProgress(file.records)) return; // nothing done yet: no empty file
    const records = JSON.stringify(file.records);
    if (today === day && records === kept) return;
    day = today;
    kept = records;
    const again = () => { if (kept === records) day = ''; };
    plugin.backup({ name: autoBackupName(now), text: backupText(file), keep: AUTO_BACKUPS_KEPT })
      .then((r) => { if (!r.saved) again(); })
      .catch(again);
  };
  run();
  doc.addEventListener('visibilitychange', run);
  return () => { waiting.delete(runNow); doc.removeEventListener('visibilitychange', run); };
}
