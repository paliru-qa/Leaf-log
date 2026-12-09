import type { Locator, Page } from '@playwright/test';

/** "Before / after" photo comparison panel. */
export class PhotoComparison {
  // CSS: the name is a span inside the heading, next to the "before and after" subtitle.
  readonly plantName: Locator;

  constructor(page: Page) {
    this.plantName = page.locator('#compareplantName');
  }
}
