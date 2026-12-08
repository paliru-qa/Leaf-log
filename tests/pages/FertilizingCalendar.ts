import type { Locator, Page } from '@playwright/test';

/** Fertilizing calendar side panel. */
export class FertilizingCalendar {
  readonly trigger: Locator;
  readonly todayCell: Locator;
  /** Plant names listed for the selected date. */
  readonly selectedPlantNames: Locator;

  constructor(page: Page) {
    this.trigger = page.locator('#fertCalTriggerBtn');
    this.todayCell = page.locator('#fertCalGrid .fertcal-today');
    this.selectedPlantNames = page.locator('#fertCalSelectedList .fertcal-plant-name');
  }

  /** Opens the calendar and selects today. */
  async openToday() {
    await this.trigger.click();
    await this.todayCell.click();
  }
}
