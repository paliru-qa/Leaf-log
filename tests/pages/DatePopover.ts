import { expect, type Locator, type Page } from '@playwright/test';
import { uiName } from './uiName';

/** Date picker shown before watering / fertilizing (single plant and bulk). */
export class DatePopover {
  readonly root: Locator;
  readonly input: Locator;
  readonly confirmButton: Locator;

  constructor(page: Page) {
    this.root = page.getByTestId('date-popover');
    this.input = this.root.getByRole('textbox', { name: uiName('Date', 'Дата') });
    this.confirmButton = this.root.getByRole('button', { name: 'OK', exact: true });
  }

  /** Confirms the popover (the default date is "today"). */
  async confirm() {
    await expect(this.root).toBeVisible();
    await this.confirmButton.click();
    await expect(this.root).toBeHidden();
  }
}
