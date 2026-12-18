// @vitest-environment jsdom
// D-PREM-4: Home's first entrance and ring wait for the opening page; Today's tick turns gold (premium look).
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Home } from '../../src/screens/home/Home';
import { BackProvider, setOpeningPlaying } from '../../src/ui';
import { createStore, memoryBackend } from '../../src/storage/store';

afterEach(() => { cleanup(); setOpeningPlaying(false); vi.restoreAllMocks(); });
const NOON = new Date(2026, 11, 15, 13, 30);
const show = () => render(<BackProvider browserHistory={false}><Home store={createStore(memoryBackend())} onNavigate={vi.fn()} now={NOON} /></BackProvider>);
const ringDash = () => document.querySelector('.now-ring .fg')!.getAttribute('stroke-dasharray');

describe('D-PREM-4: Home after the opening page', () => {
  it('plays its first entrance once per opening of the app, not on every return to Home', () => {
    show();
    expect(screen.getByTestId('home').classList.contains('is-enter')).toBe(true);
    cleanup();
    show();
    expect(screen.getByTestId('home').classList.contains('is-enter')).toBe(false);
  });
  it('fills the «الآن» ring only once the opening starts fading into Home', () => {
    let frame = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((f) => { frame += 1; setTimeout(() => f(0), 0); return frame; });
    vi.useFakeTimers();
    try {
      act(() => setOpeningPlaying(true));
      expect(document.documentElement.dataset.opening).toBe('play');
      show();
      fireEvent.click(screen.getByRole('button', { name: 'تمّ بحمد الله' }));
      act(() => { vi.advanceTimersByTime(50); });
      const percent = document.querySelector('.now-ring')!.getAttribute('data-percent');
      expect(Number(percent)).toBeGreaterThan(0);
      expect(ringDash()).toBe('0 100');
      act(() => setOpeningPlaying(false));
      act(() => { vi.advanceTimersByTime(50); });
      expect(ringDash()).toBe(`${percent} 100`);
      expect(document.documentElement.dataset.opening).toBeUndefined();
    } finally { vi.useRealTimers(); }
  });
  it('the entrance waits while the opening plays, uses the motion system and keeps no transform afterwards', () => {
    const css = readFileSync('src/screens/home/home.css', 'utf8');
    expect(css).toContain('animation: home-in var(--t-enter) var(--ease-out) backwards;');
    expect(css).toMatch(/:root\[data-opening='play'\] \.home\.is-enter [^{]*\{ animation-play-state: paused; \}/);
    expect(css).toMatch(/@supports \(animation-timeline: scroll\(\)\)/);
  });
});

describe('D-PREM-4: Today’s tick', () => {
  it('the star springs into place and the done row’s edge turns gold, with transitions only', () => {
    const css = readFileSync('src/screens/today/today.css', 'utf8');
    expect(css).toContain('.tk-check.is-done::after { transform: rotate(22.5deg) scale(1); }');
    expect(css).toContain('.tk-row.is-done { border-color: color-mix(in srgb, var(--gold) 55%, var(--line)); }');
  });
});
