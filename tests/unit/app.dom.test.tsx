// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from '../../src/App';

describe('App shell (step 0)', () => {
  it('renders the app title in Arabic', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('منهاجي الإيماني');
  });
});
