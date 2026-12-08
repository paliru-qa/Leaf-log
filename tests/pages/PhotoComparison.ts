import type { Locator, Page } from '@playwright/test';

/** "Before / after" photo comparison panel. */
export class PhotoComparison {
  readonly plantName: Locator;

  constructor(page: Page) {
    this.plantName = page.locator('#compareplantName');
  }
}
