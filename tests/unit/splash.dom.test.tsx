// @vitest-environment jsdom
// D-SPLASH-1: the opening animation (Mahdi's request of 15 Dec 2026).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { App } from '../../src/App';
import { BackProvider, useBackStack, type BackStack } from '../../src/ui';
import { Splash, SPLASH_TAGLINE, SPLASH_TITLE } from '../../src/ui/Splash';
import { contrast } from '../../src/ui/contrast';
import { SPLASH, SPLASH_TIME } from '../../src/ui/tokens';
import { memoryBackend } from '../../src/storage/store';

const setReduced = (on: boolean) => {
  window.matchMedia = ((q: string) => ({
    matches: on && q.includes('reduce'), media: q, onchange: null,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
};

beforeEach(() => {
  setReduced(false);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const show = () => render(<BackProvider browserHistory={false}><Splash /></BackProvider>);
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe('the opening shows the emblem above the name, then the tagline', () => {
  it('name and tagline exactly as Mahdi wrote them, emblem first', () => {
    show();
    const s = screen.getByTestId('splash');
    expect(SPLASH_TITLE).toBe('منهاجي الإيماني');
    expect(SPLASH_TAGLINE).toBe('تعلم • تقرب • اطمئنان');
    const emblem = s.querySelector('.splash-emblem')!, title = screen.getByText(SPLASH_TITLE), tag = screen.getByText(SPLASH_TAGLINE);
    expect(emblem.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(title.compareDocumentPosition(tag) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(s.getAttribute('dir')).toBe('rtl');
  });
  it('rule 8 and R06: colours from the tokens, readable on the emerald', () => {
    show();
    expect(screen.getByTestId('splash').style.getPropertyValue('--sp-bg')).toBe(SPLASH.bg);
    expect(contrast(SPLASH.tagline, SPLASH.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(SPLASH.gold, SPLASH.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(SPLASH.goldDeep, SPLASH.deep)).toBeGreaterThanOrEqual(3);
  });
  it('the skip covers the screen and has a label (rule 8)', () => {
    show();
    expect(screen.getByRole('button', { name: 'تخطّي البداية' })).toBeTruthy();
  });
});

describe('timing: it ends by itself, and can be skipped', () => {
  it('plays, fades into the app, then is gone (no timer left: R18)', () => {
    show();
    wait(SPLASH_TIME.leave - 1);
    expect(screen.getByTestId('splash').className).not.toContain('is-leaving');
    wait(1);
    expect(screen.getByTestId('splash').className).toContain('is-leaving');
    wait(SPLASH_TIME.end - SPLASH_TIME.leave);
    expect(screen.queryByTestId('splash')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('a tap starts the fade at once and ends it early', () => {
    show();
    wait(800);
    fireEvent.click(screen.getByRole('button', { name: 'تخطّي البداية' }));
    expect(screen.getByTestId('splash').className).toContain('is-leaving');
    wait(SPLASH_TIME.end - SPLASH_TIME.leave);
    expect(screen.queryByTestId('splash')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('R14: back skips the opening and never quits the app', () => {
    let stack: BackStack | null = null;
    const Probe = () => { stack = useBackStack(); return null; };
    render(<BackProvider browserHistory={false}><Probe /><Splash /></BackProvider>);
    let handled = false;
    act(() => { handled = stack!.handleBack(); });
    expect(handled).toBe(true);
    expect(screen.getByTestId('splash').className).toContain('is-leaving');
  });
});

describe('R17: reduced motion shows only the still last frame', () => {
  it('no movement class, gone after the short still', () => {
    setReduced(true);
    show();
    expect(screen.getByTestId('splash').className).toContain('is-still');
    wait(SPLASH_TIME.still);
    expect(screen.queryByTestId('splash')).toBeNull();
  });
  it('the still frame is the final frame: every animation is switched off', () => {
    const css = readFileSync('src/ui/splash.css', 'utf8');
    expect(css).toMatch(/\.splash\.is-still, \.splash\.is-still \* \{ animation: none !important; \}/);
  });
});

describe('only at launch, over the app (no blank screen)', () => {
  it('App shows the opening over Home when asked, and Home is already there underneath', () => {
    render(<App backend={memoryBackend()} splash />);
    expect(screen.getByTestId('splash')).toBeTruthy();
    expect(screen.getByTestId('app').querySelector('.home, [data-page="home"], header')).toBeTruthy();
  });
  it('App without it (tests, every later page) shows none', () => {
    render(<App backend={memoryBackend()} />);
    expect(screen.queryByTestId('splash')).toBeNull();
  });
  it('index.html starts on the same emerald, so nothing flashes before the app draws', () => {
    expect(readFileSync('index.html', 'utf8').toLowerCase()).toContain(`html { background: ${SPLASH.bg}; }`);
  });
});

describe('D-PREM-3: the opening lasts about 2 seconds', () => {
  it('fades into the app by 1.65 s and is gone at 2 s', () => {
    expect(SPLASH_TIME.leave).toBeLessThanOrEqual(1700);
    expect(SPLASH_TIME.end).toBeGreaterThanOrEqual(1500);
    expect(SPLASH_TIME.end).toBeLessThanOrEqual(2000);
  });
  it('every part of the opening is in place before the fade starts', () => {
    const css = readFileSync('src/ui/splash.css', 'utf8');
    for (const m of css.matchAll(/animation:\s*([^;]+);/g)) {
      for (const part of m[1]!.split(',')) {
        const t = [...part.matchAll(/(\d+)ms/g)].map((x) => Number(x[1]));
        if (t.length < 2 || /infinite|drift/.test(part)) continue;
        expect(t[0]! + t[1]!, part.trim()).toBeLessThanOrEqual(SPLASH_TIME.leave);
      }
    }
  });
});

