// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App, parsePage } from '../../src/App';
import { memoryBackend } from '../../src/storage/store';

afterEach(cleanup);

describe('App', () => {
  it('opens on Home (S04)', () => {
    render(<App backend={memoryBackend()} />);
    expect(screen.getByTestId('home')).toBeTruthy();
    expect(screen.getByText('السلام عليكم ورحمة الله')).toBeTruthy();
  });

  it('a page not built yet opens with the menu (MK1.2) and says so', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'تقدّمي' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('تقدّمي');
    expect(screen.getByRole('button', { name: 'القائمة' })).toBeTruthy();
    expect(screen.getByText(/قيد الإنشاء/)).toBeTruthy();
  });

  it('opens «المكتبة» and «برنامجي» from the menu (S10)', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'المكتبة' }));
    expect(screen.getByTestId('library')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'القائمة' }));
    fireEvent.click(screen.getByRole('button', { name: 'برنامجي' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('برنامجي');
    expect(screen.getByTestId('programme')).toBeTruthy();
  });


  it('opens «التقويم وأوقات الصلاة» from the Home prayers card (S09)', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'التقويم ‹', hidden: true }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('التقويم وأوقات الصلاة');
    expect(screen.getByTestId('calendar')).toBeTruthy();
  });

  it('opens «عدّاد التسبيح» from Home (S06)', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'التسبيح' }));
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
