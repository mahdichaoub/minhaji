// «ذكر هذه الساعة» at the top of the list (S06, v23 1745 + `hzBtn` 1454): the hour's dhikr, its virtue,
// a small counter to 100 saved with the tasbih day, and «المسبحة» to count it on the big counter.
import type { Dhikr } from '../../content';
import { HOUR_TARGET } from '../../core/tasbih';
import { Icon } from '../../ui';

export function HourCard({ dhikr, count, onTap, onTasbih }: {
  dhikr: Dhikr;
  count: number;
  onTap: () => void;
  onTasbih: () => void;
}) {
  const full = count >= HOUR_TARGET;
  const p = Math.min(100, (count / HOUR_TARGET) * 100);
  return (
    <section className="card tk-hour" aria-labelledby="tk-hour-h" data-testid="hour-card">
      <div className="tk-hour-tx">
        <small id="tk-hour-h">ذكر هذه الساعة</small>
        <p className="tk-hour-dk">{dhikr.t}</p>
        <p className="tk-hour-f">{dhikr.f}{dhikr.source ? <small> ({dhikr.source})</small> : null}</p>
      </div>
      <div className="tk-hour-act">
        <button
          type="button"
          className={`tk-hour-bead ${full ? 'is-full' : ''}`}
          style={{ ['--p' as string]: p.toFixed(1) }}
          onClick={onTap}
          aria-label={`ذكر هذه الساعة: اضغط مع كل ذكر، ${count} من ${HOUR_TARGET}`}
          data-testid="hour-bead"
        >
          <span><b className="num">{count}</b><small>{full ? 'تمّ' : `من ${HOUR_TARGET}`}</small></span>
        </button>
        <button type="button" className="tk-hour-ts" onClick={onTasbih} aria-label="عدّ ذكر الساعة في المسبحة">
          <Icon name="tasbih" size={20} />
          <span>المسبحة</span>
        </button>
      </div>
    </section>
  );
}
