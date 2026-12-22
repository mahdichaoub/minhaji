import { expect, test, type Page } from '@playwright/test';
import { nightByChoice } from './look';

// S34 (D-SET-1): «الإعدادات», every page at the 3 phone sizes, day and night: taps of 48 px (R04), text of 13 px (R05),
// contrast (R06), nothing cut (R10), the back button one step at a time (R14), and values kept after a reload.

const TUE = new Date(2026, 11, 15, 14, 30);
const PAGES = ['alerts', 'place', 'look', 'quran', 'wird', 'backup', 'help'] as const;

async function open(page: Page, look: 'light' | 'night' = 'light', motion: 'reduce' | 'no-preference' = 'reduce') {
  await page.clock.setFixedTime(TUE);
  await page.emulateMedia({ reducedMotion: motion, colorScheme: 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await toSettings(page);
  await page.evaluate(() => document.fonts.ready);
}
async function toSettings(page: Page) {
  await page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name: 'برنامجي' }).click();
  await page.getByRole('button', { name: 'الإعدادات' }).click();
  await expect(page.getByTestId('settings')).toHaveAttribute('data-section', 'home');
}
const section = (page: Page) => page.getByTestId('settings');

/** Everything on the page, scrolled or not: the settings pages scroll down only. */
async function audit(page: Page) {
  return page.evaluate(() => {
    const W = innerWidth;
    const gone = (el: Element) => !!el.closest('[hidden], [inert], [aria-hidden="true"]') || !(el as HTMLElement).checkVisibility();
    const rgb = (c: string) => { const n = (c.match(/[\d.]+/g) ?? []).map(Number); return c.startsWith('color(') ? n.map((v, i) => (i < 3 ? v * 255 : v)) : n; };
    const lum = (c: number[]) => c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; })
      .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i]!, 0);
    const ground = (el: Element): number[] | null => {
      for (let e: Element | null = el; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.backgroundImage !== 'none') return null;
        const c = rgb(s.backgroundColor);
        if (c.length >= 3 && (c.length < 4 || c[3]! >= 0.99)) return c;
      }
      return null;
    };
    const small: string[] = [], tiny: string[] = [], faint: string[] = [], cut: string[] = [];
    const root = document.querySelector('.page[data-page="settings"]')!;
    for (const el of root.querySelectorAll('button:not(.menu-tab), select, summary')) {
      if (gone(el)) continue;
      const r = el.getBoundingClientRect();
      const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30);
      if (r.width < 47.5 || r.height < 47.5) small.push(`${name} ${Math.round(r.width)}×${Math.round(r.height)}`);
      if (r.left < -1 || r.right > W + 1) cut.push(name);
    }
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement!;
      const text = n.textContent!.trim().slice(0, 24);
      if (!text || el.tagName === 'OPTION' || gone(el)) continue;
      const s = getComputedStyle(el);
      if (parseFloat(s.fontSize) < 12.9) tiny.push(`${text} ${s.fontSize}`);
      const range = document.createRange(); range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      if (r.left < -1 || r.right > W + 1) cut.push(`text ${text}`);
      const bg = ground(el);
      if (!bg || el.closest(':disabled')) continue;
      const a = lum(rgb(s.color)), b = lum(bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < 4.5) faint.push(`${text} ${ratio.toFixed(2)}`);
    }
    if (document.documentElement.scrollWidth > W + 1) cut.push('page wider than the phone');
    return { small, tiny, faint, cut };
  });
}
const CLEAN = { small: [], tiny: [], faint: [], cut: [] };
const shot = (page: Page, name: string, project: string) => page.screenshot({ path: `screens/${project}--${name}.jpg`, type: 'jpeg', quality: 85, scale: 'css' });

for (const look of ['light', 'night'] as const) {
  test(`every page is readable, tappable and whole (${look})`, async ({ page }, info) => {
    await open(page, look);
    expect(await audit(page), 'home').toEqual(CLEAN);
    await shot(page, `settings-${look}-home`, info.project.name);
    for (const id of PAGES) {
      await page.getByTestId(`st-go-${id}`).click();
      await expect(section(page)).toHaveAttribute('data-section', id);
      if (id === 'quran') await expect(page.locator('.st-ayah')).toBeVisible();
      await shot(page, `settings-${look}-${id}`, info.project.name);
      // the folds open too
      for (const s of await page.locator('.st-fold > summary').all()) await s.click();
      expect(await audit(page), id).toEqual(CLEAN);
      if (id === 'alerts' || id === 'place') {
        await page.locator('.st-fold').last().scrollIntoViewIfNeeded();
        await shot(page, `settings-${look}-${id}-open`, info.project.name);
      }
      await page.getByRole('button', { name: 'رجوع' }).click();
      await expect(section(page)).toHaveAttribute('data-section', 'home');
    }
  });
}

test('with motion on, the phone\'s back goes page by page: group, list, «برنامجي», Home', async ({ page }) => {
  await open(page, 'light', 'no-preference');
  await page.getByTestId('st-go-look').click();
  await expect(section(page)).toHaveAttribute('data-section', 'look');
  await page.goBack();
  await expect(section(page)).toHaveAttribute('data-section', 'home');
  await page.goBack();
  await expect(page.getByTestId('programme')).toBeVisible();
  await expect(page.getByTestId('settings')).toHaveCount(0);
  await page.goBack();
  await expect(page.getByTestId('home')).toBeVisible();
});

