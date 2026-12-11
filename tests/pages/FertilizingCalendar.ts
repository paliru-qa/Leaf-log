import type { Locator, Page } from '@playwright/test';
import { uiName } from './uiName';

/** Fertilizing calendar side panel. */
export class FertilizingCalendar {
  readonly trigger: Locator;
  // CSS: calendar days are plain divs with no role.
  readonly todayCell: Locator;
  /** Plant names listed for the selected date (CSS: plain spans with no role). */
  readonly selectedPlantNames: Locator;

  constructor(page: Page) {
    this.trigger = page.getByRole('button', { name: uiName('Fertilizing Calendar', 'Календар підживлення') });
    this.todayCell = page.locator('#fertCalGrid .fertcal-today');
    this.selectedPlantNames = page.locator('#fertCalSelectedList .fertcal-plant-name');
  }

  /** Opens the calendar and selects today. */
  async openToday() {
    await this.trigger.click();
    await this.todayCell.click();
  }
}
