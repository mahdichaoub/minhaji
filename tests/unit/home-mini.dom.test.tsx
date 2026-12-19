// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Home, MINI_AT, miniShown } from '../../src/screens/home/Home';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend } from '../../src/storage/store';
import { periods } from '../../src/content';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

// D-MINI-1 (Mahdi, 18 Dec 2026): scrolled down, Home keeps a small bar with the act now, the next adhan and «تمّ».
const NOON = new Date(2026, 11, 15, 13, 30); // Tuesday, the Dhuhr period

function rect(bottom: number, height: number, top = bottom - height) {
  return { bottom, height, top, left: 0, right: 360, width: 360, x: 0, y: top, toJSON: () => ({}) } as DOMRect;
}

describe('D-MINI-1 the small bar on Home', () => {
  it('shows once the «الآن» card is almost gone past the top', () => {
    expect(miniShown(120, 200, 0), 'card still below the top').toBe(false);
    expect(miniShown(0, 200, 0), 'card just at the top').toBe(false);
    expect(miniShown(-MINI_AT + 1, 200, 0)).toBe(false);
    expect(miniShown(-MINI_AT - 1, 200, 0), 'card starts to go: bar shows').toBe(true);
    expect(miniShown(-150, 200, 0), 'card half gone, still on screen: bar shows').toBe(true);
    expect(miniShown(-40, 0, 0), 'no card drawn yet').toBe(false);
  });

  it('is empty at the top of Home, then carries the act now, the next adhan and the main button', () => {
    render(<BackProvider browserHistory={false}><Home store={createStore(memoryBackend())} onNavigate={vi.fn()} now={NOON} /></BackProvider>);
    const mini = screen.getByTestId('home-mini');
    expect(mini.childElementCount).toBe(0);

    const card = screen.getByTestId('now-card');
    const title = within(card).getByRole('heading', { level: 2 }).textContent!;
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(rect(20, 230));
    act(() => { fireEvent.scroll(screen.getByTestId('home')); });

    expect(mini.className).toMatch(/is-on/);
    expect(mini.querySelector('.home-mini-t')!.textContent).toBe(title);
    expect(mini.querySelector('.home-mini-s')!.textContent).toMatch(/الأذان \d\d:\d\d/);
    const dhuhr = periods.find((p) => p.id === 'dhuhr')!;
    expect(dhuhr.items.find((i) => i.id === 'zf')!.t).toBe(title);

    // «تمّ» in the bar saves the act and the bar moves on to the next one
    fireEvent.click(within(mini).getByRole('button'));
    expect(mini.querySelector('.home-mini-t')!.textContent).not.toBe(title);

    // back up: the card shows again, the bar goes
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue(rect(400, 230));
    act(() => { fireEvent.scroll(screen.getByTestId('home')); });
    expect(mini.childElementCount).toBe(0);
  });
});
