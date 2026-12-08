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
    await expect(app.list.cards).toHaveCount(3);

    await app.list.chip('water-today').click();
    await expect(app.list.cardNames).toHaveText(['Спрагла']);
    await expect(app.list.chip('water-today')).toHaveClass(/active/);

    // works for fertilizer statuses too
    await app.list.chip('fert-off').click();
    await expect(app.list.cardNames).toHaveText(['Без добрива']);
  });

  test('F2: a second click resets; only one chip is active at a time', async ({ openApp, app }) => {
    await openApp({ plants: plants() });

    await app.list.chip('water-today').click();
    await app.list.chip('fert-off').click();
    await expect(app.list.activeChips).toHaveCount(1);
    await expect(app.list.chip('fert-off')).toHaveClass(/active/);
    await expect(app.list.chip('water-today')).not.toHaveClass(/active/);

    await app.list.chip('fert-off').click();
    await expect(app.list.activeChips).toHaveCount(0);
    await expect(app.list.cards).toHaveCount(3);
  });

  test('F3: an empty result shows the empty state, "Скинути фільтр" (Reset filter) works', async ({ openApp, app }) => {
    await openApp({ plants: plants() });

    await app.list.chip('fert-due').click(); // no plant is waiting for fertilizer
    await expect(app.list.filterEmptyState).toBeVisible();
    await expect(app.list.filterEmptyState).toContainText('Немає рослин із таким статусом.'); // UI label: "No plants with this status."
    await expect(app.list.grid).toBeHidden();

    await app.list.filterResetButton.click();

    await expect(app.list.filterEmptyState).toBeHidden();
    await expect(app.list.cards).toHaveCount(3);
    await expect(app.list.activeChips).toHaveCount(0);
  });

  test('F4: clicking the logo resets the filter', async ({ openApp, app }) => {
    await openApp({ plants: plants() });
    await app.list.chip('water-today').click();
    await expect(app.list.cards).toHaveCount(1);

    await app.header.logo.click();

    await expect(app.list.cards).toHaveCount(3);
    await expect(app.list.activeChips).toHaveCount(0);
  });
});
