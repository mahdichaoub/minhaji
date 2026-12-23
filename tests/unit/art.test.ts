import { describe, expect, it } from 'vitest';
import { ART_NAMES, artMarkup } from '../../src/ui/art-drawings';
import { ART_COLOURS } from '../../src/ui/tokens';

// S20: the v23 pictures are kept as fixed drawings whose colours come from the design file (rule 8).
describe('the v23 pictures', () => {
  const all = [...ART_NAMES.map((n) => [n, artMarkup(n, 'p1')] as const)];

  it.each(all)('%s is a finished, quiet picture with every colour filled in', (_name, svg) => {
    expect(svg.startsWith('<svg ')).toBe(true);
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).not.toMatch(/\{\d+\}/);
    expect(svg).not.toContain('§');
    expect(svg).not.toMatch(/<text|<script|href=|on[a-z]+=/i);
  });

  it('every colour slot of a picture is used, and each colour comes from the design file', () => {
    for (const name of ART_NAMES) {
      const colours = ART_COLOURS[name as keyof typeof ART_COLOURS] as readonly string[];
      const svg = artMarkup(name, 'p1');
      for (const c of colours) expect(svg).toContain(c);
    }
  });

  it('two copies of one picture never share a gradient id', () => {
    const a = artMarkup('book', 'one'), b = artMarkup('book', 'two');
    const ids = (s: string) => [...s.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    const shared = ids(a).filter((x) => ids(b).includes(x));
    expect(shared).toEqual([]);
    for (const id of ids(a)) expect(a).toContain(`url(#${id})`);
  });
});
