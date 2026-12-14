import { describe, expect, it } from 'vitest';
import { inWords, nextPrayerWords } from '../../src/core/time-words';

const min = 60000;

describe('R13: countdown words never say 0 minutes', () => {
  it('hours and minutes', () => {
    expect(inWords(65 * min)).toBe('بعد 1 س 5 د');
    expect(inWords(120 * min)).toBe('بعد 2 س');
    expect(inWords(7 * min)).toBe('بعد 7 د');
    expect(inWords(6.2 * min)).toBe('بعد 7 د'); // rounds up, never says less than is left
  });
  it('under one minute: the time has come', () => {
    expect(inWords(59 * 1000)).toBe('');
    expect(nextPrayerWords('dhuhr', 59 * 1000)).toBe('حان وقت الظهر');
    expect(nextPrayerWords('dhuhr', 0)).toBe('حان وقت الظهر');
    expect(nextPrayerWords('isha', 25 * min)).toBe('العشاء بعد 25 د');
  });
  it('no output ever contains «0 د» or «0 س»', () => {
    for (let s = 0; s < 3 * 3600; s += 7) {
      const w = nextPrayerWords('asr', s * 1000);
      expect(w, `${s}s`).not.toMatch(/(^|\s)0 [دس]/);
    }
  });
});
