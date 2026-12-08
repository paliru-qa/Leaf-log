import { test as base, expect } from '@playwright/test';
import { NOW } from './data/dates';
import type { Plant } from './data/plants';
import { FakeBackend } from './mocks/FakeBackend';
import { LeafLog } from './pages/LeafLog';

type OpenOptions = {
  plants?: Plant[];
  lang?: 'uk' | 'en';
  /** List id; unique per test by default. */
  id?: string;
  /** Do not open the app automatically, only prepare it. */
  path?: string;
};

type Fixtures = {
  backend: FakeBackend;
  listId: string;
  app: LeafLog;
  /** Opens the app with a fresh list. Returns the same app. */
  openApp: (opts?: OpenOptions) => Promise<LeafLog>;
};

export const test = base.extend<Fixtures>({
  // auto: the backend and clock mocks are enabled in EVERY test, even if
  // the test does not mention them. This way no test can accidentally touch the real database.
  backend: [
    async ({ page }, use) => {
      const backend = new FakeBackend();
      // Clock: a fixed "today" date, timers run naturally,
      // and clock.fastForward lets us "skip" the 15 s toast without waiting.
      await page.clock.install({ time: new Date(NOW) });
      // Google Fonts are not needed for the checks: blocking them keeps runs offline and faster.
      // Registered here, before any page.goto, so it covers every test.
      await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
      await backend.install(page);
      await use(backend);
    },
    { auto: true },
  ],

  listId: async ({}, use, testInfo) => {
    await use(`pw-${testInfo.workerIndex}-${Math.random().toString(36).slice(2, 8)}`);
  },

  app: async ({ page, backend, listId }, use) => {
    await use(new LeafLog(page, backend, listId));
  },

  openApp: async ({ page, backend, listId, app }, use) => {
    await use(async (opts: OpenOptions = {}) => {
      const id = opts.id ?? listId;
      if (opts.plants) backend.seed(id, opts.plants);
      if (opts.lang) {
        await page.addInitScript((lang) => localStorage.setItem('leaflog_lang', lang), opts.lang);
      }
      await page.goto(opts.path ?? `/?id=${id}`);
      return app;
    });
  },
});

export { expect };
