import { expect, test, type Page } from '@playwright/test';
import { asPhone } from './as-phone';
import { nightByChoice } from './look';

// S34 (D-SET-1), S35 step 5 (D-EASY-5): «الإعدادات», one page with chips that jump, at the 3 phone sizes, day and night: taps of 48 px (R04), text of 13 px (R05),
// contrast (R06), nothing cut (R10), the back button one step at a time (R14), and values kept after a reload.

const TUE = new Date(2026, 11, 15, 14, 30);
const PARTS = ['adhan', 'reminders', 'phone', 'place', 'look', 'backup', 'about'] as const;

async function open(page: Page, look: 'light' | 'night' = 'light', motion: 'reduce' | 'no-preference' = 'reduce') {
  await page.clock.setFixedTime(TUE);
  await page.emulateMedia({ reducedMotion: motion, colorScheme: 'light' });
  if (look === 'night') await nightByChoice(page);
  await page.goto('/');
  await toSettings(page);
  await page.evaluate(() => document.fonts.ready);
}
async function toSettings(page: Page) {
  await page.getByTestId('home-gear').click();
  await expect(page.getByTestId('settings')).toHaveAttribute('data-section', 'adhan');
}
const section = (page: Page) => page.getByTestId('settings');

/** Everything on the page, scrolled or not. Only the row of chips may move sideways (tested on its own below). */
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
      if (!el.closest('.st-jump') && (r.left < -1 || r.right > W + 1)) cut.push(name);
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
      if (!el.closest('.st-jump') && (r.left < -1 || r.right > W + 1)) cut.push(`text ${text}`);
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

/** The section's title stands just under the sticky chips. */
async function under(page: Page, id: string) {
  await expect.poll(() => page.evaluate((x) => {
    const bar = document.querySelector('.st-jump')!.getBoundingClientRect();
    const t = document.querySelector(`[data-sec="${x}"] h2`)!.getBoundingClientRect();
    return t.top >= bar.bottom - 1 && t.top < innerHeight - 60;
  }, id), { message: id }).toBe(true);
}

for (const look of ['light', 'night'] as const) {
  test(`every section and page is readable, tappable and whole (${look})`, async ({ page }, info) => {
    await open(page, look);
    expect(await audit(page), 'top').toEqual(CLEAN);
    for (const id of PARTS) {
      await page.getByTestId(`st-go-${id}`).click();
      await expect(section(page)).toHaveAttribute('data-section', id);
      await under(page, id);
      await shot(page, `settings-${look}-${id}`, info.project.name);
    }
    for (const id of ['quran', 'wird'] as const) {
      await page.getByTestId(`st-go-${id}`).click();
      await expect(section(page)).toHaveAttribute('data-section', id);
      if (id === 'quran') await expect(page.locator('.st-ayah')).toBeVisible();
      expect(await audit(page), id).toEqual(CLEAN);
      await shot(page, `settings-${look}-${id}`, info.project.name);
      await page.getByRole('button', { name: 'رجوع' }).click();
      await expect(section(page)).toHaveAttribute('data-section', 'look');
    }
    // the folds open too
    await page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>('.st-fold').forEach((d) => { d.open = true; }));
    expect(await audit(page), 'folds open').toEqual(CLEAN);
  });
}

test('the chips stay on top, the lit one follows the page and is always in sight', async ({ page }) => {
  await open(page);
  const nav = page.getByRole('navigation', { name: 'أقسام الإعدادات' });
  for (const id of PARTS) {
    await page.evaluate((x) => {
      const box = document.querySelector('.st-jump')!.parentElement!;
      let el: HTMLElement | null = box; while (el && el.scrollHeight <= el.clientHeight + 1) el = el.parentElement;
      const t = document.querySelector(`[data-sec="${x}"]`)!.getBoundingClientRect().top - document.querySelector('.st-jump')!.getBoundingClientRect().bottom;
      el!.scrollTop += t + 20;
    }, id);
    await expect(nav).toBeInViewport();
    // the last sections are short: at the end of the page the last chip lights
    if (id !== 'about' && id !== 'backup') await expect(page.getByTestId(`st-go-${id}`)).toHaveAttribute('aria-current', 'true');
  }
  await page.getByTestId('st-go-about').click();
  await expect(page.getByTestId('st-go-about')).toHaveAttribute('aria-current', 'true');
  await expect(page.getByTestId('st-go-about')).toBeInViewport({ ratio: 0.99 });
});

test('with motion on, the phone\'s back goes one step at a time: page, section, Home', async ({ page }) => {
  await open(page, 'light', 'no-preference');
  await page.getByTestId('st-go-look').click();
  await under(page, 'look');
  await page.getByTestId('st-go-quran').click();
  await expect(section(page)).toHaveAttribute('data-section', 'quran');
  await page.goBack();
  await expect(section(page)).toHaveAttribute('data-section', 'look');
  await under(page, 'look');
  await page.goBack();
  await expect(page.getByTestId('settings')).toHaveCount(0);
  await expect(page.getByTestId('home')).toBeVisible();
});

