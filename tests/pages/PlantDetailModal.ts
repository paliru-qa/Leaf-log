import type { Locator, Page } from '@playwright/test';

/** Plant detail view: status, actions, navigation between plants and the "Ask AI" block. */
export class PlantDetailModal {
  readonly root: Locator;
  readonly name: Locator;
  readonly closeButton: Locator;
  readonly waterButton: Locator;
  readonly fertButton: Locator;
  readonly editButton: Locator;
  readonly prevButton: Locator;
  readonly nextButton: Locator;
  /** "2 / 3" position counter. */
  readonly counter: Locator;
  readonly waterInfo: Locator;
  readonly fertInfo: Locator;
  readonly instructions: Locator;
  readonly photo: Locator;
  readonly compareLink: Locator;
  readonly questionInput: Locator;
  readonly askAiButton: Locator;
  readonly aiAnswer: Locator;

  constructor(page: Page) {
    this.root = page.locator('#detailOverlay');
    this.name = page.locator('#detailName');
    this.closeButton = page.locator('#detailOverlay [data-close-detail]');
    this.waterButton = page.locator('#waterBtn');
    this.fertButton = page.locator('#fertBtn');
    this.editButton = page.locator('#editBtn');
    this.prevButton = page.locator('#prevPlantBtn');
    this.nextButton = page.locator('#nextPlantBtn');
    this.counter = page.locator('#swipeCounter');
    this.waterInfo = page.locator('#detailWaterInfo');
    this.fertInfo = page.locator('#detailFertInfo');
    this.instructions = page.locator('#detailInstructions');
    this.photo = page.locator('#detailPhotoWrap img');
    this.compareLink = page.locator('#compareLink');
    this.questionInput = page.locator('#questionInput');
    this.askAiButton = page.locator('#askAiBtn');
    this.aiAnswer = page.locator('#aiAnswerBox');
  }

  async close() {
    await this.closeButton.first().click();
  }

  async askAi(question: string) {
    await this.questionInput.fill(question);
    await this.askAiButton.click();
  }
}
