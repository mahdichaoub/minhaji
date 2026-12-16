// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { CountUp, useGrown } from '../../src/ui/Counter';

// v23 animCard (index.html 2685–2690) and .cnum.pop (271): bars, columns and rings start empty and grow each time
// their card shows; a counted number swells once it has arrived.
function Bar({ k, on }: { k: string; on: boolean }) {
  const g = useGrown(k, on);
  return <i data-testid="bar" style={{ width: g ? '60%' : 0 }} />;
}

describe('growing figures, as v23 (S31)', () => {
  afterEach(() => { cleanup(); vi.useRealTimers(); delete document.documentElement.dataset.motion; });

  it('a bar starts empty, grows two frames after its card shows, and empties when the card goes', () => {
    vi.useFakeTimers();
    const v = render(<Bar k="on-1" on />);
    expect(v.getByTestId('bar').style.width).toBe('0px');
    act(() => { vi.advanceTimersByTime(40); });
    expect(v.getByTestId('bar').style.width).toBe('60%');
    v.rerender(<Bar k="off-1" on={false} />);
    act(() => { vi.advanceTimersByTime(40); });
    expect(v.getByTestId('bar').style.width).toBe('0px');
    v.rerender(<Bar k="on-1" on />);
    act(() => { vi.advanceTimersByTime(40); });
    expect(v.getByTestId('bar').style.width).toBe('60%');
  });

  it('with motion off the bar is full at once', () => {
    document.documentElement.dataset.motion = 'reduce';
    const v = render(<Bar k="on-1" on />);
    expect(v.getByTestId('bar').style.width).toBe('60%');
  });

  it('a number pops once it has counted up, and not when it is 0', () => {
    vi.useFakeTimers();
    const v = render(<div><CountUp to={42} ms={200} /><CountUp to={0} ms={200} /></div>);
    const [a, b] = v.container.querySelectorAll('.count-up');
    expect(a!.className).not.toContain('is-pop');
    act(() => { vi.advanceTimersByTime(400); });
    const [a2, b2] = v.container.querySelectorAll('.count-up');
    expect(a2!.textContent).toBe('42');
    expect(a2!.className).toContain('is-pop');
    expect(b2!.className).not.toContain('is-pop');
    expect(b).toBeTruthy();
  });
});
