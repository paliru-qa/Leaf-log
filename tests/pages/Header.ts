import type { Locator, Page } from '@playwright/test';

export type Lang = 'uk' | 'en';

/** Top bar: logo, language switcher, mode toggles and the add-plant button. */
export class Header {
  readonly logo: Locator;
  /** Language menu button: shows the current language (UA / EN). */
  readonly langButton: Locator;
  readonly langList: Locator;
  readonly langOptions: Locator;
  readonly caretakerToggle: Locator;
  readonly bulkToggle: Locator;
  readonly selectAllButton: Locator;
  readonly reorderToggle: Locator;
  readonly addPlantButton: Locator;

  constructor(readonly page: Page) {
    this.logo = page.locator('#homeLogoBtn');
    this.langButton = page.locator('#langSwitcherBtn');
    this.langList = page.locator('#langList');
    this.langOptions = page.getByRole('option');
    this.caretakerToggle = page.locator('#caretakerToggle');
    this.bulkToggle = page.locator('#bulkToggle');
    this.selectAllButton = page.locator('#selectAllBtn');
    this.reorderToggle = page.locator('#reorderToggle');
    this.addPlantButton = page.locator('#addPlantBtn');
  }

  langOption(lang: Lang): Locator {
    return this.page.locator(`#langList [data-value="${lang}"]`);
  }
}
