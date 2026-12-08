import { expect, type Page, type Locator } from '@playwright/test';
import type { FakeBackend } from '../mocks/FakeBackend';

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
