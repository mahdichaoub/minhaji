// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sparkle, SPARKLE_COUNT, SPARKLE_MS } from '../../src/ui/sparkle';

// v23 sparkle(el, green), reference line 2729: 26 sparks, every third round, green ones with `green`, gone after 1.8 s.
describe('sparkle, as v23 (S31)', () => {
  afterEach(() => { vi.useRealTimers(); delete document.documentElement.dataset.motion; document.body.replaceChildren(); });

  it('throws 26 sparks from the middle of the button, then clears them', () => {
    vi.useFakeTimers();
    const b = document.createElement('button');
    b.getBoundingClientRect = () => ({ left: 100, top: 200, width: 80, height: 40, right: 180, bottom: 240, x: 100, y: 200, toJSON: () => ({}) });
    document.body.appendChild(b);
    const fx = sparkle(b, true)!;
    expect(fx).toBeTruthy();
    expect(SPARKLE_COUNT).toBe(26);
    expect(fx.className).toBe('spk');
    expect(fx.style.left).toBe('140px');
    expect(fx.style.top).toBe('220px');
    const sparks = [...fx.querySelectorAll('i')];
    expect(sparks).toHaveLength(26);
    expect(sparks.filter((s) => s.className === 'c')).toHaveLength(9);
    expect(sparks.filter((s) => s.className === 'g').length).toBeGreaterThan(0);
    expect(document.querySelector('.spk')).toBe(fx);
    vi.advanceTimersByTime(SPARKLE_MS);
    expect(document.querySelector('.spk')).toBeNull();
  });

  it('has no green sparks without green, and none at all when motion is off', () => {
    const b = document.createElement('button');
    document.body.appendChild(b);
    const fx = sparkle(b)!;
    expect(fx.querySelectorAll('i.g')).toHaveLength(0);
    document.body.replaceChildren(b);
    document.documentElement.dataset.motion = 'reduce';
    expect(sparkle(b, true)).toBeNull();
    expect(document.querySelector('.spk')).toBeNull();
  });
});
