// D-PLAY-1: the Google Play pack stays true to the app. The privacy page must cover every permission Android will
// ask for, the app must send nothing over the network, and the store texts must fit Play Console's limits.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(p, 'utf8');
const privacy = read('docs/play/privacy.html');
const listing = read('docs/play/store-listing.md');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe('D-PLAY-1: privacy page', () => {
  it('names every permission the app and its plugins ask Android for', () => {
    const manifests = [
      'android/app/src/main/AndroidManifest.xml',
      'node_modules/@capacitor/local-notifications/android/src/main/AndroidManifest.xml',
      'node_modules/@capacitor/filesystem/android/src/main/AndroidManifest.xml',
      'node_modules/@capacitor/share/android/src/main/AndroidManifest.xml',
    ];
    const perms = new Set(manifests.flatMap((m) => [...read(m).matchAll(/uses-permission android:name="android\.permission\.(\w+)"/g)].map((x) => x[1] ?? "")));
    // each permission and the words that explain it on the page (in English; the Arabic and French say the same)
    const explained: Record<string, RegExp> = {
      INTERNET: /sends nothing to any server except your rough area to a weather service[\s\S]*Weather:.*api\.met\.no/,
      ACCESS_COARSE_LOCATION: /Location:/,
      ACCESS_FINE_LOCATION: /Location:/,
      POST_NOTIFICATIONS: /Notifications:/,
      SCHEDULE_EXACT_ALARM: /adhan and dhikr reminders/,
      USE_EXACT_ALARM: /adhan and dhikr reminders/, // D-REMIND-3
      RECEIVE_BOOT_COMPLETED: /adhan and dhikr reminders/,
      WAKE_LOCK: /adhan and dhikr reminders/,
      USE_FULL_SCREEN_INTENT: /Adhan page:.*even when the phone is locked/,
      FOREGROUND_SERVICE: /plays the adhan recording stored inside it/,
      FOREGROUND_SERVICE_MEDIA_PLAYBACK: /plays the adhan recording stored inside it/,
      SYSTEM_ALERT_WINDOW: /Reminder page:.*over other apps/, // D-ALERTS-5
      VIBRATE: /Reminder page:.*vibrates/, // D-ALERTS-5
      RECORD_AUDIO: /Recitation check \(optional\):.*microphone only while you recite/,
      MODIFY_AUDIO_SETTINGS: /Recitation check \(optional\):.*microphone only while you recite/,
    };
    for (const p of perms) {
      expect(explained[p], `permission ${p} is not covered by the privacy page`).toBeDefined();
      expect(privacy).toMatch(explained[p]!);
    }
  });

  it('is in Arabic, English and French, with the same date', () => {
    for (const l of ['ar', 'en', 'fr']) expect(privacy).toContain(`<section lang="${l}">`);
    expect(privacy).toContain('21 December 2026');
  });

  it('shows a real contact email in every language, with no placeholder left', () => {
    const contacts = [...privacy.matchAll(/<span data-contact>(.*?)<\/span>/g)].map((m) => m[1] ?? '');
    expect(contacts).toHaveLength(3);
    for (const c of contacts) expect(c).toMatch(/mailto:[a-z0-9.]+@[a-z0-9.]+\.[a-z]+/);
    expect(privacy).not.toMatch(/\[(contact email|e-mail de contact|البريد الإلكتروني للتواصل)\]/);
  });

  it('D-WEATHER-1: the weather is the only thing asked from outside, in one file, with the place rounded to about 10 km', () => {
    const asks = files('src').filter((f) => /\.(ts|tsx)$/.test(f) && /CapacitorHttp/.test(read(f)));
    expect(asks.map((f) => f.replaceAll('\\', '/'))).toEqual(['src/native/weather.ts']);
    expect(read('src/native/weather.ts').match(/https:\/\/[^'" ]*weatherapi[^'" ]*/g)).toEqual(['https://api.met.no/weatherapi/locationforecast/2.0/compact']);
    expect(read('src/core/weather.ts')).toContain('toFixed(1)');
    expect(privacy.match(/api\.met\.no/g)).toHaveLength(3); // told in the three languages
    expect(listing).toMatch(/Approximate location/);
  });

  it('matches the code: no other network call, and the place is kept to about 100 m on the phone', () => {
    const code = files('src').filter((f) => /\.(ts|tsx)$/.test(f)).map(read).join('\n');
    expect(code).not.toMatch(/\bfetch\(|XMLHttpRequest|navigator\.sendBeacon|new WebSocket/);
    expect(read('src/core/prayer-times.ts')).toContain('toFixed(3)');
  });
});

describe('D-PLAY-1: store texts fit Play Console', () => {
  const field = (label: string) => [...listing.matchAll(new RegExp(`\\*\\*${label}\\s?:\\*\\*\\s*(.+)`, 'g'))].map((m) => m[1]!.trim());
  it('names are 30 characters or fewer, short descriptions 80 or fewer', () => {
    const names = [...field('Name'), ...field('Nom')];
    const shorts = [...field('Short description'), ...field('Description courte')];
    expect(names).toHaveLength(3);
    expect(shorts).toHaveLength(3);
    for (const n of names) expect([...n].length, n).toBeLessThanOrEqual(30);
    for (const s of shorts) expect([...s].length, s).toBeLessThanOrEqual(80);
  });

  it('full descriptions are 4000 characters or fewer', () => {
    const parts = listing.split(/\*\*(?:Full description|Description complète)\s?:\*\*/).slice(1);
    expect(parts).toHaveLength(3);
    for (const p of parts) expect([...p.split('\n## ')[0]!].length).toBeLessThanOrEqual(4000);
  });
});
