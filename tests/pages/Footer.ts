import type { Locator, Page } from '@playwright/test';
import { uiName } from './uiName';

/** Footer: tagline, list actions and the Telegram reminder control. */
export class Footer {
  readonly root: Locator;
  // CSS: tests assert the tagline text itself, so it cannot be found by that text.
  readonly tagline: Locator;
  readonly shareLinkButton: Locator;
  readonly newListButton: Locator;
  // ID: the bell's accessible name changes with the reminder state (off / on) and the language.
  readonly reminderButton: Locator;
  // ID: the icon is decorative (empty alt), so it has no role; tests check its src.
  readonly reminderIcon: Locator;

  constructor(page: Page) {
    this.root = page.getByRole('contentinfo');
    this.tagline = this.root.locator('.footer-tagline');
    this.shareLinkButton = this.root.getByRole('button', { name: uiName('Copy share link', 'Скопіювати посилання') });
    this.newListButton = this.root.getByRole('button', { name: uiName('Create your own list', 'Створити свій список') });
    this.reminderButton = page.locator('#reminderBtn');
    this.reminderIcon = page.locator('#reminderIcon');
  }
}
