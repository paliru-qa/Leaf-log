import type { Locator, Page } from '@playwright/test';

/** Telegram reminder dialog (opened from the footer bell). */
export class ReminderDialog {
  readonly root: Locator;
  readonly overlay: Locator;
  readonly closeButton: Locator;
  readonly links: Locator;

  constructor(page: Page) {
    this.root = page.getByRole('dialog');
    this.overlay = page.locator('#reminderOverlay');
    this.closeButton = page.locator('#reminderClose');
    this.links = this.root.getByRole('link');
  }

  /** Dialog button by its visible name, e.g. "Продовжити" / "Continue". */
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
