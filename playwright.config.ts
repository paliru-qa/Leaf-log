import { defineConfig, devices } from '@playwright/test';

// Default: index.html from this repository, served locally, so tests check the code before it is deployed.
// The live site is used only when BASE_URL is set explicitly (npm run test:live).
const LOCAL_URL = 'http://localhost:4173';
const baseURL = process.env.BASE_URL ?? LOCAL_URL;
const isLocal = /localhost|127\.0\.0\.1/.test(baseURL);

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // No retries: a test that fails once is a real failure or a flaky test, both must be seen.
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'html',
  use: {
    baseURL,
    // English browser: with no saved choice the app opens in English (LF-011).
    // Tests for the Ukrainian UI pick the language explicitly.
    locale: 'en-US',
    trace: 'retain-on-failure',
  },
  // A static server for index.html when running locally. The API is mocked in tests (tests/mocks/FakeBackend.ts).
  webServer: isLocal
    ? {
        command: 'npx http-server . -p 4173 -c-1 --silent',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
      }
    : undefined,
  projects: [
    // Server-side tests: API handlers are called directly, no browser is launched.
    { name: 'api', testDir: './tests/api' },
    // UI tests in Chromium against index.html with a mocked backend.
    { name: 'chromium', testDir: './tests/e2e', use: { ...devices['Desktop Chrome'] } },
  ],
});
