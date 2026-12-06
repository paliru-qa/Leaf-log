import { test as base, expect, type Page, type Locator, type Route } from '@playwright/test';

/**
 * "Today" for all tests. The browser clock is set to this date,
 * so watering/fertilizing statuses do not depend on the day of the run.
 * 12:00 UTC, so the local date is the same in any time zone.
 */
export const NOW = '2026-06-15T12:00:00Z';
export const TODAY = '2026-06-15';

/** Date N days before "today" in YYYY-MM-DD format. */
export function daysAgo(n: number): string {
  const d = new Date(`${TODAY}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

/** Minimal valid 1×1 PNG, so "photos" can be uploaded without files in the repository. */
export const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
export const PNG_DATA_URL = `data:image/png;base64,${PNG_1X1.toString('base64')}`;

export type Plant = {
  id: string;
  name: string;
  latin: string;
  room: string;
  waterFreq: number;
  lastWatered: string;
  fertEnabled: boolean;
  fertFreq: number;
  lastFertilized: string;
  instructions: string;
  /** English version (LC-001): optional fields. */
  nameEn?: string;
  instructionsEn?: string;
};

let plantCounter = 0;

/**
 * Plant factory. By default everything is "fresh" (watered and fertilized today).
 * Override only what matters for the test.
 */
export function makePlant(overrides: Partial<Plant> = {}): Plant {
  plantCounter += 1;
  return {
    id: `p_test${plantCounter}`,
    name: `Рослина ${plantCounter}`,
    latin: '',
    room: '',
    waterFreq: 7,
    lastWatered: TODAY,
    fertEnabled: true,
    fertFreq: 30,
    lastFertilized: TODAY,
    instructions: '',
    ...overrides,
  };
}

type Photo = { id: string; url: string; date: string | null };

/**
 * In-memory replacement of the backend (/api/plants, /api/photo).
 * Tests never touch the real Upstash Redis and do not depend on each other.
 */
export class FakeBackend {
  private lists = new Map<string, Plant[]>();
  private photos = new Map<string, Photo[]>();
  /** All writes to /api/plants (POST), in the order received. */
  plantWrites: { id: string; plants: Plant[] }[] = [];
  /** Requests to /api/diagnose and /api/generate-instructions. */
  aiRequests: string[] = [];
  photoDeletes: string[] = [];
  /** Requests to /api/reminders (Telegram reminder), in the order received. */
  reminderRequests: { method: string; query: string; body: any }[] = [];
  /** What the mocked /api/reminders answers. Tests change these values. */
  reminder = {
    requestStatus: 200,
    codeStatus: 'pending' as 'pending' | 'linked' | 'expired',
    offStatus: 200,
    botUrl: `https://t.me/leaflog_reminder_bot?start=${'c'.repeat(32)}`,
  };

  seed(listId: string, plants: Plant[]) {
    this.lists.set(listId, structuredClone(plants));
  }
  seedPhotos(listId: string, plantId: string, photos: Photo[]) {
    this.photos.set(`${listId}:${plantId}`, photos);
  }
  plants(listId: string): Plant[] {
    return this.lists.get(listId) ?? [];
  }
  plant(listId: string, name: string): Plant | undefined {
    return this.plants(listId).find((p) => p.name === name);
  }
  photosOf(listId: string, plantId: string): Photo[] {
    return this.photos.get(`${listId}:${plantId}`) ?? [];
  }

  async install(page: Page) {
    await page.route('**/api/plants**', async (route) => {
      const req = route.request();
      if (req.method() === 'GET') {
        const id = new URL(req.url()).searchParams.get('id') ?? '';
        return route.fulfill({ json: { plants: this.plants(id) } });
      }
      const body = req.postDataJSON() as { id: string; plants: Plant[] };
      this.lists.set(body.id, body.plants);
      this.plantWrites.push(structuredClone(body));
      return route.fulfill({ json: { ok: true } });
    });

    await page.route('**/api/photo**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      if (req.method() === 'GET') {
        const key = `${url.searchParams.get('id')}:${url.searchParams.get('plantId')}`;
        return route.fulfill({ json: { photo: this.photos.get(key) ?? null } });
      }
      if (req.method() === 'DELETE') {
        const key = `${url.searchParams.get('id')}:${url.searchParams.get('plantId')}`;
        this.photos.delete(key);
        this.photoDeletes.push(url.searchParams.get('plantId') ?? '');
        return route.fulfill({ json: { ok: true } });
      }
      const body = req.postDataJSON() as { id: string; plantId: string; photo: Photo[] | null };
      const key = `${body.id}:${body.plantId}`;
      if (body.photo) this.photos.set(key, body.photo);
      else this.photos.delete(key);
      return route.fulfill({ json: { ok: true } });
    });

    await page.route('**/api/reminders**', async (route) => {
      const req = route.request();
      const url = new URL(req.url());
      const body = req.method() === 'POST' ? req.postDataJSON() : null;
      this.reminderRequests.push({ method: req.method(), query: url.search, body });
      if (req.method() === 'GET') return route.fulfill({ json: { status: this.reminder.codeStatus } });
      if (body?.action === 'request-code') {
        if (this.reminder.requestStatus !== 200) return route.fulfill({ status: this.reminder.requestStatus, json: { error: 'mocked' } });
        return route.fulfill({ json: { code: 'c'.repeat(32), token: 't'.repeat(32), botUrl: this.reminder.botUrl } });
      }
      if (this.reminder.offStatus !== 200) return route.fulfill({ status: this.reminder.offStatus, json: { error: 'mocked' } });
      return route.fulfill({ json: { ok: true } });
    });

    // AI is "unavailable" by default: the silent auto-suggest on blur of the name field
    // then changes nothing in the form. AI tests override these routes.
    const aiOff = async (route: Route) => {
      this.aiRequests.push(route.request().url());
      await route.fulfill({ status: 500, json: { error: 'AI mocked off' } });
    };
    await page.route('**/api/generate-instructions', aiOff);
    await page.route('**/api/diagnose', aiOff);
  }
}

