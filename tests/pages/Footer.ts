import type { Locator, Page } from '@playwright/test';

/** Footer: tagline, list actions and the Telegram reminder control. */
export class Footer {
  readonly tagline: Locator;
  readonly shareLinkButton: Locator;
  readonly newListButton: Locator;
  readonly reminderButton: Locator;
  readonly reminderIcon: Locator;

  constructor(page: Page) {
    this.tagline = page.locator('.footer-tagline');
    this.shareLinkButton = page.locator('#shareLinkBtn');
    this.newListButton = page.locator('#newListBtn');
    this.reminderButton = page.locator('#reminderBtn');
    this.reminderIcon = page.locator('#reminderIcon');
  }
}
