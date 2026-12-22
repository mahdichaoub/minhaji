// @vitest-environment jsdom
// S35 step 1 (D-EASY-1): «الإعدادات» is one tap from Home and two from any other page, and back returns there.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { App } from '../../src/App';
import { memoryBackend } from '../../src/storage/store';

afterEach(cleanup);
const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('D-EASY-1: the gear', () => {
  it('is in Home\'s header, opens the settings, and back returns to Home', () => {
    render(<App backend={memoryBackend()} />);
    tap('الإعدادات');
    expect(screen.getByTestId('settings').dataset.section).toBe('adhan');
    tap('رجوع');
    expect(screen.getByTestId('home')).toBeTruthy();
  });

  it('is the last item of the side menu, and back returns to the page it was opened from', () => {
    render(<App backend={memoryBackend()} />);
    tap('المكتبة');
    tap('القائمة');
    const items = within(screen.getByTestId('pull-menu')).getAllByRole('button');
    expect(items.map((b) => b.textContent)).toEqual(['الرئيسية', 'مهامي', 'المكتبة', 'تقدّمي', 'برنامجي', 'الإعدادات']);
    fireEvent.click(items[5]!);
    expect(screen.getByTestId('settings')).toBeTruthy();
    tap('رجوع');
    expect(screen.getByTestId('library')).toBeTruthy();
  });

  it('Home\'s bottom bar keeps its five pages', () => {
    render(<App backend={memoryBackend()} />);
    expect(within(screen.getByRole('navigation', { name: 'الأقسام' })).getAllByRole('button')).toHaveLength(5);
  });
});
