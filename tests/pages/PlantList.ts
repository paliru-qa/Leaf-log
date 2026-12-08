import type { Locator, Page } from '@playwright/test';

/** The plant grid with its cards, the status legend (filter chips) and the empty states. */
export class PlantList {
  readonly grid: Locator;
  /** Every child of the grid, including the reorder placeholder. */
  readonly gridItems: Locator;
  readonly cards: Locator;
  /** Card names in on-screen order. */
  readonly cardNames: Locator;
  readonly reorderActiveCards: Locator;
  readonly dragHandles: Locator;
  readonly emptyState: Locator;
  readonly filterEmptyState: Locator;
  readonly filterResetButton: Locator;
  readonly activeChips: Locator;

  constructor(readonly page: Page) {
    this.grid = page.locator('#plantGrid');
    this.gridItems = page.locator('#plantGrid > *');
    this.cards = page.locator('#plantGrid .plant-card');
    this.cardNames = page.locator('#plantGrid .plant-card .card-name');
    this.reorderActiveCards = page.locator('.plant-card.reorder-active');
    this.dragHandles = page.locator('.card-drag-handle');
    this.emptyState = page.locator('#emptyState');
    this.filterEmptyState = page.locator('#filterEmptyState');
    this.filterResetButton = page.locator('#filterResetBtn');
    this.activeChips = page.locator('#legend .legend-chip.active');
  }

  card(name: string): Locator {
    return this.page.locator('#plantGrid .plant-card', { hasText: name });
  }
  waterBadge(name: string): Locator {
    return this.card(name).locator('.badge').nth(0);
  }
  fertBadge(name: string): Locator {
    return this.card(name).locator('.badge').nth(1);
  }
  /** Instructions on the card (shown in Caretaker mode only). */
  cardInstructions(name: string): Locator {
    return this.card(name).locator('.card-instructions');
  }
  /** Caretaker quick-action buttons on the card. */
  quickActions(name: string): Locator {
    return this.card(name).locator('.qa-btn');
  }
  quickWaterButton(name: string): Locator {
    return this.card(name).locator('.qa-btn.water');
  }
  quickFertButton(name: string): Locator {
    return this.card(name).locator('.qa-btn.fert');
  }
  cardPhoto(name: string): Locator {
    return this.card(name).locator('.card-photo-wrap img');
  }
  photoCount(name: string): Locator {
    return this.card(name).locator('.photo-count');
  }
  dragHandle(name: string): Locator {
    return this.card(name).locator('.card-drag-handle');
  }
  /** Legend chip that filters by status, e.g. "water-today". */
  chip(key: string): Locator {
    return this.page.locator(`#legend .legend-chip[data-key="${key}"]`);
  }
}
