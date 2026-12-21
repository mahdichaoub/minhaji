import { expect, test, type Page } from '@playwright/test';

// D-WEATHER-1: the «الآن» card's 10 pictures. For each one, at the 3 phone sizes: the right picture loads, and every
// line of the card's text reads at 4.5 : 1 or more over the picture itself (the brightest pixel under each line).

const DAY = '2026-12-22';
const CASES = [
  ['fajr', 6, 30, 'clear'], ['morning', 8, 40, 'clear'], ['day', 13, 0, 'clear'], ['asr', 16, 0, 'clear'], ['sunset', 18, 0, 'clear'],
  ['night', 21, 0, 'clear'], ['cloud', 13, 0, 'cloud'], ['cloud-night', 21, 0, 'cloud'], ['rain', 13, 0, 'rain'], ['rain-night', 21, 0, 'rain'],
] as const;

async function open(page: Page, h: number, m: number, kind: string) {
  const now = new Date(2026, 11, 22, h, m);
  await page.addInitScript(({ at, kind }) => {
    const value = { place: '31.6,-8.0', next: at + 3600_000, hours: [{ at: at - 1800_000, kind }] };
    localStorage.setItem('manhaji.weather.v1', JSON.stringify({ schemaVersion: 1, savedAt: new Date(at).toISOString(), value }));
  }, { at: now.getTime(), kind });
  await page.clock.setFixedTime(now);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.goto('/');
  await expect(page.getByTestId('home')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** The lowest contrast of each text part of the card against the picture and shade under it. */
async function worst(page: Page): Promise<Record<string, number>> {
  const card = page.getByTestId('now-card');
  const parts = await card.evaluate((c) => {
    const o = c.getBoundingClientRect();
    const out: { name: string; color: string; boxes: { x: number; y: number; w: number; h: number }[] }[] = [];
    for (const q of ['.now-k', '.now-t', '.now-s', '.now-next', '.now-next b', '.pbtn', '.pbtn.gh']) {
      const el = c.querySelector(q)!;
      const r = document.createRange();
      r.selectNodeContents(el);
      out.push({ name: q, color: getComputedStyle(el).color, boxes: [...r.getClientRects()].map((b) => ({ x: b.x - o.x, y: b.y - o.y, w: b.width, h: b.height })) });
    }
    return out;
  });
  const hide = await page.addStyleTag({ content: '.now-text, .now-text * { color: transparent !important; }' });
  const shot = (await card.screenshot({ scale: 'css' })).toString('base64');
  await hide.evaluate((s) => (s as HTMLElement).remove());
  return page.evaluate(async ({ parts, shot }) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + shot;
    await img.decode();
    const cv = document.createElement('canvas');
    cv.width = img.width; cv.height = img.height;
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img, 0, 0);
    const lum = (p: number[]) => p.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i]!, 0);
    const out: Record<string, number> = {};
    for (const p of parts) {
      const ink = lum((p.color.match(/[\d.]+/g) ?? []).map(Number));
      let low = 99;
      for (const b of p.boxes) {
        const w = Math.floor(b.w), h = Math.floor(b.h);
        if (w < 1 || h < 1) continue;
        const d = g.getImageData(Math.ceil(b.x), Math.ceil(b.y), w, h).data;
        for (let i = 0; i < d.length; i += 4) {
          const l = lum([d[i]!, d[i + 1]!, d[i + 2]!]);
          low = Math.min(low, (Math.max(l, ink) + 0.05) / (Math.min(l, ink) + 0.05));
        }
      }
      out[p.name] = Math.round(low * 10) / 10;
    }
    return out;
  }, { parts, shot });
}

for (const [pic, h, m, kind] of CASES) {
  test(`${pic}: the right picture, and its text reads clearly`, async ({ page }, info) => {
    await open(page, h, m, kind);
    const img = page.locator('.now-pic');
    await expect(img).toHaveAttribute('data-pic', pic);
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBe(1080);
    const c = await worst(page);
    for (const [part, r] of Object.entries(c)) expect(r, `${pic} ${part} on ${DAY}: ${JSON.stringify(c)}`).toBeGreaterThanOrEqual(4.5);
    // the text stays clear of the ring
    const over = await page.getByTestId('now-card').evaluate((card) => {
      const ring = card.querySelector('.now-ring')!.getBoundingClientRect();
      return [...card.querySelectorAll('.now-next, .pbtn')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < ring.right && b.right > ring.left && b.top < ring.bottom && b.bottom > ring.top; }).map((e) => e.textContent);
    });
    expect(over).toEqual([]);
    await page.screenshot({ path: `screens/${info.project.name}--home-weather-${pic}.jpg`, type: 'jpeg', quality: 85, scale: 'css' });
  });
}
