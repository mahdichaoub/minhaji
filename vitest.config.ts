import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Rules and data run in Node. Screen tests start with the line `// @vitest-environment jsdom`.
export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    environment: 'node',
    reporters: ['dot'],
    env: { TZ: 'Africa/Casablanca' },
  },
});
