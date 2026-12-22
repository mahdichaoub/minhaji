// @vitest-environment jsdom
// S35 step 4 (D-EASY-4): the line under «برنامجي» says what the open tab holds. (The 48 px tabs: programme.spec.)
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/App';
import { memoryBackend } from '../../src/storage/store';

afterEach(cleanup);
it('D-EASY-4: each tab has its own line, and the version is in «حول التطبيق»', () => {
  render(<App backend={memoryBackend()} />);
  const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
  tap('برنامجي');
  const sub = () => document.querySelector('.mhero-sub')!.textContent;
  expect(sub()).toContain('أذكارك');
  fireEvent.click(screen.getByRole('tab', { name: 'الصلاة والتنبيهات' }));
  expect(sub()).toContain('الأذان');
  fireEvent.click(screen.getByRole('tab', { name: 'وقتي' }));
  expect(sub()).toContain('نومك');
  tap('الإعدادات');
  fireEvent.click(screen.getByTestId('st-go-help'));
  expect(screen.getByTestId('st-version').textContent).toContain('الإصدار');
});
