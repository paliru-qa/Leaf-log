import type { Locator, Page } from '@playwright/test';

/** Bottom bar of "Select multiple" mode and the undo toast shown after applying. */
export class BulkBar {
  readonly root: Locator;
  readonly count: Locator;
  readonly waterToggle: Locator;
  readonly fertToggle: Locator;
  readonly applyButton: Locator;
  readonly undoToast: Locator;
  readonly undoButton: Locator;

  constructor(page: Page) {
    this.root = page.locator('#bulkBar');
    this.count = page.locator('#bulkCount');
    this.waterToggle = page.locator('#bulkWaterToggle');
    this.fertToggle = page.locator('#bulkFertToggle');
    this.applyButton = page.locator('#bulkApplyBtn');
    this.undoToast = page.locator('#undoToast');
    this.undoButton = page.locator('#undoToastBtn');
  }
}
