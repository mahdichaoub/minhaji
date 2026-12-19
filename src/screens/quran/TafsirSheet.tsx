// The tafsir of one ayah (D-TAFSIR-1): a sheet that rises when an ayah is tapped in the mushaf. It shows the ayah on
// the mushaf paper, the tafsir chips, the text exactly as QuranEnc.com gives it, its source line (QuranEnc's terms:
// credit the publisher and QuranEnc, show the version) and the previous and next ayah. The texts are in the app and
// load the first time a sheet asks for them (works offline). Back or the dimmed area closes it (R14).
import { useEffect, useState } from 'react';
import { loadTafsir, TAFSIR_IDS, TAFSIR_INFO, type QuranData, type TafsirData, type TafsirId } from '../../content';
import { mushafDigits, stepAyah, type Place } from '../../core/quran';
import { Sheet } from '../../ui';

/** Each tafsir file loads once and is kept for the rest of the visit. */
const cache = new Map<TafsirId, Promise<TafsirData>>();
function tafsir(id: TafsirId): Promise<TafsirData> {
  let p = cache.get(id);
  if (!p) {
    p = loadTafsir(id);
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

export function TafsirSheet({
  q,
  at,
  chosen,
  pageColours,
  onChoose,
  onMove,
  onClose,
}: {
  q: QuranData;
  /** the ayah whose tafsir shows; null = closed */
  at: Place | null;
  chosen: TafsirId;
  /** the mushaf paper's own colours (cream or night), so the ayah looks as on the page */
  pageColours: Record<string, string>;
  onChoose: (id: TafsirId) => void;
  /** the previous or next ayah was asked for */
  onMove: (p: Place) => void;
  onClose: () => void;
}) {
  const [data, setData] = useState<TafsirData | null>(null);
  const [failed, setFailed] = useState(false);
  const open = at != null;

  useEffect(() => {
    if (!open) return;
    let live = true;
    setFailed(false);
    if (data?.id !== chosen) setData(null);
    tafsir(chosen)
      .then((t) => { if (live) setData(t); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, chosen]);

  const p = at ?? { s: 1, a: 1 };
  const surah = q.s[p.s - 1]!;
  const prev = stepAyah(q, p, -1);
  const next = stepAyah(q, p, 1);
  const text = data && data.id === chosen ? data.s[p.s - 1]?.[p.a - 1] ?? null : null;
  const info = TAFSIR_INFO[chosen];

  return (
    <Sheet open={open} title={`تفسير الآية ${p.a} · سورة ${surah.n}`} onClose={onClose}>
      <div className="tf" data-testid="tafsir">
        <p className="tf-ayah" style={pageColours} lang="ar">
          {surah.v[p.a - 1]} <span className="tf-num">﴿{mushafDigits(p.a)}﴾</span>
        </p>
        <div className="tf-chips" role="group" aria-label="اختر التفسير">
          {TAFSIR_IDS.map((id) => (
            <button key={id} type="button" aria-pressed={id === chosen} onClick={() => onChoose(id)}>
              {TAFSIR_INFO[id].short}
            </button>
          ))}
        </div>
        {failed ? (
          <p className="tf-warn" role="alert">تعذّر فتح التفسير الآن. أغلق النافذة وافتحها مرة أخرى.</p>
        ) : text == null ? (
          <p className="tf-wait" role="status">جارٍ فتح التفسير…</p>
        ) : (
          <p className="tf-text" data-testid="tafsir-text">{text}</p>
        )}
        <p className="tf-src">{info.name} · {info.publisher} · عن QuranEnc.com{data && data.id === chosen ? ` · الإصدار ${data.version}` : ''}</p>
        <div className="tf-nav">
          <button type="button" disabled={!prev} onClick={() => prev && onMove(prev)}>الآية السابقة</button>
          <button type="button" className="is-main" disabled={!next} onClick={() => next && onMove(next)}>الآية التالية</button>
        </div>
      </div>
    </Sheet>
  );
}
