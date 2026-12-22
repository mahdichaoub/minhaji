// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import {
  BackProvider, Button, Counter, CountUp, createBackStack, Deck, dotWindow, FullView, HomeShell, IconButton, PageShell, Sheet,
  DECK_END_MS, MENU_LEAVE_MS, SHEET_LEAVE_MS, SHEET_PULL_PX, Stage, useBackStack, type BackStack,
} from '../../src/ui';

afterEach(cleanup);

const cards = (n: number) => Array.from({ length: n }, (_, i) => <p key={i}>بطاقة {i + 1}</p>);

describe('v23 deck dots (S22): a saffron pill for the current card, at most 7 dots, no arrows', () => {
  it('5 cards: 5 dots, the first lit', () => {
    render(<Deck label="تجربة" cards={cards(5)} />);
    const dots = screen.getByTestId('deck-dots');
    expect(dots.querySelectorAll('i')).toHaveLength(5);
    expect(dots.querySelectorAll('.on i')).toHaveLength(1);
    expect(dots.getAttribute('aria-label')).toBe('البطاقة 1 من 5');
    expect(dots.getAttribute('role')).toBe('slider');
    expect(screen.queryByRole('button', { name: 'البطاقة التالية' })).toBeNull();
  });
  it('12 cards: a window of 7 dots, the cut ends small, as v23', () => {
    render(<Deck label="اثنا عشر" cards={cards(12)} initialIndex={6} />);
    const dots = screen.getByTestId('deck-dots');
    expect(dots.querySelectorAll('i')).toHaveLength(7);
    expect(dots.querySelectorAll('.sm')).toHaveLength(2);
    expect(dotWindow(12, 0).map((d) => d.j)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(dotWindow(12, 11).map((d) => d.j)).toEqual([5, 6, 7, 8, 9, 10, 11]);
  });
  it('the arrow keys move (← next, → back), Home and End jump, and the ends stop', () => {
    render(<Deck label="اثنا عشر" cards={cards(12)} />);
    const s = screen.getByRole('slider');
    fireEvent.keyDown(s, { key: 'ArrowLeft' });
    fireEvent.keyDown(s, { key: 'ArrowLeft' });
    expect(s.getAttribute('aria-valuenow')).toBe('3');
    fireEvent.keyDown(s, { key: 'ArrowRight' });
    expect(s.getAttribute('aria-valuetext')).toBe('البطاقة 2 من 12');
    fireEvent.keyDown(s, { key: 'End' });
    fireEvent.keyDown(s, { key: 'ArrowLeft' });
    expect(s.getAttribute('aria-valuenow')).toBe('12');
    fireEvent.keyDown(s, { key: 'Home' });
    fireEvent.keyDown(s, { key: 'ArrowRight' });
    expect(s.getAttribute('aria-valuenow')).toBe('1');
  });
  it('one card shows no dots', () => {
    render(<Deck label="واحدة" cards={cards(1)} />);
    expect(screen.queryByRole('slider')).toBeNull();
  });
  it('v23 «القائمة» pill goes back to the first card and hides there', () => {
    render(<Deck label="مهام" cards={cards(4)} flip menuTo={0} initialIndex={2} />);
    const pill = screen.getByRole('button', { name: 'العودة إلى قائمة المهام' });
    fireEvent.click(pill);
    expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('1');
    expect(screen.queryByRole('button', { name: 'العودة إلى قائمة المهام' })).toBeNull();
  });
  it('a flip deck turns on a swipe up or sideways', () => {
    const { container } = render(<Deck label="مهام" cards={cards(4)} flip />);
    const track = container.querySelector('.deck-track')!;
    const touch = (x: number, y: number) => [{ clientX: x, clientY: y }];
    fireEvent.touchStart(track, { touches: touch(200, 400) });
    fireEvent.touchEnd(track, { changedTouches: touch(200, 300) });
    expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('2');
    fireEvent.touchStart(track, { touches: touch(200, 400) });
    fireEvent.touchEnd(track, { changedTouches: touch(120, 404) });
    expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('1');
    fireEvent.touchStart(track, { touches: touch(200, 400) });
    fireEvent.touchEnd(track, { changedTouches: touch(215, 410) });
    expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('1');
  });
  it('a flip deck asked past its first card nudges that card up 8 px and back (v23 deckFlip 2653)', () => {
    const anim = vi.fn();
    (Element.prototype as { animate?: unknown }).animate = anim;
    try {
      const { container } = render(<Deck label="مهام" cards={cards(3)} flip />);
      const track = container.querySelector('.deck-track')!;
      fireEvent.touchStart(track, { touches: [{ clientX: 200, clientY: 300 }] });
      fireEvent.touchEnd(track, { changedTouches: [{ clientX: 200, clientY: 400 }] });
      expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('1');
      const nudge = anim.mock.calls.find((c) => (c[1] as KeyframeAnimationOptions)?.duration === DECK_END_MS);
      expect(nudge?.[0]).toEqual([{ transform: 'none' }, { transform: 'translateY(-8px)' }, { transform: 'none' }]);
      expect(anim.mock.contexts.at(-1)).toBe(container.querySelectorAll('.deck-card')[0]);
    } finally {
      delete (Element.prototype as { animate?: unknown }).animate;
    }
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
  it('every button in the page frame, menu, sheet and counter has a name', () => {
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
  it('in the app: back closes the sheet, then the menu', () => {
    vi.useFakeTimers();
    let stack: BackStack | null = null;
    function Grab() { stack = useBackStack(); return null; }
    function Page() {
      const [sheet, setSheet] = useState(true);
      return (
        <PageShell title="صفحة" page="today">
          <Sheet open={sheet} title="الفضل" onClose={() => setSheet(false)}><p>نص</p></Sheet>
        </PageShell>
      );
    }
    render(<BackProvider browserHistory={false}><Grab /><Page /></BackProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'القائمة' }));
    // order of opening: sheet first (on mount), then the menu
    expect(screen.getByTestId('pull-menu').hidden).toBe(false);
    act(() => { stack!.handleBack(); });
    expect(screen.getByTestId('pull-menu').classList.contains('is-open')).toBe(false);
    expect(screen.queryByTestId('sheet')).not.toBeNull();
    act(() => { stack!.handleBack(); });
    // v23 closeSheet: it slides down and leaves 320 ms later; it takes no taps meanwhile
    expect(screen.getByTestId('sheet').className).toContain('is-leaving');
    expect(screen.getByTestId('sheet').hasAttribute('inert')).toBe(true);
    act(() => { vi.advanceTimersByTime(SHEET_LEAVE_MS); });
    expect(screen.queryByTestId('sheet')).toBeNull();
    expect(stack!.handleBack()).toBe(false);
    vi.useRealTimers();
  });
});

describe('Sheet motion, as v23 openSheet / closeSheet (S31)', () => {
  function Host({ onClose }: { onClose?: () => void }) {
    const [open, setOpen] = useState(true);
    return <BackProvider browserHistory={false}><Sheet open={open} title={open ? 'الفضل' : ''} onClose={() => { onClose?.(); setOpen(false); }}>{open ? <p>نص الفضل</p> : null}</Sheet></BackProvider>;
  }
  const touch = (el: Element, type: string, y: number) =>
    el.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { touches: [{ clientY: y }] }));

  it('rises two frames after it opens and keeps its words while it slides away', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
    render(<Host />);
    const layer = screen.getByTestId('sheet');
    expect(layer.className).not.toContain('is-on');
    act(() => { vi.advanceTimersByTime(40); });
    expect(layer.className).toContain('is-on');
    fireEvent.click(screen.getByRole('button', { name: 'إغلاق' }));
    expect(layer.className).not.toContain('is-on');
    expect(layer.textContent).toContain('نص الفضل');
    act(() => { vi.advanceTimersByTime(SHEET_LEAVE_MS); });
    expect(screen.queryByTestId('sheet')).toBeNull();
    vi.useRealTimers();
  });

  it('a pull down from its top of more than 90 px closes it; a shorter pull springs back', () => {
    const closed = vi.fn();
    render(<Host onClose={closed} />);
    const s = screen.getByRole('dialog');
    touch(s, 'touchstart', 100);
    touch(s, 'touchmove', 100 + SHEET_PULL_PX - 10);
    expect(s.style.transform).toBe(`translateY(${SHEET_PULL_PX - 10}px)`);
    touch(s, 'touchend', 0);
    expect(closed).not.toHaveBeenCalled();
    expect(s.style.transform).toBe('');
    touch(s, 'touchstart', 100);
    touch(s, 'touchmove', 100 + SHEET_PULL_PX + 5);
    act(() => { touch(s, 'touchend', 0); });
    expect(closed).toHaveBeenCalledTimes(1);
  });
});

