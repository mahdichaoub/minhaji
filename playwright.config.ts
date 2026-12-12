import { defineConfig, devices } from '@playwright/test';

// Same clock for Node and the browser, so fixed test dates mean the same day in both.
process.env.TZ = 'Africa/Casablanca';

const phone = {
  ...devices['Pixel 5'],
  locale: 'ar-MA',
  timezoneId: 'Africa/Casablanca',
  isMobile: true,
  hasTouch: true,
};

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['line'], ['html', { open: 'never' }]] : 'line',
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'phone-360x645', use: { ...phone, viewport: { width: 360, height: 645 } } },
    { name: 'phone-360x560', use: { ...phone, viewport: { width: 360, height: 560 } } },
  ],
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
