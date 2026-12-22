// S35 step 8 (D-EASY-8, pick 3A): the hour's dhikr is off for someone new, and nobody else's settings change.
import { describe, expect, it } from 'vitest';
import { DEFAULT_ALERTS } from '../../src/core/alerts';
import { loadSettings, openStore, saveSettings, SETTINGS_KEY } from '../../src/storage/programme';
import { createStore, memoryBackend } from '../../src/storage/store';

describe('a calm start for new people only', () => {
  it('new: the hour\'s dhikr is off and everything else as before; nothing is written by opening', () => {
    const b = memoryBackend();
    const { settings } = openStore(createStore(b), true);
    expect(settings).toEqual({ ...loadSettings(createStore(b), true), alerts: { ...DEFAULT_ALERTS, hour: false } });
    expect(b.length).toBe(0);
  });

  it('the first record they make keeps the choice for the next launch, and later defaults still apply', () => {
    const b = memoryBackend();
    openStore(createStore(b)).store.set('opt.quran', { size: 28 });
    const again = openStore(createStore(b), true);
    expect(again.settings.alerts).toEqual({ ...DEFAULT_ALERTS, hour: false });
    expect(again.settings.where).toBe('ask');
    expect(createStore(b).get(SETTINGS_KEY)).toEqual({ alerts: { hour: false } });
  });

  it('turned on by the person, it stays on', () => {
    const b = memoryBackend();
    const { store, settings } = openStore(createStore(b));
    saveSettings(store, { ...settings, alerts: { ...settings.alerts, hour: true } });
    store.set('opt.quran', {});
    expect(openStore(createStore(b)).settings.alerts.hour).toBe(true);
  });

  it('someone with any record keeps every reminder they had, even with no settings saved', () => {
    const b = memoryBackend();
    createStore(b).set('opt.quran', {});
    const { store, settings } = openStore(createStore(b));
    expect(settings.alerts).toEqual(DEFAULT_ALERTS);
    store.set('opt.today', {});
    expect(createStore(b).get(SETTINGS_KEY)).toBeUndefined();
  });
});
