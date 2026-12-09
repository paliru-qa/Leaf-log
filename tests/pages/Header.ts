import type { Locator, Page } from '@playwright/test';
import { uiName } from './uiName';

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
    this.logo = page.getByRole('button', { name: 'LeafLOG', exact: true });
    this.langButton = page.getByRole('button', { name: uiName('Змінити мову', 'Change language') });
    this.langList = page.getByRole('listbox', { name: uiName('Змінити мову', 'Change language') });
    this.langOptions = this.langList.getByRole('option');
    this.caretakerToggle = page.getByRole('button', { name: uiName('Режим доглядача', 'Caretaker mode') });
    this.bulkToggle = page.getByRole('button', { name: uiName('Відмітити кілька', 'Select multiple') });
    this.selectAllButton = page.getByRole('button', { name: uiName('Відмітити всі', 'Select all') });
    this.reorderToggle = page.getByRole('button', { name: uiName('Змінити порядок', 'Reorder') });
    // ID: the empty-state button has the same accessible name ("Додати рослину" / "Add plant").
    this.addPlantButton = page.locator('#addPlantBtn');
  }

  langOption(lang: Lang): Locator {
    return this.langList.getByRole('option', { name: lang === 'uk' ? 'UA' : 'EN', exact: true });
  }

  /** Rendered widths in px, rounded. Element geometry is read in the page because Playwright has no width assertion. */
  async buttonWidths(buttons: Locator[]): Promise<number[]> {
    return Promise.all(buttons.map((b) => b.evaluate((el) => Math.round(el.getBoundingClientRect().width))));
  }
}
