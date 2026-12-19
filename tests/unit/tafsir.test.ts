import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadQuran, loadTafsir, TAFSIR_IDS, TAFSIR_INFO } from '../../src/content';
import { stepAyah } from '../../src/core/quran';
import { createStore, memoryBackend } from '../../src/storage/store';
import { DEFAULT_QURAN_OPTIONS, loadQuranOptions, QURAN_OPTIONS_KEY, saveQuranOptions } from '../../src/storage/quran';

// D-TAFSIR-1: the two tafsir files are copied as they are from QuranEnc.com. Any change to a single letter changes
// the fingerprint, so this test fails until the file is fetched again from QuranEnc (never edited by hand).
const FINGERPRINT = {
  muyassar: '48a7803516880ca4c4a46d8774215126c9ab5ba8c2d6a0d138222c0394709e39',
  mukhtasar: '4119bf1fb09cc5cd199a98dc8f92888b0110e8dd6d79e1c3cef11ba49c5806fc',
} as const;

// Al-Fatiha 1:2 as QuranEnc's one-ayah address gives it (api/v1/translation/aya/<edition>/1/2), read on 18 Dec 2026,
// separately from the full download of 19 Dec: the two must agree.
const FATIHA_2 = {
  muyassar:
    'الثناء على الله بصفاته التي كلُّها أوصاف كمال، وبنعمه الظاهرة والباطنة، الدينية والدنيوية، وفي ضمنه أَمْرٌ لعباده أن يحمدوه، فهو المستحق له وحده، وهو سبحانه المنشئ للخلق، القائم بأمورهم، المربي لجميع خلقه بنعمه، ولأوليائه بالإيمان والعمل الصالح.',
  mukhtasar:
    'الثناء الكامل، وجميع أنواع المحامد من صفات الجلال والكمال هي لله وحده دون من سواه؛ إذ هو رب كل شيء وخالقه ومدبره. والعالمون جمع عالَم، وهم كل ما سوى الله تعالى.',
} as const;

describe('tafsir texts (D-TAFSIR-1)', () => {
  it.each(TAFSIR_IDS)('%s is the exact QuranEnc copy (fingerprint)', async (id) => {
    const bytes = readFileSync(`src/content/tafsir-${id}.json`);
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>));
    const sha = [...digest].map((b) => b.toString(16).padStart(2, '0')).join('');
    expect(sha).toBe(FINGERPRINT[id]);
  });

  it.each(TAFSIR_IDS)('%s has one text for every ayah of the 114 surahs', async (id) => {
    const [q, t] = await Promise.all([loadQuran(), loadTafsir(id)]);
    expect(t.id).toBe(id);
    expect(t.s).toHaveLength(114);
    t.s.forEach((surah, i) => {
      expect(surah, `surah ${i + 1}`).toHaveLength(q.s[i]!.v.length);
      for (const text of surah) expect(text.trim().length).toBeGreaterThan(0);
    });
    expect(t.s.flat()).toHaveLength(6236);
  });

  it.each(TAFSIR_IDS)('%s names its source, publisher and version', async (id) => {
    const t = await loadTafsir(id);
    expect(t.source).toContain('QuranEnc.com');
    expect(t.source).toContain(`version ${t.version}`);
    expect(t.name).toBe(TAFSIR_INFO[id].name);
    expect(t.publisher).toBe(TAFSIR_INFO[id].publisher);
    expect(t.needs_review).toBe(false);
  });

  it.each(TAFSIR_IDS)('%s gives Al-Fatiha 1:2 exactly as QuranEnc shows it', async (id) => {
    const t = await loadTafsir(id);
    expect(t.s[0]![1]).toBe(FATIHA_2[id]);
  });
});

describe('D-TAFSIR-1: the chosen tafsir is kept with the page options', () => {
  it('defaults to Al-Muyassar, keeps a known tafsir, drops an unknown one, and old options still load', () => {
    const store = createStore(memoryBackend());
    expect(DEFAULT_QURAN_OPTIONS.tafsir).toBe('muyassar');
    expect(loadQuranOptions(store)).toMatchObject({ tafsir: 'muyassar', tafsirSeen: false });
    saveQuranOptions(store, { ...DEFAULT_QURAN_OPTIONS, tafsir: 'mukhtasar', tafsirSeen: true });
    expect(loadQuranOptions(store)).toMatchObject({ tafsir: 'mukhtasar', tafsirSeen: true });
    store.set(QURAN_OPTIONS_KEY, { ...DEFAULT_QURAN_OPTIONS, tafsir: 'ibn-kathir', tafsirSeen: 'yes' });
    expect(loadQuranOptions(store)).toMatchObject({ tafsir: 'muyassar', tafsirSeen: false });
    // options saved before tafsir (16 Dec 2026, with the speed) load with their own values and the tafsir defaults
    store.set(QURAN_OPTIONS_KEY, { theme: 'night', red: false, size: 30, days: 60, speed: 'fast' });
    expect(loadQuranOptions(store)).toEqual({ theme: 'night', red: false, size: 30, days: 60, speed: 'fast', tafsir: 'muyassar', tafsirSeen: false });
  });
});

describe('D-TAFSIR-1: the next and previous ayah, across surahs', () => {
  it('steps inside a surah, over a surah boundary, and stops at the two ends', async () => {
    const q = await loadQuran();
    expect(stepAyah(q, { s: 1, a: 2 }, 1)).toEqual({ s: 1, a: 3 });
    expect(stepAyah(q, { s: 1, a: 7 }, 1)).toEqual({ s: 2, a: 1 });
    expect(stepAyah(q, { s: 2, a: 1 }, -1)).toEqual({ s: 1, a: 7 });
    expect(stepAyah(q, { s: 2, a: 2 }, -1)).toEqual({ s: 2, a: 1 });
    expect(stepAyah(q, { s: 1, a: 1 }, -1)).toBeNull();
    expect(stepAyah(q, { s: 114, a: 6 }, 1)).toBeNull();
  });
});
