// @vitest-environment jsdom
// D-VER-1: «الإعدادات» shows which build is open, so a phone test can be matched to it.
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
  it('shows in «الإعدادات» › «حول التطبيق» (D-SET-2)', () => {
    render(<App backend={memoryBackend()} />);
    fireEvent.click(screen.getByTestId('home-gear'));
    const line = screen.getByTestId('st-version');
    expect(line.textContent).toMatch(/^الإصدار \S+/);
    expect(screen.getByTestId('st-about').contains(line)).toBe(true);
  });
});
