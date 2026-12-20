// D-WAKE-1: the reminders ride the adhan's alarm plan as alerts (screen lit, full screen when locked), each with the
// sound channel chosen on «التنبيهات»; the adhans stay adhans.
import { describe, expect, it } from 'vitest';
import { alertAlarms, splitAdhan } from '../../src/native/adhan';

describe('D-WAKE-1: alerts in the phone alarm plan', () => {
  const list = [
    { id: 101, at: 1000, title: 'أذان', body: 'b', prayer: 'dhuhr' as const },
    { id: 102, at: 2000, title: 'لم تسجّل', body: 'c', kind: 'ends' as const },
  ];
  it('keeps the adhan as an adhan and turns every other reminder into an alert with the chosen sound', () => {
    const { alarms, rest } = splitAdhan(list);
    expect(alarms.map((a) => a.id)).toEqual([101]);
    expect(alertAlarms(rest, 'rem_vibrate')).toEqual([{ id: 102, at: 2000, title: 'لم تسجّل', body: 'c', kind: 'alert', channel: 'rem_vibrate' }]);
  });
});
