// «ما لم أنجزه اليوم» (MK8, v23 `mlHTML` 2356–2375): what is left today, time by time.
// Past times first in red «فات وقته», then the time now, then the coming ones. A tap on a row opens that act.
import { Fragment } from 'react';
import { leftToday, type DayMarks, type Unit } from '../../core/today';
import type { PeriodId } from '../../core/day';
import { periods } from '../../content';
import { HOUR_TARGET } from '../../core/tasbih';
import { Button, FullView, Icon } from '../../ui';

const TAB = Object.fromEntries(periods.map((p) => [p.id, p.tab])) as Record<PeriodId, string>;
const STATE = {
  past: 'فات وقته · أتمّه إن استطعت',
  now: 'الوقت الحالي',
  next: 'لم يحن بعد',
} as const;

// v23 `mlr` (2371): rows rise one after another, 45 ms apart, the 15th and later together.
const rowsBefore = (secs: ReadonlyArray<{ rows: ReadonlyArray<unknown> }>, i: number) => secs.slice(0, i).reduce((n, x) => n + x.rows.length, 0);

export function LeftTodayView({
  open, units, marks, current, onClose, onNavigate, onOpenAct, onGuide, hour = null,
}: {
  open: boolean;
  units: readonly Unit[];
  marks: DayMarks;
  current: PeriodId;
  onClose: () => void;
  onNavigate: (page: string) => void;
  onOpenAct: (period: PeriodId, unitId: string) => void;
  onGuide: () => void;
  /** the hour dhikr not yet at 100 (S06); its own row, not counted in the acts */
  hour?: { count: number; onOpen: () => void } | null;
}) {
  if (!open) return null;
  const l = leftToday(units, marks, current);
  const { done, total, left, pastTime, percent } = l.counts;
  const hourRow = hour && (
    <section className="left-hour" aria-labelledby="ls-hour">
      <h3 id="ls-hour" className="left-head"><b>ذكر الساعة</b><span className="left-state">{STATE.now}</span></h3>
      <ul className="left-rows">
        <li>
          <button type="button" className="left-row" onClick={hour.onOpen} data-testid="left-hour">
            <span className="left-txt">
              <b>ذكر هذه الساعة</b>
              <small>{`${hour.count} من ${HOUR_TARGET}`}</small>
            </span>
            {hour.count > 0 && <i className="left-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, hour.count)}%` }} /></i>}
            <Icon name="next" size={20} aria-hidden="true" />
          </button>
        </li>
      </ul>
    </section>
  );
  return (
    <FullView open title="ما لم أنجزه اليوم" onClose={onClose} onNavigate={onNavigate}>
      <div className="left-today" data-testid="left-today">
        {left === 0 ? (
          <>
            <p className="tk-done-all" role="status">بارك الله فيك، لم يبقَ شيء اليوم.</p>
            {hourRow}
          </>
        ) : (
          <>
            <section className="card left-sum" aria-label="الملخّص">
              <div className="left-ring" role="img" aria-label={`أنجزت ${done} من ${total}`} style={{ ['--p' as string]: percent }}>
                <span><b className="num">{percent}</b><small>%</small></span>
              </div>
              <div>
                <p className="title">{`باقي ${left} عمل من ${total}`}</p>
                {pastTime > 0 && <p className="left-past">{`منها ${pastTime} فات وقتها`}</p>}
                <p className="mute small">اضغط على أي عمل لتنجزه مباشرة</p>
              </div>
            </section>
            <Button kind="gold" onClick={onGuide} aria-label="ابدأ الإرشاد خطوة بخطوة">▶ ابدأ</Button>
            {l.sections.map((s, si) => (
              <Fragment key={s.period}>
              <section className={`left-sec is-${s.state}`} aria-labelledby={`ls-${s.period}`}>
                <h3 id={`ls-${s.period}`} className="left-head">
                  <b>{TAB[s.period]}</b>
                  <span className="left-state">{STATE[s.state]}</span>
                  <span className="num left-n">{s.counts.left}</span>
                </h3>
                <ul className="left-rows">
                  {s.rows.map((r, ri) => (
                    <li key={r.itemId}>
                      <button type="button" className={`left-row ${r.fard ? 'is-fard' : ''}`} onClick={() => onOpenAct(s.period, r.unitId)}
                        style={{ ['--i' as string]: Math.min(rowsBefore(l.sections, si) + ri, 14) }}>
                        <span className="left-txt">
                          <b>{r.title}</b>
                          {r.sub && <small>{r.sub}</small>}
                        </span>
                        {r.percent > 0 && <i className="left-bar" aria-hidden="true"><i style={{ width: `${r.percent}%` }} /></i>}
                        <Icon name="next" size={20} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
              {s.state === 'now' && hourRow}
              </Fragment>
            ))}
            {!l.sections.some((s) => s.state === 'now') && hourRow}
          </>
        )}
      </div>
    </FullView>
  );
}
