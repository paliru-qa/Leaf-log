import { test, expect } from '../fixtures';
import { daysAgo } from '../data/dates';
import { makePlant } from '../data/plants';

const plants = () => [
  makePlant({ name: 'Свіжа' }),
  makePlant({ name: 'Спрагла', lastWatered: daysAgo(10) }),
  makePlant({ name: 'Без добрива', fertEnabled: false }),
];

test.describe('Status filters', () => {
  test('F1: clicking a chip shows only plants with that status', async ({ openApp, app }) => {
    await openApp({ plants: plants() });
    await expect(app.cards()).toHaveCount(3);

    await app.chip('water-today').click();
    await expect(app.cardNames()).toHaveText(['Спрагла']);
    await expect(app.chip('water-today')).toHaveClass(/active/);

    // works for fertilizer statuses too
    await app.chip('fert-off').click();
    await expect(app.cardNames()).toHaveText(['Без добрива']);
  });

  test('F2: a second click resets; only one chip is active at a time', async ({ openApp, app, page }) => {
    await openApp({ plants: plants() });

    await app.chip('water-today').click();
    await app.chip('fert-off').click();
    await expect(page.locator('#legend .legend-chip.active')).toHaveCount(1);
    await expect(app.chip('fert-off')).toHaveClass(/active/);
    await expect(app.chip('water-today')).not.toHaveClass(/active/);

    await app.chip('fert-off').click();
    await expect(page.locator('#legend .legend-chip.active')).toHaveCount(0);
    await expect(app.cards()).toHaveCount(3);
  });

  test('F3: an empty result shows the empty state, "Скинути фільтр" (Reset filter) works', async ({ openApp, app, page }) => {
    await openApp({ plants: plants() });

    await app.chip('fert-due').click(); // no plant is waiting for fertilizer
    await expect(app.filterEmptyState()).toBeVisible();
    await expect(app.filterEmptyState()).toContainText('Немає рослин із таким статусом.'); // UI label: "No plants with this status."
    await expect(page.locator('#plantGrid')).toBeHidden();

    await page.locator('#filterResetBtn').click();

    await expect(app.filterEmptyState()).toBeHidden();
    await expect(app.cards()).toHaveCount(3);
    await expect(page.locator('#legend .legend-chip.active')).toHaveCount(0);
  });

  test('F4: clicking the logo resets the filter', async ({ openApp, app, page }) => {
    await openApp({ plants: plants() });
    await app.chip('water-today').click();
    await expect(app.cards()).toHaveCount(1);

    await app.logo().click();

    await expect(app.cards()).toHaveCount(3);
    await expect(page.locator('#legend .legend-chip.active')).toHaveCount(0);
  });
});
