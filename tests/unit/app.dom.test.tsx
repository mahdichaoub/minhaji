// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { App, parsePage } from '../../src/App';
import { memoryBackend } from '../../src/storage/store';

afterEach(cleanup);

describe('App', () => {
  it('opens on Home (S04)', () => {
    render(<App backend={memoryBackend()} />);
    expect(screen.getByTestId('home')).toBeTruthy();
    expect(screen.getByText('السلام عليكم ورحمة الله')).toBeTruthy();
  });

  const tab = (name: string) => within(screen.getByRole('navigation', { name: 'الأقسام' })).getByRole('button', { name });
  const more = (name: string) => {
    fireEvent.click(tab('المزيد'));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('المزيد');
    fireEvent.click(within(screen.getByTestId('more')).getByRole('button', { name }));
  };

  it('S17: the four tabs open Home, the wird, the tasbih and «المزيد», and light the current one', () => {
    render(<App backend={memoryBackend()} />);
    expect(tab('الرئيسية').getAttribute('aria-current')).toBe('page');
    fireEvent.click(tab('الورد'));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('ورد اليوم');
    expect(tab('الورد').getAttribute('aria-current')).toBe('page');
    fireEvent.click(tab('المسبحة'));
    expect(screen.getByTestId('tasbih')).toBeTruthy();
    fireEvent.click(tab('المزيد'));
    expect(screen.getByTestId('more')).toBeTruthy();
    expect(tab('المزيد').getAttribute('aria-current')).toBe('page');
    fireEvent.click(tab('الرئيسية'));
    expect(screen.getByTestId('home')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'القائمة' })).toBeNull();
  });

  it('S17: «المزيد» lists every page without a tab, and each opens', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(tab('المزيد'));
    const rows = within(screen.getByTestId('more')).getAllByRole('button').map((b) => b.textContent);
    expect(rows).toEqual(['المصحف', 'الأربعون النووية', 'المكتبة', 'التقويم وأوقات الصلاة', 'تقدّمي', 'برنامجي', 'الصلاة والتنبيهات']);
    more('التقويم وأوقات الصلاة');
    expect(screen.getByTestId('calendar')).toBeTruthy();
    expect(tab('المزيد').getAttribute('aria-current')).toBe('page');
  });

  it('opens «تقدّمي» from «المزيد» (S11)', () => {
    render(<App backend={memoryBackend()} />);
    more('تقدّمي');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('تقدّمي');
    expect(screen.getByTestId('progress')).toBeTruthy();
  });

  it('opens «المكتبة» from its Home tile and «برنامجي» from «المزيد» (S10)', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(within(screen.getByRole('navigation', { name: 'اختصارات' })).getByRole('button', { name: 'الأذكار' }));
    expect(screen.getByTestId('library')).toBeTruthy();
    more('برنامجي');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('برنامجي');
    expect(screen.getByTestId('programme')).toBeTruthy();
    fireEvent.click(tab('المزيد'));
    fireEvent.click(within(screen.getByTestId('more')).getByRole('button', { name: 'الصلاة والتنبيهات' }));
    expect(screen.getByRole('tab', { name: /الصلاة والتنبيهات/ }).getAttribute('aria-selected')).toBe('true');
  });


  it('opens «التقويم وأوقات الصلاة» from the Home prayers card (S09)', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'التقويم ‹', hidden: true }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('التقويم وأوقات الصلاة');
    expect(screen.getByTestId('calendar')).toBeTruthy();
  });

  it('opens «عدّاد التسبيح» from its Home tile (S06)', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(within(screen.getByRole('navigation', { name: 'اختصارات' })).getByRole('button', { name: 'المسبحة' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('عدّاد التسبيح');
    expect(screen.getByTestId('tasbih')).toBeTruthy();
  });

  it('opens «المصحف» from Home, and a Quran link opens its surah (S07)', async () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'المصحف' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('المصحف');
    expect(await screen.findByTestId('quran-index')).toBeTruthy();
    expect(parsePage('quran:18:1')).toEqual({ id: 'quran', at: { s: 18, a: 1 } });
    expect(parsePage('quran:200:1')).toEqual({ id: 'quran' });
  });

  it('opens «الأربعون النووية» from Home, and «nawawi:<n>» opens one hadith (S08)', async () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'الأربعون' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('الأربعون النووية');
    expect(await screen.findByTestId('nawawi-index')).toBeTruthy();
    expect(parsePage('nawawi:7')).toEqual({ id: 'nawawi', hadith: 7 });
    expect(parsePage('nawawi:43')).toEqual({ id: 'nawawi' });
    expect(parsePage('nawawi')).toEqual({ id: 'nawawi' });
  });
});
