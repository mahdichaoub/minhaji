// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { useRef } from 'react';
import { DECK_SWAP_MS, useDeckSwap } from '../../src/ui/Deck';

// v23 deckSwap (index.html 2636): a swapped deck's cards rise 10 px from 97 % as they fade in, 0.38 s.
function Box({ k, on = true }: { k: string; on?: boolean }) {
  const r = useRef<HTMLDivElement>(null);
  useDeckSwap(() => r.current, k, on);
  return <div ref={r}><div className="deck-track" /></div>;
}

describe('deckSwap, as v23 (S31)', () => {
  afterEach(() => { cleanup(); delete (Element.prototype as { animate?: unknown }).animate; delete document.documentElement.dataset.motion; });

  it('plays on the deck track when the key changes, not on first show', () => {
    const anim = vi.fn();
    (Element.prototype as { animate?: unknown }).animate = anim;
    const v = render(<Box k="dhuhr" />);
    expect(anim).not.toHaveBeenCalled();
    v.rerender(<Box k="asr" />);
    expect(anim).toHaveBeenCalledTimes(1);
    const [frames, opts] = anim.mock.calls[0]!;
    expect(frames).toEqual([{ opacity: 0, transform: 'translateY(10px) scale(.97)' }, { opacity: 1, transform: 'none' }]);
    expect(opts).toEqual({ duration: DECK_SWAP_MS, easing: 'cubic-bezier(.16,1,.3,1)' });
    expect(DECK_SWAP_MS).toBe(340); // the card time of the motion system (D-PREM-2)
    expect((anim.mock.contexts[0] as Element).className).toBe('deck-track');
  });

  it('stays still when switched off or when motion is off', () => {
    const anim = vi.fn();
    (Element.prototype as { animate?: unknown }).animate = anim;
    const v = render(<Box k="a" on={false} />);
    v.rerender(<Box k="b" on={false} />);
    document.documentElement.dataset.motion = 'reduce';
    v.rerender(<Box k="c" />);
    expect(anim).not.toHaveBeenCalled();
  });
});
