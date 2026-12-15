// Sending the backup file out (step S15). In the Android app the file is written to the app's cache and handed to
// the phone's share menu (Drive, WhatsApp, mail…), since a web download does nothing there. In a browser it downloads
// like v23 (reference/v23/index.html 2309–2311). The two phone packages load only inside the Android app.
import { isPhoneApp } from './reminders';

export type SendResult = 'sent' | 'cancelled' | 'failed';

export async function sendBackupFile(name: string, text: string): Promise<SendResult> {
  if (isPhoneApp()) {
    let uri: string;
    try {
      const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
      uri = (await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })).uri;
    } catch {
      return 'failed';
    }
    try {
      const { Share } = await import('@capacitor/share');
      await Share.share({ title: name, files: [uri], dialogTitle: 'احفظ نسختك الاحتياطية' });
      return 'sent';
    } catch {
      // Closing the share menu without choosing comes back as an error.
      return 'cancelled';
    }
  }
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return 'sent';
  } catch {
    return 'failed';
  }
}
