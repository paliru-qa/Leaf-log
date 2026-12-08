import { test, expect } from '../fixtures';
import { makePlant } from '../data/plants';

test.describe('Modes', () => {
  test('M1: Caretaker — "Нова рослина" (New plant) is disabled but does not disappear', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });
    await expect(app.addPlantButton()).toBeEnabled();

    await app.caretakerToggle().click();

    await expect(app.addPlantButton()).toBeVisible();
    await expect(app.addPlantButton()).toBeDisabled();
    await expect(app.addPlantButton()).toHaveClass(/is-disabled/);
    await app.addPlantButton().click({ force: true });
    await expect(app.form()).toBeHidden();

    await app.caretakerToggle().click();
    await expect(app.addPlantButton()).toBeEnabled();
  });

  test('M2: Caretaker — cards show instructions and buttons, details have no "Редагувати" (Edit)', async ({
    openApp, app, page,
  }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера', instructions: 'Поливати, коли підсохне' })] });

    // normal mode
    await expect(app.card('Монстера').locator('.card-instructions')).toHaveCount(0);
    await expect(app.card('Монстера').locator('.qa-btn')).toHaveCount(0);

    await app.caretakerToggle().click();

    await expect(app.card('Монстера').locator('.card-instructions')).toHaveText('Поливати, коли підсохне');
    await expect(app.card('Монстера').locator('.qa-btn.water')).toBeVisible();
    await expect(app.card('Монстера').locator('.qa-btn.fert')).toBeVisible();

    await app.openCard('Монстера');
    await expect(page.locator('#editBtn')).toBeHidden();
    await expect(page.locator('#waterBtn')).toBeVisible();
  });

  test('M3: Caretaker mode is not kept after reload', async ({ openApp, app, page }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });
    await app.caretakerToggle().click();
    await expect(app.caretakerToggle()).toHaveClass(/active/);

    await page.reload();

    await expect(app.caretakerToggle()).not.toHaveClass(/active/);
    await expect(app.addPlantButton()).toBeEnabled();
    await expect(app.card('Монстера').locator('.qa-btn')).toHaveCount(0);
  });

  test('M4: clicking the logo leaves Caretaker mode and unlocks "Нова рослина" (New plant)', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });
    await app.caretakerToggle().click();
    await expect(app.addPlantButton()).toBeDisabled();

    await app.logo().click();

    await expect(app.caretakerToggle()).not.toHaveClass(/active/);
    await expect(app.addPlantButton()).toBeEnabled();
  });

  test.describe('M5: modes are mutually exclusive', () => {
    test.beforeEach(async ({ openApp }) => {
      await openApp({ plants: [makePlant({ name: 'Ліна' }), makePlant({ name: 'Мона' })] });
    });

    test('reorder turns off caretaker', async ({ app }) => {
      await app.caretakerToggle().click();
      await app.reorderToggle().click();

      await expect(app.reorderToggle()).toHaveClass(/active/);
      await expect(app.caretakerToggle()).not.toHaveClass(/active/);
      await expect(app.addPlantButton()).toBeEnabled();
    });

    test('caretaker turns off reorder', async ({ app, page }) => {
      await app.reorderToggle().click();
      await expect(page.locator('.plant-card.reorder-active')).toHaveCount(2);

      await app.caretakerToggle().click();

      await expect(app.reorderToggle()).not.toHaveClass(/active/);
      await expect(page.locator('.plant-card.reorder-active')).toHaveCount(0);
    });

    test('reorder turns off bulk', async ({ app }) => {
      await app.bulkToggle().click();
      await app.card('Ліна').click();
      await expect(app.bulkBar()).toBeVisible();

      await app.reorderToggle().click();

      await expect(app.bulkToggle()).not.toHaveClass(/active/);
      await expect(app.bulkBar()).toBeHidden();
    });

    test('bulk turns off reorder', async ({ app, page }) => {
      await app.reorderToggle().click();
      await app.bulkToggle().click();

      await expect(app.reorderToggle()).not.toHaveClass(/active/);
      await expect(page.locator('.plant-card.reorder-active')).toHaveCount(0);
    });

    test('"Відмітити всі" (Select all) turns off caretaker', async ({ app, page }) => {
      await app.caretakerToggle().click();

      await page.locator('#selectAllBtn').click();

      await expect(app.caretakerToggle()).not.toHaveClass(/active/);
      await expect(app.bulkToggle()).toHaveClass(/active/);
    });

    // Agreed: caretaker and bulk are compatible (FR-143). Exception: "Відмітити всі" (Select all) turns off caretaker.
    test('caretaker and bulk can be turned on together', async ({ app }) => {
      await app.caretakerToggle().click();
      await app.bulkToggle().click();

      await expect(app.caretakerToggle()).toHaveClass(/active/);
      await expect(app.bulkToggle()).toHaveClass(/active/);

      await app.card('Ліна').click();
      await expect(app.bulkBar()).toBeVisible();
      await expect(app.bulkCount()).toContainText('1 обрано'); // UI text: "1 selected"
      // quick buttons on the card stay in Caretaker mode
      await expect(app.card('Мона').locator('.qa-btn.water')).toBeVisible();
    });
  });
});