/** Page wrapper: locators by id (defined in index.html) and common actions. */
export class LeafLog {
  constructor(
    readonly page: Page,
    readonly backend: FakeBackend,
    readonly listId: string,
  ) {}

  // --- header and modes
  /** Language menu button in the header: shows the current language (UA / EN). */
  readonly langButton = () => this.page.locator('#langSwitcherBtn');
  readonly langOption = (lang: 'uk' | 'en') => this.page.locator(`#langList [data-value="${lang}"]`);
  /** Opens the menu and picks a language, like a user would. */
  async setLang(lang: 'uk' | 'en') {
    await this.langButton().click();
    await this.langOption(lang).click();
  }
  /** Picks the other language. */
  async toggleLang() {
    const current = await this.page.locator('html').getAttribute('lang');
    await this.setLang(current === 'uk' ? 'en' : 'uk');
  }
  /**
   * Same, but the clicks are dispatched on the elements directly: for tests where a modal covers the header.
   * We check the re-rendering logic itself, not clickability.
   */
  async toggleLangDirect() {
    const current = await this.page.locator('html').getAttribute('lang');
    const next = current === 'uk' ? 'en' : 'uk';
    await this.langButton().dispatchEvent('click');
    await this.langOption(next).dispatchEvent('click');
  }
  readonly caretakerToggle = () => this.page.locator('#caretakerToggle');
  readonly bulkToggle = () => this.page.locator('#bulkToggle');
  readonly reorderToggle = () => this.page.locator('#reorderToggle');
  readonly addPlantButton = () => this.page.locator('#addPlantBtn');
  readonly logo = () => this.page.locator('#homeLogoBtn');

  // --- list
  readonly cards = () => this.page.locator('#plantGrid .plant-card');
  /** Card names in on-screen order. */
  readonly cardNames = () => this.page.locator('#plantGrid .plant-card .card-name');
  waterBadge(name: string): Locator {
    return this.card(name).locator('.badge').nth(0);
  }
  fertBadge(name: string): Locator {
    return this.card(name).locator('.badge').nth(1);
  }
  card(name: string): Locator {
    return this.page.locator('#plantGrid .plant-card', { hasText: name });
  }
  readonly emptyState = () => this.page.locator('#emptyState');
  readonly filterEmptyState = () => this.page.locator('#filterEmptyState');
  chip(key: string): Locator {
    return this.page.locator(`#legend .legend-chip[data-key="${key}"]`);
  }

  // --- details
  readonly detail = () => this.page.locator('#detailOverlay');
  readonly detailName = () => this.page.locator('#detailName');
  readonly detailClose = () => this.page.locator('#detailOverlay [data-close-detail]');

  // --- form
  readonly form = () => this.page.locator('#formOverlay');
  readonly formTitle = () => this.page.locator('#formTitle');
  readonly nameInput = () => this.page.locator('#nameInput');
  readonly saveButton = () => this.form().locator('button[type="submit"]');

  // --- date popover
  readonly popover = () => this.page.locator('#datePopover');
  readonly popoverInput = () => this.page.locator('#datePopoverInput');
  readonly popoverOk = () => this.page.locator('#datePopoverConfirm');

  // --- bulk
  // --- Telegram reminder (footer control and dialog)
  readonly reminderButton = () => this.page.locator('#reminderBtn');
  readonly reminderIcon = () => this.page.locator('#reminderIcon');
  readonly reminderDialog = () => this.page.getByRole('dialog');
  readonly reminderOverlay = () => this.page.locator('#reminderOverlay');

  readonly bulkBar = () => this.page.locator('#bulkBar');
  readonly bulkCount = () => this.page.locator('#bulkCount');
  readonly undoToast = () => this.page.locator('#undoToast');

  async openCard(name: string) {
    await this.card(name).click();
    await expect(this.detail()).toBeVisible();
    await expect(this.detailName()).toHaveText(name);
  }

  async fillAndSavePlant(name: string) {
    await this.nameInput().fill(name);
    await this.saveButton().click();
    await expect(this.form()).toBeHidden();
  }

  /** Confirms the date popover (the default date is "today"). */
  async confirmPopover() {
    await expect(this.popover()).toBeVisible();
    await this.popoverOk().click();
    await expect(this.popover()).toBeHidden();
  }
}

export type Dialogs = { type: string; message: string }[];

/**
 * Log of system dialogs (alert/confirm/prompt). accept=true means "OK", false means "Cancel".
 * Without this Playwright silently dismisses dialogs and the test never learns about them.
 */
export function captureDialogs(page: Page, accept = true): Dialogs {
  const log: Dialogs = [];
  page.on('dialog', async (d) => {
    log.push({ type: d.type(), message: d.message() });
    if (accept) await d.accept();
    else await d.dismiss();
  });
  return log;
}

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
