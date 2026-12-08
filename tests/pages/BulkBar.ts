import type { Locator, Page } from '@playwright/test';
import { uiName } from './uiName';

/** Bottom bar of "Select multiple" mode and the undo toast shown after applying. */
export class BulkBar {
  readonly root: Locator;
  // CSS: the counter is a plain span with no role (A11Y-010).
  readonly count: Locator;
  readonly waterToggle: Locator;
  readonly fertToggle: Locator;
  readonly applyButton: Locator;
  readonly undoToast: Locator;
  readonly undoButton: Locator;

  constructor(page: Page) {
    this.root = page.getByTestId('bulk-bar');
    this.count = page.locator('#bulkCount');
    this.waterToggle = this.root.getByRole('button', { name: uiName('Полито', 'Watered') });
    this.fertToggle = this.root.getByRole('button', { name: uiName('Удобрено', 'Fertilized') });
    this.applyButton = this.root.getByRole('button', { name: uiName('Застосувати', 'Apply') });
    this.undoToast = page.getByTestId('undo-toast');
    this.undoButton = this.undoToast.getByRole('button', { name: uiName('Скасувати дію', 'Undo') });
  }
}
