import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// D-EDGE-1 (Mahdi's picture, 17 Dec 2026): the Home header's column must never grow wider than the screen, or in
// Arabic the bell and the done ring slide off the left edge. The phone check is in tests/e2e/place.spec.ts.
describe('D-EDGE-1 Home header stays inside the screen', () => {
  it('the header grid has one column that can shrink to the screen', () => {
    const css = readFileSync('src/screens/home/home.css', 'utf8');
    const rule = css.match(/\n\.home-hero \{[\s\S]*?\n\}/)?.[0] ?? '';
    expect(rule).toMatch(/display: grid;/);
    expect(rule).toMatch(/grid-template-columns: minmax\(0, 1fr\);/);
  });
});
