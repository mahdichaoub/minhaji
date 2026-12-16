// @vitest-environment jsdom
// D-PREM-5: the premium look on Quran, Library, Nawawi and Tasbih. The motion is CSS; these checks pin what it may
// and may not touch, and the counter's roll on each count.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Tasbih } from '../../src/screens/tasbih/Tasbih';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend } from '../../src/storage/store';

afterEach(() => { cleanup(); vi.restoreAllMocks(); delete document.documentElement.dataset.motion; });

const css = (p: string) => readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const TUE = new Date(2026, 11, 15, 14, 30);

function show() {
  render(
    <BackProvider browserHistory={false}>
      <Tasbih store={createStore(memoryBackend())} now={TUE} hour={false} onNavigate={vi.fn()} onBack={vi.fn()} />
    </BackProvider>,
  );
}

describe('D-PREM-5: Tasbih counter', () => {
  it('rolls the number on each count', () => {
    show();
    fireEvent.click(screen.getByTestId('tb-orb'));
    expect(screen.getByTestId('tb-count').classList.contains('is-roll')).toBe(true);
    expect(screen.getByTestId('tb-count').textContent).toBe('001');
  });

  it('does not roll with reduced motion', () => {
    document.documentElement.dataset.motion = 'reduce';
    show();
    fireEvent.click(screen.getByTestId('tb-orb'));
    expect(screen.getByTestId('tb-count').classList.contains('is-roll')).toBe(false);
  });

  it('keeps the roll short and on transform and opacity only; the goal ring glows in gold', () => {
    const t = css('src/screens/tasbih/tasbih.css');
    expect(t).toMatch(/\.tb-num\.is-roll \{ animation: tb-roll var\(--t-micro\)/);
    expect(t).toMatch(/@keyframes tb-roll \{ from \{ transform: translateY\(\.18em\); opacity: \.35; \} \}/);
    expect(t).toMatch(/\.tb-prog-fill \{ stroke: var\(--gold-hi\)/);
  });
});

describe('D-PREM-5: nothing animates the Quran text', () => {
  it('adds no animation or transition to the words, the basmala, the surah head or the ayah numbers', () => {
    const q = css('src/screens/quran/quran.css');
    const rules = q.split('}').map((r) => r.trim()).filter(Boolean);
    const text = rules.filter((r) => /\.qp-(text|basmala|surah|num)\b/.test(r.split('{')[0] ?? ''));
    expect(text.length).toBeGreaterThan(0);
    for (const r of text) expect(r).not.toMatch(/animation|transition/);
  });

  it('gives the cards depth and a gold edge, and the khatma and Nawawi bars fill in gold', () => {
    const q = css('src/screens/quran/quran.css');
    const n = css('src/screens/nawawi/nawawi.css');
    const l = css('src/screens/library/library.css');
    expect(q).toMatch(/\.qr-pbar i \{ background: linear-gradient\(90deg, var\(--gold-lo\), var\(--gold-hi\)\)/);
    expect(n).toMatch(/\.nw-pbar i \{ background: linear-gradient\(90deg, var\(--gold-lo\), var\(--gold-hi\)\)/);
    for (const s of [q, n, l]) expect(s).toMatch(/inset 0 1px 0 var\(--card-hi\), var\(--shadow\)/);
    const ui = css('src/ui/ui.css');
    expect(ui).toMatch(/@keyframes prem-rise \{ from \{ transform: translateY\(10px\); opacity: 0; \} \}/);
    expect(ui).toMatch(/@keyframes prem-bar \{ from \{ transform: scaleX\(0\); \} \}/);
  });
});

describe('D-PREM-6: Calendar, Progress, time plan and Reminders', () => {
  it('uses the shared timings and gold, and moves only with transform and opacity', () => {
    const c = css('src/screens/calendar/calendar.css');
    expect(c).toMatch(/\.cal-d:active \{ transform: scale\(\.95\); \}/);
    expect(c).toMatch(/\.cal-rows > \* \{ animation: prem-rise var\(--t-card\)/);
    expect(css('src/screens/progress/progress.css')).toMatch(/\.pr-track i \{ background: linear-gradient\(90deg, var\(--gold-lo\), var\(--gold-hi\)\); \}/);
    expect(css('src/screens/alerts/alerts.css')).toMatch(/\.al-list > \* \{ animation: prem-rise var\(--t-card\)/);
    expect(css('src/screens/programme/programme.css')).toMatch(/\.plr \{ box-shadow: inset 0 1px 0 var\(--card-hi\); \}/);
  });
});
