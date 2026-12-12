// Baseline: one test (or more) per item on docs/features-must-keep.md.
// These run against the v23 app as it is today. During Step B every move must keep them green.
import { expect, test } from '@playwright/test';
import { DAY, dayBefore, deckIndex, goTo, openApp } from './helpers';

const body = (p: import('@playwright/test').Page) => p.locator('body');

test.describe('MK1 navigation: left pull-out menu everywhere except Home', () => {
  test('Home keeps its horizontal bar, no pull-out button', async ({ page }) => {
    await openApp(page);
    await expect(body(page)).not.toHaveClass(/\bnavmin\b/);
    await expect(page.locator('#navFab')).toBeHidden();
    const box = await page.locator('nav.nav').boundingBox();
    expect(box && box.width > box.height).toBeTruthy();
  });

  for (const v of ['today', 'lib', 'dash', 'set'] as const) {
    test(`page "${v}" uses the pull-out menu`, async ({ page }) => {
      await openApp(page);
      await goTo(page, v);
      await expect(body(page)).toHaveClass(/\bnavmin\b/);
      await expect(page.locator('#navFab')).toBeVisible();
      await page.locator('#navFab').click();
      await expect(body(page)).toHaveClass(/\bnavopen\b/);
    });
  }

  test('full-screen screens get the pull-out menu, even from Home', async ({ page }) => {
    await openApp(page);
    await page.locator('#qLink').click();
    await expect(page.locator('#qv')).toBeVisible();
    await expect(body(page)).toHaveClass(/\bnavmin\b/);
    await expect(page.locator('#navFab')).toBeVisible();
  });
});

test.describe('MK2 Home alerts and eve reminders', () => {
  test('missed prayers yesterday raise an alert on Home', async ({ page }) => {
    const y = dayBefore(DAY.tuesday);
    await openApp(page, { date: DAY.tuesday, state: { d: { [y]: { duha: true } }, start: y } });
    await expect(page.locator('#remBox .al.d')).toContainText('لم تُسجَّل أمس');
  });

  test('eve of Friday: reminder on Thursday', async ({ page }) => {
    await openApp(page, { date: DAY.thursday });
    await expect(page.locator('#remBox')).toContainText('غداً الجمعة');
  });

  test('no Friday reminder on Tuesday', async ({ page }) => {
    await openApp(page, { date: DAY.tuesday });
    await expect(page.locator('#remBox')).not.toContainText('غداً الجمعة');
  });

  test('eve of a fasting day: reminder on Sunday before Monday', async ({ page }) => {
    await openApp(page, { date: DAY.sunBeforeMonday });
    await expect(page.locator('#remBox')).toContainText('غداً الإثنين');
    await expect(page.locator('#remBox')).toContainText('انوِ الصيام');
  });

  test('no fasting reminder in Ramadan', async ({ page }) => {
    await openApp(page, { date: DAY.ramadanSunday });
    await expect(page.locator('#remBox')).not.toContainText('انوِ الصيام');
  });
});

test.describe('MK3 vertical task list, Friday and fasting items', () => {
  test('tasks show as one vertical list', async ({ page }) => {
    await openApp(page);
    await goTo(page, 'today');
    await expect(body(page)).toHaveClass(/\btlist\b/);
    const rows = page.locator('#vlist .panel > .it');
    await expect(rows.nth(2)).toBeVisible();
    const a = (await rows.nth(0).boundingBox())!;
    const b = (await rows.nth(1).boundingBox())!;
    expect(b.y).toBeGreaterThan(a.y + a.height - 2);
    expect(Math.abs(b.x - a.x)).toBeLessThan(4);
  });

  const has = async (page: import('@playwright/test').Page, date: string, id: string) => {
    await openApp(page, { date });
    await goTo(page, 'today');
    await expect(page.locator('#vlist .panel')).toBeVisible();
    return page.locator(`#vlist [data-k="${id}"]`).count();
  };

  test('Friday: Surat al-Kahf task on Friday', async ({ page }) => {
    expect(await has(page, DAY.friday, 'kahf_d')).toBe(1);
  });
  test('Friday items hidden on other days', async ({ page }) => {
    expect(await has(page, DAY.tuesday, 'kahf_d')).toBe(0);
  });
  test('fasting task on Monday', async ({ page }) => {
    expect(await has(page, DAY.monday, 'siyam')).toBe(1);
  });
  test('no fasting task on Tuesday', async ({ page }) => {
    expect(await has(page, DAY.tuesday, 'siyam')).toBe(0);
  });
  test('fasting task on a white day (15th hijri)', async ({ page }) => {
    expect(await has(page, DAY.whiteDaySaturday, 'siyam')).toBe(1);
  });
  test('no fasting task in Ramadan, even on Monday', async ({ page }) => {
    expect(await has(page, DAY.ramadanMonday, 'siyam')).toBe(0);
  });
});

test('MK4 adhkar are never duplicated inside a period', async ({ page }) => {
  await openApp(page);
  await goTo(page, 'today');
  const tabs = page.locator('#vmenu .tab');
  const n = await tabs.count();
  expect(n).toBeGreaterThanOrEqual(5);
  for (let i = 0; i < n; i++) {
    const p = await tabs.nth(i).getAttribute('data-p');
    await tabs.nth(i).click();
    await expect(page.locator('#vmenu .tab').nth(i)).toHaveAttribute('aria-selected', 'true');
    const ids = await page.locator('#vlist .panel [data-k]').evaluateAll((els) => els.map((e) => e.getAttribute('data-k')));
    const dup = ids.filter((x, j) => ids.indexOf(x) !== j);
    expect(dup, `duplicates in period ${p}`).toEqual([]);
  }
});