test('look, city and mushaf size stay after the app opens again, and the other pages show them', async ({ page }) => {
  await open(page);
  await page.getByTestId('st-go-look').click();
  await page.getByRole('button', { name: 'ليلي دائماً' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-look', 'night');
  await expect(page.getByTestId('st-saved')).toHaveText('حُفظ ✓');
  await page.getByTestId('st-go-place').click();
  await page.getByRole('combobox', { name: 'المدينة' }).selectOption('tanger');
  await page.getByTestId('st-go-quran').click();
  await page.getByRole('button', { name: 'تكبير الخط' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-look', 'night');
  await expect(page.locator('.home-city')).toHaveText('طنجة');
  await toSettings(page);
  await expect(page.getByRole('combobox', { name: 'المدينة' })).toHaveValue('tanger');
  await expect(page.getByTestId('st-go-quran')).toContainText('خط 28');
  // the first settings page, on «برنامجي», shows the same values
  await page.getByRole('button', { name: 'رجوع' }).click();
  await page.getByRole('navigation', { name: 'الأقسام' }).getByRole('button', { name: 'برنامجي' }).click();
  await page.getByRole('tab', { name: 'الصلاة والتنبيهات' }).click();
  await expect(page.getByRole('combobox', { name: 'المدينة' })).toHaveValue('tanger');
});

test('holding + goes on by itself, and the times above follow', async ({ page }, info) => {
  await page.clock.install({ time: TUE });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await toSettings(page);
  await page.getByTestId('st-go-place').click();
  await page.getByTestId('st-minutes').locator('summary').click();
  const plus = page.getByRole('button', { name: 'العصر بعد دقيقة' });
  await plus.scrollIntoViewIfNeeded();
  const before = await page.getByTestId('st-times').innerText();
  const box = (await plus.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.clock.runFor(1500);
  await page.mouse.up();
  const n = Number((await page.getByTestId('st-off-asr').innerText()).match(/\+(\d+)/)![1]);
  expect(n).toBeGreaterThan(5);
  await page.clock.runFor(1500);
  await expect(page.getByTestId('st-off-asr')).toContainText(`+${n}`);
  expect(await page.getByTestId('st-times').innerText()).not.toBe(before);
  await shot(page, 'settings-minutes', info.project.name);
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

for (const allowed of [true, false]) {
  test(`as on the phone, notifications ${allowed ? 'allowed' : 'refused'}: the page says so and asks for nothing by itself`, async ({ page }, info) => {
    await asPhone(page, { location: allowed, allowed });
    await page.addInitScript(() => localStorage.setItem('manhaji.settings.v1', JSON.stringify({ schemaVersion: 1, savedAt: '2026-12-15T10:00:00.000Z', value: { city: 'marrakech', where: 'city' } })));
    await open(page);
    // refused, or allowed with the battery still limited: the chip says the phone needs a look
    await expect(page.getByRole('button', { name: 'هاتفك، يحتاج انتباهك' })).toHaveCount(1);
    await page.getByTestId('st-voice').scrollIntoViewIfNeeded();
    await shot(page, `settings-phone-${allowed ? 'allowed' : 'refused'}-voice`, info.project.name);
    await page.getByTestId('st-go-reminders').click();
    await shot(page, `settings-phone-${allowed ? 'allowed' : 'refused'}-sounds`, info.project.name);
    await page.getByTestId('st-kinds').scrollIntoViewIfNeeded();
    await page.getByTestId('st-quiet').scrollIntoViewIfNeeded();
    await shot(page, `settings-phone-${allowed ? 'allowed' : 'refused'}-kinds`, info.project.name);
    await page.evaluate(() => { (window as unknown as { phoneCalls: string[] }).phoneCalls.length = 0; });
    await page.getByTestId('st-go-phone').click();
    await expect(page.getByTestId('pg-phone-battery')).toBeVisible();
    await expect(page.getByRole('button', { name: 'أصلح: الإشعارات' })).toHaveCount(allowed ? 0 : 1);
    await shot(page, `settings-phone-${allowed ? 'allowed' : 'refused'}`, info.project.name);
    await page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>('.st-fold').forEach((d) => { d.open = true; }));
    expect(await audit(page)).toEqual(CLEAN);
    await page.getByTestId('st-try').scrollIntoViewIfNeeded();
    await shot(page, `settings-phone-${allowed ? 'allowed' : 'refused'}-try`, info.project.name);
    const calls = await page.evaluate(() => (window as unknown as { phoneCalls: string[] }).phoneCalls);
    expect(calls.filter((c) => /open|test|ring|setVoice|setTone|play|requestPermissions/i.test(c))).toEqual([]);
    await page.getByTestId('st-go-place').click();
    await expect(page.getByTestId('st-place-allowed')).toHaveAttribute('data-ok', String(allowed));
    expect(await audit(page)).toEqual(CLEAN);
  });
}
