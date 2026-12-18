// The one motion system of the premium look (Mahdi's brief of 16 Dec 2026, D-PREM-2): every length inside its range,
// set in one place, and the shared parts read it.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MOTION } from '../../src/ui/tokens';
import { cssVars } from '../../src/ui/look';
import { FLIP_MS } from '../../src/ui/flip';
import { DECK_FLIP_MS, DECK_SWAP_MS } from '../../src/ui/Deck';
import { SHEET_LEAVE_MS } from '../../src/ui/Sheet';
import { MENU_LEAVE_MS } from '../../src/ui/PullMenu';

describe('D-PREM-2: one motion system', () => {
  it('keeps each length inside the brief’s range', () => {
    expect(MOTION.micro).toBeGreaterThanOrEqual(120); expect(MOTION.micro).toBeLessThanOrEqual(180);
    expect(MOTION.card).toBeGreaterThanOrEqual(250); expect(MOTION.card).toBeLessThanOrEqual(380);
    expect(MOTION.page).toBeGreaterThanOrEqual(350); expect(MOTION.page).toBeLessThanOrEqual(500);
    expect(MOTION.panel).toBeGreaterThanOrEqual(300); expect(MOTION.panel).toBeLessThanOrEqual(400);
    expect(MOTION.enter).toBeGreaterThanOrEqual(650); expect(MOTION.enter).toBeLessThanOrEqual(850);
    expect(MOTION.flip).toBeLessThanOrEqual(380);
  });
  it('is what the page turn, the decks, the sheets and the menu use', () => {
    expect(FLIP_MS).toBe(MOTION.page);
    expect(DECK_FLIP_MS).toBe(MOTION.card);
    expect(DECK_SWAP_MS).toBe(MOTION.card);
    expect(SHEET_LEAVE_MS).toBe(MOTION.panel);
    expect(MENU_LEAVE_MS).toBe(MOTION.panel);
  });
  it('gives the CSS the same lengths, in both looks', () => {
    for (const look of ['light', 'night'] as const) {
      const v = cssVars(look);
      expect([v['--t-micro'], v['--t-card'], v['--t-page'], v['--t-panel'], v['--t-enter']])
        .toEqual([`${MOTION.micro}ms`, `${MOTION.card}ms`, `${MOTION.page}ms`, `${MOTION.panel}ms`, `${MOTION.enter}ms`]);
    }
  });
  it('the shared CSS reads the lengths from the system for buttons, sheets and the menu', () => {
    const css = readFileSync('src/ui/ui.css', 'utf8');
    expect(css).toMatch(/^button \{[^}]*transition: transform var\(--t-micro\)/m);
    expect(css).toContain('.sheet-layer > .scrim { background: var(--sheet-scrim); opacity: 0; transition: opacity var(--t-panel); }');
    expect(css).toContain('animation: menu-in var(--t-panel) var(--ease-out) both;');
  });
  it('still stops every animation with reduced motion (R17)', () => {
    const css = readFileSync('src/ui/ui.css', 'utf8');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{ transition: none !important; animation: none !important;/);
    expect(css).toMatch(/\[data-motion='reduce'\] \*[^{]*\{\s*transition: none !important;\s*animation: none !important;/);
  });
});

describe('the done card (Mahdi, 17 Dec 2026: "the transition should be smooth")', () => {
  it('stays gold about 1.2 s and turns softly in about 0.7 s', async () => {
    const { DECK_TURN_MS } = await import('../../src/ui/Deck');
    expect(MOTION.doneHold).toBe(1200);
    expect(DECK_TURN_MS).toBe(MOTION.doneTurn);
    expect(MOTION.doneTurn).toBeGreaterThanOrEqual(600);
    expect(MOTION.doneTurn).toBeLessThanOrEqual(800);
  });
  it('only moves and fades: no swell, no darkening, no turn past flat', async () => {
    const { softInFrames, softOutFrames } = await import('../../src/ui/flip');
    for (const f of [...softInFrames(), ...softOutFrames()]) {
      expect(Object.keys(f).filter((k) => k !== 'offset').sort()).toEqual(['opacity', 'transform']);
      expect(String(f.transform)).not.toContain('scale');
    }
    const last = softInFrames().at(-1)!;
    expect(last.transform).toContain('rotateY(0deg)');
    expect(last.opacity).toBe(1);
    // the next card starts coming in while the done card is still fading (no wait edge-on)
    expect(softInFrames()[1]!.offset).toBeLessThan(0.5);
  });
});
