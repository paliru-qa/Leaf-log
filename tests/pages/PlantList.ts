import type { Locator, Page } from '@playwright/test';
import { uiName } from './uiName';

/** The plant grid with its cards, the status legend (filter chips) and the empty states. */
export class PlantList {
  // CSS: the grid container has no role or accessible name.
  readonly grid: Locator;
  /** Every child of the grid, including the reorder placeholder (CSS: the placeholder has no role). */
  readonly gridItems: Locator;
  readonly cards: Locator;
  /** Card names in on-screen order. */
  readonly cardNames: Locator;
  // CSS: reorder mode is shown only by a class, it has no ARIA state (A11Y-006).
  readonly reorderActiveCards: Locator;
  // CSS: the drag handle is a decorative div with no role (A11Y-003).
  readonly dragHandles: Locator;
  readonly emptyState: Locator;
  readonly filterEmptyState: Locator;
  readonly filterResetButton: Locator;
  // CSS: the active filter is shown only by a class, it has no ARIA state (A11Y-006).
  readonly activeChips: Locator;

  constructor(readonly page: Page) {
    this.grid = page.locator('#plantGrid');
    this.gridItems = page.locator('#plantGrid > *');
    this.cards = page.getByTestId('plant-card');
    this.cardNames = page.getByTestId('plant-card-name');
    this.reorderActiveCards = page.locator('.plant-card.reorder-active');
    this.dragHandles = page.locator('.card-drag-handle');
    this.emptyState = page.getByTestId('empty-state');
    this.filterEmptyState = page.getByTestId('filter-empty-state');
    this.filterResetButton = page.getByRole('button', { name: uiName('Скинути фільтр', 'Reset filter') });
    this.activeChips = page.locator('#legend .legend-chip.active');
  }

  /** The card whose name is exactly `name` ("Рослина 1" never matches "Рослина 10"). */
  card(name: string): Locator {
    return this.cards.filter({ has: this.page.getByTestId('plant-card-name').getByText(name, { exact: true }) });
  }
  // CSS ".badge": the status badge is a plain span with no role; the parent row has a test id.
  waterBadge(name: string): Locator {
    return this.card(name).getByTestId('card-water-status').locator('.badge');
  }
  fertBadge(name: string): Locator {
    return this.card(name).getByTestId('card-fert-status').locator('.badge');
  }
  /** Instructions on the card, shown in Caretaker mode only (CSS: a plain div with no role). */
  cardInstructions(name: string): Locator {
    return this.card(name).locator('.card-instructions');
  }
  /** Caretaker quick-action buttons: the only buttons inside a card. */
  quickActions(name: string): Locator {
    return this.card(name).getByRole('button');
  }
  quickWaterButton(name: string): Locator {
    return this.card(name).getByRole('button', { name: uiName('Полито', 'Watered') });
  }
  quickFertButton(name: string): Locator {
    return this.card(name).getByRole('button', { name: uiName('Удобрено', 'Fertilized') });
  }
  /** The plant photo on the card (alt = the displayed name; the placeholder has an empty alt). */
  cardPhoto(name: string): Locator {
    return this.card(name).getByRole('img');
  }
  /** "2 📷" counter on the card photo (CSS: a plain span with no role). */
  photoCount(name: string): Locator {
    return this.card(name).locator('.photo-count');
  }
  dragHandle(name: string): Locator {
    return this.card(name).locator('.card-drag-handle');
  }
  /** Legend chip that filters by status, e.g. "water-today". */
  chip(key: string): Locator {
    return this.page.getByTestId(`legend-chip-${key}`);
  }
}
