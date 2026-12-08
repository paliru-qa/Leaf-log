import { expect, type Locator, type Page } from '@playwright/test';

/** Date picker shown before watering / fertilizing (single plant and bulk). */
export class DatePopover {
  readonly root: Locator;
  readonly input: Locator;
  readonly confirmButton: Locator;

  constructor(page: Page) {
    this.root = page.locator('#datePopover');
    this.input = page.locator('#datePopoverInput');
    this.confirmButton = page.locator('#datePopoverConfirm');
  }

  /** Confirms the popover (the default date is "today"). */
  async confirm() {
    await expect(this.root).toBeVisible();
    await this.confirmButton.click();
    await expect(this.root).toBeHidden();
  }
}
