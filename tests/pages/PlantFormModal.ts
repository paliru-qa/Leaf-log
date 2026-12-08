import type { Locator, Page } from '@playwright/test';

/** Add / edit plant form. */
export class PlantFormModal {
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
  readonly photoInput: Locator;
  readonly photoThumbs: Locator;
  readonly saveButton: Locator;
  readonly deleteButton: Locator;
  /** The × button in the corner. */
  readonly closeButton: Locator;
  /** Any element that closes the form (× and "Cancel"). */
  readonly closeControls: Locator;
  readonly cancelButton: Locator;

  constructor(page: Page) {
    this.root = page.locator('#formOverlay');
    this.title = page.locator('#formTitle');
    this.nameInput = page.locator('#nameInput');
    this.nameLangHint = page.locator('#nameLangHint');
    this.latinInput = page.locator('#latinInput');
    this.roomInput = page.locator('#roomInput');
    this.waterFreqInput = page.locator('#waterFreqInput');
    this.fertFreqInput = page.locator('#fertFreqInput');
    this.instructionsInput = page.locator('#instructionsInput');
    this.aiGenerateButton = page.locator('#aiGenerateBtn');
    this.photoInput = page.locator('#photoInput');
    this.photoThumbs = page.locator('#photoThumbs .photo-thumb img');
    this.saveButton = this.root.locator('button[type="submit"]');
    this.deleteButton = page.locator('#deleteBtn');
    this.closeButton = this.root.locator('.close-btn[data-close-form]');
    this.closeControls = this.root.locator('[data-close-form]');
    this.cancelButton = this.root.getByRole('button', { name: /^(Скасувати|Cancel)$/ });
  }
}
