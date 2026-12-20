// D-HOME-CLEAN-1 (Mahdi, 20 Dec 2026): no notification setting over Home. The phone switches live only on
// «الصلاة والتنبيهات» > «التنبيهات على الهاتف»; the app no longer opens the «ليصلك الأذان في وقته» sheet at start.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('D-HOME-CLEAN-1', () => {
  it('the app does not open the phone-switch sheet over Home', () => {
    expect(readFileSync('src/App.tsx', 'utf8')).not.toMatch(/PhoneSetupAsk/);
    expect(readFileSync('src/screens/home/Home.tsx', 'utf8')).not.toMatch(/PhoneSetupAsk|PhoneRemindersCard/);
  });
  it('the phone switches are still on «الصلاة والتنبيهات»', () => {
    expect(readFileSync('src/screens/programme/Programme.tsx', 'utf8')).toMatch(/<PhoneRemindersCard /);
  });
});
