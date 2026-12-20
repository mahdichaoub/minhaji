// D-ALERTS-3: «التنبيهات على الهاتف» says how many alerts the phone holds, the next one, and what happened at the last
// one, so a screenshot tells why an alert did not come.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { reminderWords } from '../../src/content';
import { alertReportLines } from '../../src/core/adhan';

const now = new Date(2026, 11, 20, 16, 0);
describe('D-ALERTS-3: alert lines', () => {
  it('names the count and the next alert with its time', () => {
    const r = alertReportLines({ alertCount: 7, alertNextAt: new Date(2026, 11, 20, 16, 45).getTime(), alertNextTitle: 'لم تسجّل صلاة العصر بعد' }, now, reminderWords);
    expect(r.next).toContain('7');
    expect(r.next).toContain('«لم تسجّل صلاة العصر بعد»');
    expect(r.next).toContain('اليوم');
    expect(r.next).toContain('16:45');
  });
  it('says when the phone holds none, and when no alert has come yet', () => {
    const r = alertReportLines({ alertCount: 0 }, now, reminderWords);
    expect(r.next).toBe(reminderWords.alert_none);
    expect(r.last).toBe(reminderWords.alert_last_never);
  });
  it('says the last alert was shown, or blocked because notifications are off', () => {
    const at = new Date(2026, 11, 20, 15, 30).getTime();
    expect(alertReportLines({ alertLast: 'shown', alertLastAt: at }, now, reminderWords).last).toContain('ظهر');
    expect(alertReportLines({ alertLast: 'off', alertLastAt: at }, now, reminderWords).last).toContain('متوقفة');
    expect(alertReportLines({ alertLast: 'off', alertLastAt: at }, now, reminderWords).last).toContain('15:30');
  });
  it('the phone records the outcome of each alert and the alerts it holds', () => {
    const dir = 'android/app/src/main/java/com/mahdicorp/manhaji/adhan/';
    expect(readFileSync(dir + 'AlertNotice.java', 'utf8')).toMatch(/notify\(id, n\);\s*AdhanScheduler\.noteAlert\(c, shownOn\(c, ch\) \? "shown" : "off"\);/);
    expect(readFileSync(dir + 'AdhanScheduler.java', 'utf8')).toMatch(/putInt\(KEY_ALERT_COUNT, alerts\)/);
    expect(readFileSync(dir + 'AdhanPlugin.java', 'utf8')).toMatch(/r\.put\("alertLast"/);
  });
});
