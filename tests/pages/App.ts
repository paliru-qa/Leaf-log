import { expect, type Locator, type Page } from '@playwright/test';
import { BulkBar } from './BulkBar';
import { DatePopover } from './DatePopover';
import { FertilizingCalendar } from './FertilizingCalendar';
import { Footer } from './Footer';
import { Header, type Lang } from './Header';
import { PhotoComparison } from './PhotoComparison';
import { PlantDetailModal } from './PlantDetailModal';
import { PlantFormModal } from './PlantFormModal';
import { PlantList } from './PlantList';
import { ReminderDialog } from './ReminderDialog';

export type PlantFormFields = {
  name?: string;
  latin?: string;
  room?: string;
  waterFreq?: string;
  instructions?: string;
};

/** LeafLog page: composes the components and keeps actions that span several of them. */
export class App {
  /** The <html> element: its lang attribute is the current UI language. */
  readonly document: Locator;
  /** Every <img> on the page (used to check image sources). */
  readonly images: Locator;
  readonly header: Header;
  readonly list: PlantList;
  readonly detail: PlantDetailModal;
  readonly form: PlantFormModal;
  readonly popover: DatePopover;
  readonly bulk: BulkBar;
  readonly reminder: ReminderDialog;
  readonly footer: Footer;
  readonly fertCalendar: FertilizingCalendar;
  readonly comparison: PhotoComparison;

  constructor(readonly page: Page) {
    this.document = page.locator('html');
    this.images = page.locator('img');
    this.header = new Header(page);
    this.list = new PlantList(page);
    this.detail = new PlantDetailModal(page);
    this.form = new PlantFormModal(page);
    this.popover = new DatePopover(page);
    this.bulk = new BulkBar(page);
    this.reminder = new ReminderDialog(page);
    this.footer = new Footer(page);
    this.fertCalendar = new FertilizingCalendar(page);
    this.comparison = new PhotoComparison(page);
  }

  async openCard(name: string) {
    await this.list.card(name).click();
    await expect(this.detail.root).toBeVisible();
    await expect(this.detail.name).toHaveText(name);
  }

  /** Opens the plant's details, then its edit form. */
  async openEditForm(name: string) {
    await this.openCard(name);
    await this.detail.editButton.click();
    await expect(this.form.root).toBeVisible();
  }

  /**
   * Opens the plant's Edit form and presses Delete. The answer to the confirm dialog
   * (OK or Cancel) is set in the test with captureDialogs(page, accept), which also records the message.
   */
  async deletePlant(name: string) {
    await this.openEditForm(name);
    await this.form.deleteButton.click();
  }

  async fillPlantForm(fields: PlantFormFields) {
    if (fields.name !== undefined) await this.form.nameInput.fill(fields.name);
    if (fields.latin !== undefined) await this.form.latinInput.fill(fields.latin);
    if (fields.room !== undefined) await this.form.roomInput.fill(fields.room);
    if (fields.waterFreq !== undefined) await this.form.waterFreqInput.fill(fields.waterFreq);
    if (fields.instructions !== undefined) await this.form.instructionsInput.fill(fields.instructions);
  }

  async savePlant() {
    await this.form.saveButton.click();
    await expect(this.form.root).toBeHidden();
  }

  /** Opens the menu and picks a language, like a user would. */
  async setLang(lang: Lang) {
    await this.header.langButton.click();
    await this.header.langOption(lang).click();
  }

  /** Picks the other language. */
  async toggleLang() {
    await this.setLang((await this.currentLang()) === 'uk' ? 'en' : 'uk');
  }

  /**
   * Same, but the clicks are dispatched on the elements directly: for tests where a modal covers the header.
   * We check the re-rendering logic itself, not clickability.
   */
  async toggleLangDirect() {
    const next = (await this.currentLang()) === 'uk' ? 'en' : 'uk';
    await this.header.langButton.dispatchEvent('click');
    await this.header.langOption(next).dispatchEvent('click');
  }

  private async currentLang() {
    return this.document.getAttribute('lang');
  }
}
