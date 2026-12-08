import type { Locator, Page } from '@playwright/test';
import { uiName } from './uiName';

/** Plant detail view: status, actions, navigation between plants and the "Ask AI" block. */
export class PlantDetailModal {
  // CSS: the overlay is not exposed as a dialog yet (A11Y-002), so it has no role to find it by.
  readonly root: Locator;
  readonly name: Locator;
  readonly closeButton: Locator;
  readonly waterButton: Locator;
  readonly fertButton: Locator;
  readonly editButton: Locator;
  readonly prevButton: Locator;
  readonly nextButton: Locator;
  /** "2 / 3" position counter (CSS: a plain span with no role). */
  readonly counter: Locator;
  // CSS: the info paragraphs have no accessible name.
  readonly waterInfo: Locator;
  readonly fertInfo: Locator;
  readonly instructions: Locator;
  /** Main photo (CSS: gallery thumbnails are images without alt, A11Y-004, so a role query is ambiguous). */
  readonly photo: Locator;
  readonly compareLink: Locator;
  /** The question field: the only text field in the details (its name comes from the placeholder only). */
  readonly questionInput: Locator;
  readonly askAiButton: Locator;
  // CSS: the answer box has no role (A11Y-010).
  readonly aiAnswer: Locator;

  constructor(page: Page) {
    this.root = page.locator('#detailOverlay');
    this.name = this.root.getByRole('heading', { level: 2 });
    this.closeButton = this.root.getByRole('button', { name: uiName('Закрити', 'Close') });
    this.waterButton = this.root.getByRole('button', { name: uiName('Полито', 'Watered') });
    this.fertButton = this.root.getByRole('button', { name: uiName('Удобрено', 'Fertilized') });
    this.editButton = this.root.getByRole('button', { name: uiName('Редагувати', 'Edit') });
    this.prevButton = this.root.getByRole('button', { name: uiName('Попередня рослина', 'Previous plant') });
    this.nextButton = this.root.getByRole('button', { name: uiName('Наступна рослина', 'Next plant') });
    this.counter = page.locator('#swipeCounter');
    this.waterInfo = page.locator('#detailWaterInfo');
    this.fertInfo = page.locator('#detailFertInfo');
    this.instructions = page.locator('#detailInstructions');
    this.photo = page.locator('#detailPhotoWrap img');
    this.compareLink = this.root.getByRole('button', {
      name: uiName('Порівняти фото до/після', 'Compare before/after photos'),
    });
    this.questionInput = this.root.getByRole('textbox');
    this.askAiButton = this.root.getByRole('button', { name: uiName('✨ Запитати ШІ', '✨ Ask AI') });
    this.aiAnswer = page.locator('#aiAnswerBox');
  }

  async close() {
    await this.closeButton.click();
  }

  async askAi(question: string) {
    await this.questionInput.fill(question);
    await this.askAiButton.click();
  }
}
