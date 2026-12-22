// «إعدادات المصحف»: `opt.quran`, the record the mushaf itself reads: text size, paper, the Name in red, tafsir,
// the automatic reading's speed and the khatma's length, with a live example taken from the Quran file.
import { useEffect, useState, type CSSProperties } from 'react';
import { allahWords, loadQuran, TAFSIR_IDS, TAFSIR_INFO, type QuranData } from '../../content';
import { KHATMA_DAYS, redWords, SIZE_MAX, SIZE_MIN } from '../../core/quran';
import { AUTO_SPEEDS, SPEED_NAMES } from '../../core/quran-auto';
import { loadQuranOptions, saveQuranOptions, type QuranOptions } from '../../storage/quran';
import type { SaveResult, Store } from '../../storage/store';
import { Button, cssVars } from '../../ui';
import { Choices, Section, StepRow, SwitchRow } from './parts';

/** Only the paper's own colours: the page around it keeps the app's look. */
const paper = (theme: QuranOptions['theme']): CSSProperties =>
  Object.fromEntries(Object.entries(cssVars(theme === 'night' ? 'night' : 'light')).filter(([k]) => k.startsWith('--paper'))) as CSSProperties;

export function QuranPrefsPage({ store, saved }: { store: Store; saved: (r: SaveResult) => void }) {
  const [o, setO] = useState<QuranOptions>(() => loadQuranOptions(store));
  const [q, setQ] = useState<QuranData | null>(null);
  const [failed, setFailed] = useState(false);
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed(false);
    loadQuran().then((d) => { if (live) setQ(d); }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [n]);
  const set = (p: Partial<QuranOptions>) => {
    const next = { ...o, ...p };
    setO(next);
    saved(saveQuranOptions(store, next));
  };
  return (
    <>
      <div className="st-paper" style={paper(o.theme)} data-testid="st-paper">
        {failed ? (
          <div role="alert"><p>تعذّر فتح المعاينة، واختياراتك محفوظة.</p><Button onClick={() => setN((x) => x + 1)}>أعد المحاولة</Button></div>
        ) : !q ? <p role="status">جارٍ فتح المعاينة…</p> : (
          <p className="st-ayah" lang="ar" style={{ fontSize: o.size }}>
            {q.s[0]!.v.slice(0, 2).map((v, i) => (
              <span key={i}>{o.red ? redWords(v, allahWords).map((w, j) => <span key={j}>{w.red ? <span className="st-red">{w.w}</span> : w.w} </span>) : `${v} `}</span>
            ))}
          </p>
        )}
      </div>

      <Section title="القراءة" id="st-read">
        <StepRow name="حجم خط المصحف" small="تتسع الصفحة له ما أمكن" value={String(o.size)} less="تصغير الخط" more="تكبير الخط" min={o.size <= SIZE_MIN} max={o.size >= SIZE_MAX}
          onStep={(d) => set({ size: Math.max(SIZE_MIN, Math.min(SIZE_MAX, o.size + d * 2)) })} />
        <Choices name="لون الصفحة" cols={2} items={[['cream', 'كريمي'], ['night', 'ليلي']] as const} value={o.theme} onPick={(theme) => set({ theme })} />
        <SwitchRow name="لفظ الجلالة بالأحمر" on={o.red} onChange={() => set({ red: !o.red })} />
      </Section>

      <Section title="التفسير" id="st-tafsir">
        <Choices name="التفسير عند الضغط على آية" small={TAFSIR_INFO[o.tafsir].name} cols={2} items={TAFSIR_IDS.map((id) => [id, TAFSIR_INFO[id].short] as const)} value={o.tafsir}
          onPick={(tafsir) => set({ tafsir })} />
      </Section>

      <Section title="الختمة والقراءة التلقائية" id="st-khatma">
        <Choices name="مدة الختمة بالأيام" small="يتغيّر ورد اليوم معها، ويبقى ما قرأته" items={KHATMA_DAYS.map((d) => [d, String(d)] as const)} value={o.days} onPick={(days) => set({ days })} />
        <Choices name="سرعة القراءة التلقائية" items={AUTO_SPEEDS.map((s) => [s, SPEED_NAMES[s]] as const)} value={o.speed} onPick={(speed) => set({ speed })} />
      </Section>
    </>
  );
}