test('look, city and mushaf size stay after the app opens again, and the other pages show them', async ({ page }) => {
  await open(page);
  await page.getByTestId('st-go-look').click();
  await page.getByRole('button', { name: 'ليلي دائماً' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-look', 'night');
  await expect(page.getByTestId('st-saved')).toHaveText('حُفظ ✓');
  await page.getByRole('button', { name: 'رجوع' }).click();
  await page.getByTestId('st-go-place').click();
  await page.getByRole('combobox', { name: 'المدينة' }).selectOption('tanger');
  await page.getByRole('button', { name: 'رجوع' }).click();
  await page.getByTestId('st-go-quran').click();
  await page.getByRole('button', { name: 'تكبير الخط' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-look', 'night');
  await expect(page.locator('.home-city')).toHaveText('طنجة');
  await toSettings(page);
  await expect(page.getByTestId('st-go-place')).toContainText('طنجة');
  await expect(page.getByTestId('st-go-quran')).toContainText('خط 28');
  // the first settings page, on «برنامجي», shows the same values
  await page.getByRole('button', { name: 'رجوع' }).click();
  await page.getByRole('tab', { name: 'الصلاة والتنبيهات' }).click();
  await expect(page.getByRole('combobox', { name: 'المدينة' })).toHaveValue('tanger');
});

test('location allowed: the switch finds the place, says so, and off gives the city back', async ({ page }) => {
  await page.context().grantPermissions(['geolocation']);
  await page.context().setGeolocation({ latitude: 30.4278, longitude: -9.5981 });
  await open(page);
  await page.getByTestId('st-go-place').click();
  const sw = page.getByRole('switch', { name: 'حسب موقعي تلقائياً' });
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('st-here')).toContainText('أكادير');
  await expect(page.getByRole('combobox', { name: 'المدينة' })).toBeDisabled();
  await sw.click();
  await expect(page.getByRole('combobox', { name: 'المدينة' })).toBeEnabled();
});

/** The Android app's bridge, played by the page: what the phone would answer, and every call it gets. */
async function asPhone(page: Page, answers: { location: boolean; allowed: boolean }) {
  await page.addInitScript((a) => {
    const w = window as unknown as Record<string, unknown>;
    const calls: string[] = [];
    w.phoneCalls = calls;
    w.androidBridge = { postMessage() {} };
    const perm = a.allowed ? 'granted' : 'denied';
    const say: Record<string, unknown> = {
      'Adhan.state': { fullScreen: true, exact: true, notifications: a.allowed, battery: false, autostart: false, overlay: false, location: a.location, voice: 'makkah', tone: 'nada',
        nextAt: Date.now() + 3600e3, nextPrayer: 'asr', last: 'played', lastAt: Date.now() - 7200e3, alertCount: 40, alertNextAt: Date.now() + 1800e3, alertNextTitle: 'ذكر الساعة', alertLast: 'shown', alertLastAt: Date.now() - 1800e3 },
      'LocalNotifications.checkPermissions': { display: perm }, 'LocalNotifications.requestPermissions': { display: perm },
      'LocalNotifications.checkExactNotificationSetting': { exact_alarm: 'granted' }, 'LocalNotifications.getPending': { notifications: [] }, 'Adhan.schedule': { count: 40 },
    };
    const m = (names: string) => names.split(' ').map((name) => ({ name, rtype: 'promise' }));
    w.Capacitor = {
      PluginHeaders: [
        { name: 'Adhan', methods: m('schedule testAlerts stop launched launchedOpen state openFullScreenSetting openExactSetting openNotificationSetting openBatterySetting openAutostartSetting openOverlaySetting test ringNow setVoice setTone playTone reminderChannels addListener') },
        { name: 'LocalNotifications', methods: m('checkPermissions requestPermissions checkExactNotificationSetting changeExactNotificationSetting getPending cancel schedule') },
      ],
      nativePromise: (p: string, k: string) => { calls.push(`${p}.${k}`); return Promise.resolve(say[`${p}.${k}`] ?? {}); },
      nativeCallback: () => 'x',
    };
  }, answers);
}

for (const allowed of [true, false]) {
  test(`as on the phone, notifications ${allowed ? 'allowed' : 'refused'}: the page says so and asks for nothing by itself`, async ({ page }, info) => {
    await asPhone(page, { location: allowed, allowed });
    await page.addInitScript(() => localStorage.setItem('manhaji.settings.v1', JSON.stringify({ schemaVersion: 1, savedAt: '2026-12-15T10:00:00.000Z', value: { city: 'marrakech', where: 'city' } })));
    await open(page);
    if (!allowed) await expect(page.getByTestId('st-go-alerts')).toContainText('متوقفة في الهاتف');
    await page.evaluate(() => { (window as unknown as { phoneCalls: string[] }).phoneCalls.length = 0; });
    await page.getByTestId('st-go-alerts').click();
    await expect(page.getByTestId('pg-phone-battery')).toBeVisible();
    await expect(page.getByRole('button', { name: 'فعّل التنبيهات' })).toHaveCount(allowed ? 0 : 1);
    await shot(page, `settings-phone-${allowed ? 'allowed' : 'refused'}`, info.project.name);
    for (const s of await page.locator('.st-fold > summary').all()) await s.click();
    expect(await audit(page)).toEqual(CLEAN);
    await page.getByTestId('st-try').scrollIntoViewIfNeeded();
    await shot(page, `settings-phone-${allowed ? 'allowed' : 'refused'}-try`, info.project.name);
    const calls = await page.evaluate(() => (window as unknown as { phoneCalls: string[] }).phoneCalls);
    expect(calls.filter((c) => /open|test|ring|setVoice|setTone|requestPermissions/i.test(c))).toEqual([]);
    await page.getByRole('button', { name: 'رجوع' }).click();
    await page.getByTestId('st-go-place').click();
    await expect(page.getByTestId('st-place-allowed')).toHaveAttribute('data-ok', String(allowed));
    expect(await audit(page)).toEqual(CLEAN);
  });
}
