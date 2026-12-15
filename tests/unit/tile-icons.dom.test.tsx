// @vitest-environment jsdom
// S18 (D-S18-1, handoff §4): each Home section icon is emerald shapes with exactly one amber detail.
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { TileIcon, type TileIconName } from '../../src/ui';

const NAMES: TileIconName[] = ['today', 'library', 'quran', 'tasbih', 'nawawi', 'calendar'];

describe('two-colour section icons', () => {
  for (const name of NAMES) {
    it(`${name}: emerald shapes and one amber detail, hidden from screen readers`, () => {
      const { container } = render(<TileIcon name={name} />);
      const svg = container.querySelector('svg.duo')!;
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.querySelectorAll('.duo-a').length).toBeGreaterThan(0);
      expect(svg.querySelectorAll('.duo-b').length).toBe(1);
      expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    });
  }
});
