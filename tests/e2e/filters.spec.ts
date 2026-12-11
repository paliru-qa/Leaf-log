import { test, expect } from '../fixtures';
import { ui } from '../data/i18n';
import { oneOfEachStatus } from '../data/plants';


test.describe('Status filters', () => {
  test('F1: clicking a chip shows only plants with that status', async ({ openApp, app }) => {
    await openApp({ plants: oneOfEachStatus() });
    await expect(app.list.cards).toHaveCount(3);

    await app.list.chip('water-today').click();
    await expect(app.list.cardNames).toHaveText(['Thirsty']);
    await expect(app.list.chip('water-today')).toHaveClass(/active/);

    // works for fertilizer statuses too
    await app.list.chip('fert-off').click();
    await expect(app.list.cardNames).toHaveText(['No fertilizer']);
  });

  test('F2: a second click resets; only one chip is active at a time', async ({ openApp, app }) => {
    await openApp({ plants: oneOfEachStatus() });

    await app.list.chip('water-today').click();
    await app.list.chip('fert-off').click();
    await expect(app.list.activeChips).toHaveCount(1);
    await expect(app.list.chip('fert-off')).toHaveClass(/active/);
    await expect(app.list.chip('water-today')).not.toHaveClass(/active/);

    await app.list.chip('fert-off').click();
    await expect(app.list.activeChips).toHaveCount(0);
    await expect(app.list.cards).toHaveCount(3);
  });

  test('F3: an empty result shows the empty state, "Reset filter" ("Скинути фільтр") works', async ({ openApp, app }) => {
    await openApp({ plants: oneOfEachStatus() });

    await app.list.chip('fert-due').click(); // no plant is waiting for fertilizer
    await expect(app.list.filterEmptyState).toBeVisible();
    await expect(app.list.filterEmptyState).toContainText(ui.en.filterEmptyText);
    await expect(app.list.grid).toBeHidden();

    await app.list.filterResetButton.click();

    await expect(app.list.filterEmptyState).toBeHidden();
    await expect(app.list.cards).toHaveCount(3);
    await expect(app.list.activeChips).toHaveCount(0);
  });

  test('F4: clicking the logo resets the filter', async ({ openApp, app }) => {
    await openApp({ plants: oneOfEachStatus() });
    await app.list.chip('water-today').click();
    await expect(app.list.cards).toHaveCount(1);

    await app.header.logo.click();

    await expect(app.list.cards).toHaveCount(3);
    await expect(app.list.activeChips).toHaveCount(0);
  });
});
