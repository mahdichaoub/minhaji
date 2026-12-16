// «برنامج الوقت» and «اليوم كاملاً»: the day plan as a timeline (step S30), v23 `tlHTML` (reference/v23/index.html
// 1728–1731, CSS 609–620): the start time, a dot on a line in the part's colour, then a box with a tick (parts and
// work only), the name, «من HH:MM إلى HH:MM · N دقيقة» and its line, and «الفضل» when the block has a virtue.
import type { CSSProperties } from 'react';
import { canTick, hm, type BlockCat, type PlanBlock } from '../../core/plan';
import type { DayMarks } from '../../core/today';
import { Icon } from '../../ui';
import './plan.css';

/** The CSS colour of a block (tokens: the 6 parts, then prayer, work, free time and bedtime). */
export const blockColor = (cat: BlockCat): string =>
  `var(--${cat === 'salat' || cat === 'work' || cat === 'free' || cat === 'sleep' ? 'pl-' + cat : 'cat-' + cat})`;

export function PlanTimeline({
  blocks, marks, onTick, onFadl,
}: {
  blocks: readonly PlanBlock[];
  marks: DayMarks;
  onTick: (b: PlanBlock) => void;
  onFadl: (b: PlanBlock) => void;
}) {
  return (
    <div className="tl" data-testid="plan-timeline">
      {blocks.map((b) => {
        const chk = canTick(b);
        const ok = chk && !!marks[b.id];
        const inner = (
          <>
            <b>{b.t}</b>
            <small>
              {b.e > b.s ? <>من <bdi dir="ltr">{hm(b.s)}</bdi> إلى <bdi dir="ltr">{hm(b.e)}</bdi> · {b.e - b.s} دقيقة</> : null}
              {b.sub ? ` · ${b.sub}` : ''}
            </small>
          </>
        );
        return (
          <div key={b.id} className={`tlb${ok ? ' ok' : ''}`} data-k={b.id} style={{ '--c': blockColor(b.cat) } as CSSProperties}>
            <span className="tm num">{hm(b.s)}</span>
            <span className="dot" aria-hidden="true" />
            <div className="bx">
              {chk && (
                <button type="button" className={`tk-check tl-ck ${ok ? 'is-done' : ''}`} role="checkbox" aria-checked={ok} aria-label={b.t} onClick={() => onTick(b)}>
                  <Icon name="check" size={20} />
                </button>
              )}
              {b.f ? (
                <button type="button" className="tt tb" aria-haspopup="dialog" onClick={() => onFadl(b)}>
                  {inner}
                  <span className="fchip">الفضل</span>
                </button>
              ) : (
                <div className="tt">{inner}</div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