describe('R11 and MK1: the left pull-out menu, as v23 (S21)', () => {
  const page = (go?: (id: string) => void) =>
    render(<BackProvider browserHistory={false}><PageShell title="ورد اليوم" page="today" onNavigate={go}><p>نص</p></PageShell></BackProvider>);
  it('MK1.2: a page has the saffron edge tab; the rail shows the five main pages, then the gear (D-EASY-1), with this one current', () => {
    page();
    const tab = screen.getByRole('button', { name: 'القائمة' });
    expect(tab.className).toContain('menu-tab');
    expect(tab.closest('header')).toBeNull();
    fireEvent.click(tab);
    const menu = screen.getByTestId('pull-menu');
    expect(menu.hidden).toBe(false);
    expect(tab.getAttribute('aria-expanded')).toBe('true');
    const items = within(menu).getAllByRole('button');
    expect(items.map((b) => b.textContent)).toEqual(['الرئيسية', 'مهامي', 'المكتبة', 'تقدّمي', 'برنامجي', 'الإعدادات']);
    expect(within(menu).getByRole('button', { name: 'مهامي' }).getAttribute('aria-current')).toBe('page');
  });
  it('v23: the open rail closes by itself after 6 s, not before', () => {
    vi.useFakeTimers();
    try {
      page();
      fireEvent.click(screen.getByRole('button', { name: 'القائمة' }));
      const menu = screen.getByTestId('pull-menu');
      act(() => { vi.advanceTimersByTime(5_900); });
      expect(menu.hidden).toBe(false);
      act(() => { vi.advanceTimersByTime(200); });
      expect(menu.classList.contains('is-open')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
  it('v23: a tap anywhere else, Esc or a drag back to the left closes it', () => {
    page();
    const tab = screen.getByRole('button', { name: 'القائمة' });
    const menu = screen.getByTestId('pull-menu');
    fireEvent.click(tab);
    fireEvent.click(screen.getByText('نص'));
    expect(menu.classList.contains('is-open')).toBe(false);
    fireEvent.click(tab);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(menu.classList.contains('is-open')).toBe(false);
    fireEvent.click(tab);
    const rail = menu.querySelector('.menu-panel')!;
    fireEvent.pointerDown(rail, { clientX: 70, clientY: 300 });
    fireEvent.pointerMove(rail, { clientX: 20, clientY: 302 });
    expect(menu.classList.contains('is-open')).toBe(false);
  });
  it('a closing rail slides back off the left edge in the panel time (0.36 s, D-PREM-2), then is gone (S31)', () => {
    vi.useFakeTimers();
    try {
      page();
      fireEvent.click(screen.getByRole('button', { name: 'القائمة' }));
      const menu = screen.getByTestId('pull-menu');
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(menu.classList.contains('is-leaving')).toBe(true);
      expect(menu.hidden).toBe(false);
      expect(menu.hasAttribute('inert')).toBe(true);
      act(() => { vi.advanceTimersByTime(MENU_LEAVE_MS); });
      expect(menu.hidden).toBe(true);
      expect(MENU_LEAVE_MS).toBe(360);
    } finally {
      vi.useRealTimers();
    }
  });
  it('v23: a drag to the right from the left edge opens it', () => {
    page();
    const edge = document.querySelector('.edge-swipe')!;
    fireEvent.pointerDown(edge, { clientX: 4, clientY: 300 });
    fireEvent.pointerMove(edge, { clientX: 40, clientY: 302 });
    expect(screen.getByTestId('pull-menu').hidden).toBe(false);
  });
  it('choosing a page goes there and closes the menu', () => {
    const go = vi.fn();
    page(go);
    fireEvent.click(screen.getByRole('button', { name: 'القائمة' }));
    fireEvent.click(within(screen.getByTestId('pull-menu')).getByRole('button', { name: 'المكتبة' }));
    expect(go).toHaveBeenCalledWith('library');
    expect(screen.getByTestId('pull-menu').classList.contains('is-open')).toBe(false);
  });
  it('v23 page tops: a main page has the big title and no back arrow; a full-screen page has the back arrow', () => {
    page();
    expect(screen.getByRole('heading', { level: 1 }).closest('header')!.className).toContain('mhero');
    expect(screen.queryByRole('button', { name: 'رجوع' })).toBeNull();
    cleanup();
    const go = vi.fn();
    render(<BackProvider browserHistory={false}><PageShell title="المصحف" page="quran" onNavigate={go}><p>نص</p></PageShell></BackProvider>);
    expect(screen.getByRole('heading', { level: 1 }).closest('header')!.className).toContain('ovh');
    fireEvent.click(screen.getByRole('button', { name: 'رجوع' }));
    expect(go).toHaveBeenCalledWith('home');
  });
  it('MK1.1: Home keeps its bottom bar and has no pull-out menu', () => {
    render(<BackProvider browserHistory={false}><HomeShell><p>الرئيسية</p></HomeShell></BackProvider>);
    expect(screen.queryByRole('button', { name: 'القائمة' })).toBeNull();
    expect(screen.getByRole('navigation', { name: 'الأقسام' })).toBeTruthy();
  });
  it('MK1.3: a full-screen view opened from Home has the pull-out menu', () => {
    render(
      <BackProvider browserHistory={false}>
        <HomeShell><FullView open title="حديث" onClose={() => {}}><p>نص</p></FullView></HomeShell>
      </BackProvider>,
    );
    const view = screen.getByTestId('full-view');
    expect(within(view).getByRole('button', { name: 'القائمة' })).toBeTruthy();
  });
});

describe('S21: v23 page changes', () => {
  const pages = (p: string) => <p>صفحة {p}</p>;
  it('without animation (tests, reduced motion) the next page shows at once', () => {
    const { rerender } = render(<Stage page="home" render={pages} />);
    rerender(<Stage page="library" render={pages} />);
    expect(document.querySelectorAll('.pg-slot')).toHaveLength(1);
    expect(screen.getByText('صفحة library')).toBeTruthy();
  });
  it('every page change turns like the Home cards (Mahdi, 16 Dec 2026: "Card flip everywhere")', () => {
    const runs: { el: Element; kf: Keyframe[]; o: KeyframeAnimationOptions; a: { onfinish: (() => void) | null } }[] = [];
    const proto = HTMLElement.prototype as unknown as { animate?: unknown };
    const old = proto.animate;
    proto.animate = function (this: Element, kf: Keyframe[], o: KeyframeAnimationOptions) {
      const a = { onfinish: null as (() => void) | null, oncancel: null, cancel() {} };
      runs.push({ el: this, kf, o, a });
      return a;
    };
    const turn = (i: number) => String(runs[i]!.kf.at(-1)!.transform);
    const from = (i: number) => String(runs[i]!.kf[0]!.transform);
    try {
      // on to a later main page: the old page turns to -90°, the new one turns in from 90°, past flat, and settles
      const { rerender } = render(<Stage page="home" render={pages} />);
      rerender(<Stage page="library" render={pages} />);
      const stage = () => document.querySelector('.stage')!.className;
      expect(stage()).toContain('is-flip');
      expect(stage()).toContain('is-fwd');
      expect(document.querySelectorAll('.pg-slot')).toHaveLength(2);
      expect(runs.map((r) => r.o.duration)).toEqual([230, 460]); // the page time of the motion system (D-PREM-2)
      expect((runs[0]!.el as HTMLElement).classList.contains('is-leaving')).toBe(true);
      expect(turn(0)).toContain('rotateY(-90deg)');
      expect(from(1)).toContain('rotateY(90deg)');
      expect(runs[1]!.kf.map((k) => String(k.transform)).join()).toContain('rotateY(-6deg)');
      expect(turn(1)).toContain('rotateY(0deg)');
      expect(runs.map((r) => String(r.kf[0]!.transform)).join()).not.toContain('rotateX');
      act(() => { runs[1]!.a.onfinish!(); });
      expect(document.querySelectorAll('.pg-slot')).toHaveLength(1);
      // a full-screen page opens with the same turn
      rerender(<Stage page="quran" render={pages} />);
      expect(stage()).toContain('is-fwd');
      expect(runs.at(-1)!.o.duration).toBe(460);
      expect(from(runs.length - 1)).toContain('rotateY(90deg)');
      act(() => { runs.at(-1)!.a.onfinish!(); });
      // and going back turns the other way
      rerender(<Stage page="home" render={pages} />);
      expect(stage()).toContain('is-back');
      expect(turn(runs.length - 2)).toContain('rotateY(90deg)');
      expect(from(runs.length - 1)).toContain('rotateY(-90deg)');
      act(() => { runs.at(-1)!.a.onfinish!(); });
      // the calendar no longer grows as a window: it turns too
      rerender(<Stage page="calendar" render={pages} />);
      expect(runs.at(-1)!.kf.some((k) => 'clipPath' in k)).toBe(false);
      expect(from(runs.length - 1)).toContain('rotateY(90deg)');
    } finally {
      proto.animate = old;
    }
  });
  it('a full-screen view turns in, and turns out before it closes', () => {
    const runs: { kf: Keyframe[]; a: { onfinish: (() => void) | null } }[] = [];
    const proto = HTMLElement.prototype as unknown as { animate?: unknown };
    const old = proto.animate;
    proto.animate = function (kf: Keyframe[]) {
      const a = { onfinish: null as (() => void) | null, oncancel: null, cancel() {} };
      runs.push({ kf, a });
      return a;
    };
    try {
      const closed = vi.fn();
      render(<BackProvider browserHistory={false}><FullView open title="حديث" onClose={closed}><p>نص</p></FullView></BackProvider>);
      expect(String(runs[0]!.kf[0]!.transform)).toContain('rotateY(90deg)');
      fireEvent.click(within(screen.getByTestId('full-view')).getByRole('button', { name: 'رجوع' }));
      expect(closed).not.toHaveBeenCalled();
      expect(String(runs[1]!.kf.at(-1)!.transform)).toContain('rotateY(90deg)');
      act(() => { runs[1]!.a.onfinish!(); });
      expect(closed).toHaveBeenCalledTimes(1);
    } finally {
      proto.animate = old;
    }
  });
});
