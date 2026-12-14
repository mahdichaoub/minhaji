// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/App';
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
    fireEvent.click(screen.getByRole('button', { name: 'المكتبة' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('المكتبة');
    expect(screen.getByRole('button', { name: 'القائمة' })).toBeTruthy();
    expect(screen.getByText(/قيد الإنشاء/)).toBeTruthy();
  });

  it('opens «عدّاد التسبيح» from Home (S06)', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'التسبيح' }));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('عدّاد التسبيح');
    expect(screen.getByTestId('tasbih')).toBeTruthy();
  });
});
