// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { useRef } from 'react';
import { PULL_GO_PX, PULL_HINT_PX, stretchOf, usePullable } from '../../src/ui/pullable';

// v23 pullable (index.html 2714–2727): stretch at the edges; a deck pulled past its end names the next page past
// 70 px and moves there when let go past 140 px.
function Page({ onPull, next = () => 'المكتبة' }: { onPull?: (d: 1 | -1) => void; next?: (d: 1 | -1) => string | null }) {
  const r = useRef<HTMLDivElement>(null);
  usePullable(r, onPull ? next : null, onPull ?? null);
  return (
    <div ref={r} data-testid="page">
      <div className="deck-track" data-testid="track" style={{ overflowX: 'auto' }}><i data-testid="card" /></div>
      <input type="range" data-testid="range" />
    </div>
  );
}
const at = (x: number, y = 300) => [{ clientX: x, clientY: y }];

describe('page edge pull, as v23 (S31)', () => {
  afterEach(() => { cleanup(); vi.useRealTimers(); document.querySelectorAll('.pullh').forEach((e) => e.remove()); });

  it('uses v23 numbers', () => {
    expect([PULL_HINT_PX, PULL_GO_PX]).toEqual([70, 140]);
    expect(stretchOf(0)).toBe(0);
    expect(stretchOf(10000)).toBeCloseTo(0.11, 5);
  });

  it('stretches the page from the side it is pulled, names the next page past 70 px, moves past 140 px', () => {
    vi.useFakeTimers();
    const go = vi.fn();
    const v = render(<Page onPull={go} />);
    const track = v.getByTestId('track');
    // jsdom has no layout: make the track a sideways scroller at its start
    Object.defineProperty(track, 'scrollWidth', { value: 1000 });
    Object.defineProperty(track, 'clientWidth', { value: 300 });
    const card = v.getByTestId('card');
    // at the start of the deck, a finger moving left (v23 dir -1) pulls on to the page before
    fireEvent.touchStart(card, { touches: at(400) });
    fireEvent.touchMove(card, { touches: at(370) });
    fireEvent.touchMove(card, { touches: at(300) });
    const hint = document.querySelector('.pullh')!;
    expect(hint.textContent).toBe('المكتبة ›');
    expect(hint.classList.contains('on')).toBe(true);
    expect(track.style.transformOrigin).toBe('right center');
    expect(track.style.transform).toMatch(/^scaleX\(1\.0\d+\)$/);
    fireEvent.touchMove(card, { touches: at(200) });
    fireEvent.touchEnd(card, { touches: [] });
    expect(go).toHaveBeenCalledWith(-1);
    expect(track.style.transform).toBe('');
    expect(track.style.transition).toContain('.5s');
    vi.advanceTimersByTime(520);
    expect(document.querySelector('.pullh')).toBeNull();
  });

  it('a short pull springs back without moving; sliders and up-down drags are left alone', () => {
    vi.useFakeTimers();
    const go = vi.fn();
    const v = render(<Page onPull={go} />);
    const track = v.getByTestId('track');
    Object.defineProperty(track, 'scrollWidth', { value: 1000 });
    Object.defineProperty(track, 'clientWidth', { value: 300 });
    const card = v.getByTestId('card');
    fireEvent.touchStart(card, { touches: at(400) });
    fireEvent.touchMove(card, { touches: at(300) });
    fireEvent.touchEnd(card, { touches: [] });
    expect(go).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    fireEvent.touchStart(card, { touches: at(100, 300) });
    fireEvent.touchMove(card, { touches: at(120, 400) });
    expect(document.querySelector('.pullh')).toBeNull();
    fireEvent.touchEnd(card, { touches: [] });
    const range = v.getByTestId('range');
    fireEvent.touchStart(range, { touches: at(400) });
    fireEvent.touchMove(range, { touches: at(200) });
    expect(v.getByTestId('page').style.transform).toBe('');
  });
});
