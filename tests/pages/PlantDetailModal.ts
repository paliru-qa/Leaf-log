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
  /** The "Ask AI" question field. */
  readonly questionInput: Locator;
  readonly askAiButton: Locator;
  // CSS: the answer box has no role (A11Y-010).
  readonly aiAnswer: Locator;

  constructor(page: Page) {
    this.root = page.locator('#detailOverlay');
    this.name = this.root.getByRole('heading', { level: 2 });
    this.closeButton = this.root.getByRole('button', { name: uiName('Close', 'Закрити') });
    this.waterButton = this.root.getByRole('button', { name: uiName('Watered', 'Полито') });
    this.fertButton = this.root.getByRole('button', { name: uiName('Fertilized', 'Удобрено') });
    this.editButton = this.root.getByRole('button', { name: uiName('Edit', 'Редагувати') });
    this.prevButton = this.root.getByRole('button', { name: uiName('Previous plant', 'Попередня рослина') });
    this.nextButton = this.root.getByRole('button', { name: uiName('Next plant', 'Наступна рослина') });
    this.counter = page.locator('#swipeCounter');
    this.waterInfo = page.locator('#detailWaterInfo');
    this.fertInfo = page.locator('#detailFertInfo');
    this.instructions = page.locator('#detailInstructions');
    this.photo = page.locator('#detailPhotoWrap img');
    this.compareLink = this.root.getByRole('button', {
      name: uiName('Compare before/after photos', 'Порівняти фото до/після'),
    });
    this.questionInput = this.root.getByRole('textbox', { name: uiName('Question about the plant', 'Питання про рослину') });
    this.askAiButton = this.root.getByRole('button', { name: uiName('✨ Ask AI', '✨ Запитати ШІ') });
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
