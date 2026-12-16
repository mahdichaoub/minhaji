// @vitest-environment jsdom
// D-VER-1: «برنامجي» shows which build is open, so a phone test can be matched to it.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../src/App';
import { versionLine } from '../../src/build-info';
import { memoryBackend } from '../../src/storage/store';

afterEach(cleanup);

describe('the version line', () => {
  it('reads as the version and the build moment, or the version alone', () => {
    expect(versionLine('0.1.0', '16/12 13:52')).toBe('الإصدار 0.1.0 · بُني 16/12 13:52');
    expect(versionLine('0.1.0', '')).toBe('الإصدار 0.1.0');
  });
  it('shows in «برنامجي» › «الصلاة والتنبيهات», in the look card', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByRole('button', { name: 'برنامجي' }));
    fireEvent.click(screen.getByRole('tab', { name: 'الصلاة والتنبيهات' }));
    const line = screen.getByTestId('pg-version');
    expect(line.textContent).toMatch(/^الإصدار \S+/);
    expect(screen.getByTestId('pg-look').contains(line)).toBe(true);
  });
});
