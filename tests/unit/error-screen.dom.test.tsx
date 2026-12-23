// @vitest-environment jsdom
// D-CRASH-1: a screen that breaks shows a message and a way back, never a blank app.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ErrorScreen } from '../../src/ui/ErrorScreen';

const Broken = (): never => { throw new Error('boom'); };

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('D-CRASH-1 error screen', () => {
  it('shows the app as usual when nothing breaks', () => {
    render(<ErrorScreen><p>the app</p></ErrorScreen>);
    expect(screen.getByText('the app')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows a message with one button that opens the app again', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const reload = vi.fn();
    render(<ErrorScreen onReload={reload}><Broken /></ErrorScreen>);
    expect(screen.getByRole('alert').textContent).toContain('حدث خطأ');
    fireEvent.click(screen.getByRole('button', { name: 'أعد فتح التطبيق' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
