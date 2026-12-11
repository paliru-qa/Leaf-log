import type { Locator, Page } from '@playwright/test';
import { uiName } from './uiName';

/** Telegram reminder dialog (opened from the footer bell). */
export class ReminderDialog {
  readonly root: Locator;
  // CSS: the backdrop has no role; tests check that it is hidden after closing.
  readonly overlay: Locator;
  readonly closeButton: Locator;
  readonly links: Locator;

  constructor(page: Page) {
    this.root = page.getByRole('dialog');
    this.overlay = page.locator('#reminderOverlay');
    this.closeButton = this.root.getByRole('button', { name: uiName('Close', 'Закрити') });
    this.links = this.root.getByRole('link');
  }

  /** Dialog button by its visible name, e.g. "Continue" / "Продовжити". */
  button(name: string): Locator {
    return this.root.getByRole('button', { name });
  }
  link(name: string): Locator {
    return this.root.getByRole('link', { name });
  }
  text(text: string): Locator {
    return this.root.getByText(text);
  }
}