test.describe('MK5 guided mode, auto-advance, card flip', () => {
  test('«ابدأ» starts and ends guided mode', async ({ page }) => {
    await openApp(page);
    await goTo(page, 'today');
    await page.locator('#vToday [data-a="gstart"]').click();
    await expect(body(page)).toHaveClass(/\bguided\b/);
    await expect(page.locator('#gbar .gdt')).toContainText('من');
    await page.locator('#gbar [data-a="gend"]').click();
    await expect(body(page)).not.toHaveClass(/\bguided\b/);
  });

  test('auto-advance: after a task is done the next one is highlighted', async ({ page }) => {
    await openApp(page);
    await goTo(page, 'today');
    const row = page.locator('#vlist .panel > .it:not(.ok):not(.grp)').filter({ has: page.locator(':scope > .row > button.ck') }).first();
    const id = await row.getAttribute('data-k');
    await row.locator(':scope > .row > button.ck').click();
    const hl = page.locator('#vlist .it.hl');
    await expect(hl.first()).toBeVisible({ timeout: 4000 });
    expect(await hl.first().getAttribute('data-k')).not.toBe(id);
  });

  test('card flip: finishing the current card turns to the next card', async ({ page }) => {
    await openApp(page);
    await goTo(page, 'today');
    await page.locator('#vToday [data-a="gstart"]').click();
    await expect(body(page)).toHaveClass(/\bguided\b/);
    await page.waitForTimeout(1500); // guided mode settles on the first open card
    const i = await deckIndex(page, '#list');
    const card = page.locator('#list > .dc').nth(i);
    await card.locator('.bigc, .dok').first().click();
    await expect.poll(() => deckIndex(page, '#list'), { timeout: 5000 }).toBeGreaterThan(i);
  });
});

test('MK6 coach reader opens full screen and writes the message word by word', async ({ page }) => {
  const msg = 'بارك الله فيك على صلاتك اليوم، واصل على ورد الصباح. «إن مع العسر يسرا» سورة الشرح';
  await openApp(page, { coach: msg });
  await goTo(page, 'dash');
  await page.locator('#vDash [data-a="coach"]:visible').first().click();
  const v = page.locator('#crv');
  await expect(v).toBeVisible();
  const box = (await v.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.width).toBeGreaterThanOrEqual(vp.width - 1);
  expect(box.height).toBeGreaterThanOrEqual(vp.height - 1);
  await expect(page.locator('#crBody span.w').nth(4)).toBeAttached();
  await expect(v).toHaveClass(/\bcrdone\b/, { timeout: 15000 });
  await expect(page.locator('#crBody')).toContainText('سورة الشرح');
});

test.describe('MK7 hour dhikr', () => {
  test('counter of 100 per hour counts each tap', async ({ page }) => {
    await openApp(page);
    await goTo(page, 'today');
    const bead = page.locator('#vlist [data-a="hz"]');
    await expect(bead).toContainText('100');
    await expect(bead.locator('b')).toHaveText('0');
    await bead.click();
    await expect(page.locator('#vlist [data-a="hz"] b')).toHaveText('1');
  });

  test('hour dhikr is a category in the tasbih screen', async ({ page }) => {
    await openApp(page);
    await goTo(page, 'today');
    await page.locator('#vlist [data-a="tshzo"]').click();
    await expect(page.locator('#tsbv')).toBeVisible();
    await expect(page.locator('#tsChips .tshzc')).toHaveAttribute('aria-pressed', 'true');
  });
});

test('MK8 «ما لم أنجزه اليوم» lists open tasks and a tap opens the task', async ({ page }) => {
  await openApp(page);
  await page.locator('#remBox [data-a="mlopen"]').click();
  await expect(page.locator('#mlv')).toBeVisible();
  const rows = page.locator('#mlBody .mlr');
  expect(await rows.count()).toBeGreaterThan(0);
  await rows.first().click();
  await expect(page.locator('#mlv')).toBeHidden();
  await expect(page.locator('#vToday')).toHaveAttribute('aria-hidden', 'false');
});

test.describe('MK9 Quran offline with bookmarks, 40 Nawawi', () => {
  test('Quran opens and a 2-second hold saves the place', async ({ page }) => {
    await openApp(page);
    await page.locator('#qLink').click();
    const ay = page.locator('#qBody .ay').first();
    await expect(ay).toBeVisible({ timeout: 20000 });
    const b = (await ay.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(2400);
    await page.mouse.up();
    const pos = await page.evaluate(() => JSON.parse(localStorage.getItem('manhaj.v1') || '{}').qpos);
    expect(pos && pos.s).toBeGreaterThanOrEqual(1);
  });

  test('40 Nawawi opens with the first hadith', async ({ page }) => {
    await openApp(page);
    await page.locator('[data-a="nwopen"]').first().click({ force: true });
    await expect(page.locator('#nwv')).toBeVisible();
    await expect(page.locator('#nwBody')).toContainText('إنما الأعمال بالنيات', { timeout: 20000 });
  });
});

test('MK10 Nour design tokens and right-to-left page', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  const t = await page.evaluate(() => {
    const s = getComputedStyle(document.documentElement);
    return { deep: s.getPropertyValue('--deep').trim(), em: s.getPropertyValue('--em'), sf: s.getPropertyValue('--sf') };
  });
  expect(t.deep).toBe('#1d4a42');
  expect(t.em).toContain('#1b6b5c');
  expect(t.sf).toContain('#d98314');
});

test('app starts with no script errors, offline fonts', async ({ page }) => {
  const errors = await openApp(page);
  await page.waitForTimeout(3500); // idle loaders for Quran and Nawawi
  expect(errors).toEqual([]);
});
