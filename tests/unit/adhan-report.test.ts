// D-REMIND-3: the card says when the next adhan is set on the phone, and what happened at the last one.
import { describe, expect, it } from 'vitest';
import { reminderWords as RW } from '../../src/content';
import { adhanReportLines } from '../../src/core/adhan';

const now = new Date(2026, 11, 20, 13, 0);
const at = (h: number, m: number, d = 20) => new Date(2026, 11, d, h, m).getTime();

describe('D-REMIND-3: adhan report on the phone card', () => {
  it('names the next adhan, today or tomorrow, and warns when it may be late', () => {
    expect(adhanReportLines({ nextAt: at(15, 42), nextPrayer: 'asr', exact: true }, now, RW).next).toBe('الأذان القادم: العصر، اليوم الساعة 15:42');
    expect(adhanReportLines({ nextAt: at(6, 50, 21), nextPrayer: 'fajr', exact: true }, now, RW).next).toContain('غداً الساعة 06:50');
    expect(adhanReportLines({ nextAt: at(15, 42), nextPrayer: 'asr', exact: false }, now, RW).next).toContain(RW.next_late);
  });

  it('says when no adhan is set (none, or only a past one, or an unknown prayer)', () => {
    expect(adhanReportLines({ exact: true }, now, RW).next).toBe(RW.next_none);
    expect(adhanReportLines({ nextAt: at(12, 0), nextPrayer: 'dhuhr', exact: true }, now, RW).next).toBe(RW.next_none);
    expect(adhanReportLines({ nextAt: at(15, 0), nextPrayer: 'x', exact: true }, now, RW).next).toBe(RW.next_none);
  });

  it('says what happened at the last adhan, with its time; nothing before the first', () => {
    expect(adhanReportLines({ exact: true, last: 'played', lastAt: at(12, 31) }, now, RW).last).toBe('آخر أذان (12:31): صدح الأذان');
    expect(adhanReportLines({ exact: true, last: 'silent', lastAt: at(12, 31) }, now, RW).last).toContain('الصامت');
    expect(adhanReportLines({ exact: true, last: 'blocked', lastAt: at(12, 31) }, now, RW).last).toContain('منع الهاتف');
    expect(adhanReportLines({ exact: true, last: 'error', lastAt: at(12, 31) }, now, RW).last).toContain('تعذّر');
    expect(adhanReportLines({ exact: true, last: '' }, now, RW).last).toBeNull();
  });
});
