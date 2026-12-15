// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import {
  BackProvider, Button, Counter, CountUp, createBackStack, Deck, FullView, HomeShell, IconButton, PageShell, Sheet,
  useBackStack, type BackStack,
} from '../../src/ui';

afterEach(cleanup);

const cards = (n: number) => Array.from({ length: n }, (_, i) => <p key={i}>بطاقة {i + 1}</p>);

describe('R09: deck dots match the cards; above 7 a counter «3 / 12»', () => {
  it('5 cards: 5 dots, the first lit', () => {
    render(<Deck label="تجربة" cards={cards(5)} />);
    const dots = screen.getByTestId('deck-dots');
    expect(dots.querySelectorAll('i')).toHaveLength(5);
    expect(dots.querySelectorAll('i.on')).toHaveLength(1);
    expect(dots.getAttribute('aria-label')).toBe('البطاقة 1 من 5');
  });
  it('7 cards still use dots, 8 cards use the counter', () => {
    render(<Deck label="سبع" cards={cards(7)} />);
    expect(screen.getByTestId('deck-dots').querySelectorAll('i')).toHaveLength(7);
    cleanup();
    render(<Deck label="ثمان" cards={cards(8)} />);
    expect(screen.queryByTestId('deck-dots')).toBeNull();
    expect(screen.getByTestId('deck-count').textContent).toBe('1 / 8');
  });
  it('12 cards: the arrows move and the counter follows', () => {
    render(<Deck label="اثنا عشر" cards={cards(12)} />);
    const next = screen.getByRole('button', { name: 'البطاقة التالية' });
    fireEvent.click(next);
    fireEvent.click(next);
    expect(screen.getByTestId('deck-count').textContent).toBe('3 / 12');
    fireEvent.click(screen.getByRole('button', { name: 'البطاقة السابقة' }));
    expect(screen.getByTestId('deck-count').textContent).toBe('2 / 12');
  });
  it('the arrows stop at the ends, and one card shows no navigation', () => {
    render(<Deck label="ثلاث" cards={cards(3)} />);
    expect(screen.getByRole('button', { name: 'البطاقة السابقة' })).toHaveProperty('disabled', true);
    cleanup();
    render(<Deck label="واحدة" cards={cards(1)} />);
    expect(screen.queryByRole('button', { name: 'البطاقة التالية' })).toBeNull();
  });
  it('only the current card can be reached; the others are hidden from touch and screen readers', () => {
    const { container } = render(<Deck label="ثلاث" cards={cards(3)} />);
    const all = container.querySelectorAll('.deck-card');
    expect(all[0]!.getAttribute('aria-hidden')).toBeNull();
    expect(all[1]!.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('R21: every button has a name', () => {
  it('icon buttons say their label, text buttons their text', () => {
    render(<><IconButton icon="bell" label="التنبيهات" /><Button kind="primary">ابدأ</Button></>);
    expect(screen.getByRole('button', { name: 'التنبيهات' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'ابدأ' })).toBeTruthy();
  });
  it('every button in the page frame, tab bar, sheet and counter has a name', () => {
    render(
      <BackProvider browserHistory={false}>
        <PageShell title="صفحة" page="today">
          <Counter value={3} target={33} label="سبحان الله" onTap={() => {}} onMinus={() => {}} onReset={() => {}} />
          <Sheet open title="الفضل" onClose={() => {}}><p>نص</p></Sheet>
        </PageShell>
      </BackProvider>,
    );
    for (const b of document.querySelectorAll('button')) {
      const name = b.getAttribute('aria-label') ?? b.textContent ?? '';
      expect(name.trim().length, b.outerHTML.slice(0, 80)).toBeGreaterThan(0);
    }
  });
});

describe('the counter counts every tap (v23 gap: fast taps were lost)', () => {
  function Live() {
    const [n, setN] = useState(0);
    return <Counter value={n} target={33} label="سبحان الله" onTap={() => setN((x) => x + 1)} />;
  }
  it('40 quick taps give 40, and it says done at the target', () => {
    render(<Live />);
    const orb = screen.getByRole('button', { name: /سبحان الله/ });
    for (let i = 0; i < 40; i++) fireEvent.click(orb);
    expect(orb.getAttribute('aria-label')).toContain('40 من 33');
    expect(orb.className).toContain('is-done');
  });
  it('never shows below 0', () => {
    render(<Counter value={-4} target={10} label="ذكر" onTap={() => {}} />);
    expect(screen.getByRole('button', { name: /ذكر/ }).textContent).toContain('0');
  });
});

describe('R08: numbers count from 0 up, never below 0', () => {
  it('goes 0 → value and stops (no timer left running, R18)', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    try {
      render(<CountUp to={87} ms={1000} />);
      const el = document.querySelector('.count-up')!;
      expect(el.textContent).toBe('0');
      const seen: number[] = [];
      for (let i = 0; i < 80; i++) {
        act(() => { vi.advanceTimersByTime(16); });
        seen.push(Number(el.textContent));
      }
      expect(Math.min(...seen)).toBeGreaterThanOrEqual(0);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
      expect(el.textContent).toBe('87');
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
  it('a negative value shows 0', () => {
    render(<CountUp to={-5} />);
    expect(document.querySelector('.count-up')!.textContent).toBe('0');
  });
});

describe('R14: back closes the top view first and never quits by surprise', () => {
  it('the stack closes the newest layer first and says false when nothing is open', () => {
    const s = createBackStack();
    const closed: string[] = [];
    s.push(() => closed.push('menu'));
    s.push(() => closed.push('sheet'));
    expect(s.handleBack()).toBe(true);
    expect(s.handleBack()).toBe(true);
    expect(s.handleBack()).toBe(false);
    expect(closed).toEqual(['sheet', 'menu']);
  });
  it('in the app: back closes the «الأقسام» sheet, then the full view', () => {
    let stack: BackStack | null = null;
    function Grab() { stack = useBackStack(); return null; }
    function Page() {
      const [view, setView] = useState(true);
      return (
        <PageShell title="صفحة" page="today">
          <FullView open={view} title="حديث" onClose={() => setView(false)}><p>نص</p></FullView>
        </PageShell>
      );
    }
    render(<BackProvider browserHistory={false}><Grab /><Page /></BackProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'الأقسام' }));
    expect(screen.queryByTestId('sheet')).not.toBeNull();
    act(() => { stack!.handleBack(); });
    expect(screen.queryByTestId('sheet')).toBeNull();
    expect(screen.queryByTestId('full-view')).not.toBeNull();
    act(() => { stack!.handleBack(); });
    expect(screen.queryByTestId('full-view')).toBeNull();
    expect(stack!.handleBack()).toBe(false);
  });
});

describe('MK1 (D-S17-1): the bottom tab bar replaces the pull-out menu', () => {
  const bar = () => screen.getByRole('navigation', { name: 'الأقسام' });
  it('MK1.2: every page has the four tabs, right to left, and lights its own', () => {
    render(<BackProvider browserHistory={false}><PageShell title="ورد اليوم" page="today"><p>نص</p></PageShell></BackProvider>);
    expect(within(bar()).getAllByRole('button').map((b) => b.textContent)).toEqual(['الرئيسية', 'الورد', 'المسبحة', 'المزيد']);
    expect(within(bar()).getByRole('button', { name: 'الورد' }).getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('button', { name: 'القائمة' })).toBeNull();
  });
  it('a page without a tab lights «المزيد»; a tab press goes to its page', () => {
    const go = vi.fn();
    render(<BackProvider browserHistory={false}><PageShell title="المصحف" page="quran" onNavigate={go}><p>نص</p></PageShell></BackProvider>);
    expect(within(bar()).getByRole('button', { name: 'المزيد' }).getAttribute('aria-current')).toBe('page');
    fireEvent.click(within(bar()).getByRole('button', { name: 'المسبحة' }));
    expect(go).toHaveBeenCalledWith('tasbih');
  });
  it('the tab bar sits under the page, not over its text', () => {
    render(<BackProvider browserHistory={false}><PageShell title="ورد اليوم" page="today"><p>نص</p></PageShell></BackProvider>);
    expect(bar().closest('main')).toBeNull();
    expect(screen.getByText('نص').closest('main')).not.toBeNull();
  });
  it('MK1.1: Home has the same bar, «الرئيسية» lit, and no pull-out menu', () => {
    render(<BackProvider browserHistory={false}><HomeShell><p>الرئيسية</p></HomeShell></BackProvider>);
    expect(screen.queryByRole('button', { name: 'القائمة' })).toBeNull();
    expect(within(bar()).getByRole('button', { name: 'الرئيسية' }).getAttribute('aria-current')).toBe('page');
  });
  it('MK1.3: a full-screen view opened from Home reaches every page through «الأقسام»', () => {
    const go = vi.fn();
    const close = vi.fn();
    render(
      <BackProvider browserHistory={false}>
        <HomeShell><FullView open title="حديث" onClose={close} onNavigate={go}><p>نص</p></FullView></HomeShell>
      </BackProvider>,
    );
    const view = screen.getByTestId('full-view');
    fireEvent.click(within(view).getByRole('button', { name: 'الأقسام' }));
    const sheet = screen.getByTestId('sheet');
    expect(within(sheet).getAllByRole('button').map((b) => b.textContent).filter(Boolean)).toEqual([
      'الرئيسية', 'الورد', 'المسبحة', 'المصحف', 'الأربعون النووية', 'المكتبة', 'التقويم وأوقات الصلاة', 'تقدّمي', 'برنامجي', 'الصلاة والتنبيهات',
    ]);
    fireEvent.click(within(sheet).getByRole('button', { name: 'التقويم وأوقات الصلاة' }));
    expect(close).toHaveBeenCalled();
    expect(go).toHaveBeenCalledWith('calendar');
  });
});
