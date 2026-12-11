import type { Locator, Page } from '@playwright/test';
import { uiName } from './uiName';

export type FormCloseVia = 'closeButton' | 'cancel' | 'backdrop';

/** Add / edit plant form. */
export class PlantFormModal {
  // CSS: the overlay is not exposed as a dialog yet (A11Y-002).
  readonly root: Locator;
  readonly title: Locator;
  readonly nameInput: Locator;
  /** Hint under the name: the change applies to one language version only. */
  readonly nameLangHint: Locator;
  readonly latinInput: Locator;
  readonly roomInput: Locator;
  readonly waterFreqInput: Locator;
  readonly fertFreqInput: Locator;
  readonly instructionsInput: Locator;
  readonly aiGenerateButton: Locator;
  // CSS: the file input is hidden and has no accessible name; setInputFiles needs the input itself.
  readonly photoInput: Locator;
  // CSS: thumbnails are images without alt (A11Y-004).
  readonly photoThumbs: Locator;
  readonly saveButton: Locator;
  readonly deleteButton: Locator;
  /** The × button in the corner. */
  readonly closeButton: Locator;
  readonly cancelButton: Locator;

  constructor(page: Page) {
    this.root = page.locator('#formOverlay');
    this.title = this.root.getByRole('heading', { level: 2 });
    this.nameInput = this.root.getByRole('textbox', { name: uiName('Plant name *', 'Назва рослини *') });
    this.nameLangHint = this.root.getByRole('note');
    this.latinInput = this.root.getByRole('textbox', { name: uiName('Latin name', 'Латинська назва') });
    this.roomInput = this.root.getByRole('textbox', { name: uiName('Room / windowsill', 'Кімната / підвіконня') });
    this.waterFreqInput = this.root.getByRole('spinbutton', { name: uiName('Water every (days)', 'Полив кожні (днів)') });
    this.fertFreqInput = this.root.getByRole('spinbutton', { name: uiName('Fertilize every (days)', 'Добриво кожні (днів)') });
    this.instructionsInput = this.root.getByRole('textbox', { name: uiName('Care instructions', 'Інструкції з догляду') });
    this.aiGenerateButton = this.root.getByRole('button', { name: uiName('✨ Generate with AI', '✨ Згенерувати ШІ') });
    this.photoInput = page.locator('#photoInput');
    this.photoThumbs = page.locator('#photoThumbs .photo-thumb img');
    this.saveButton = this.root.getByRole('button', { name: uiName('Save', 'Зберегти') });
    this.deleteButton = this.root.getByRole('button', { name: uiName('Delete plant', 'Видалити рослину') });
    this.closeButton = this.root.getByRole('button', { name: uiName('Close', 'Закрити') });
    this.cancelButton = this.root.getByRole('button', { name: uiName('Cancel', 'Скасувати') });
  }

  /** Closes the form without saving: the × button, "Cancel", or a click on the backdrop. */
  async close(via: FormCloseVia) {
    if (via === 'closeButton') await this.closeButton.click();
    else if (via === 'cancel') await this.cancelButton.click();
    else await this.root.click({ position: { x: 5, y: 5 } });
  }
}
