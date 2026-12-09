import { test, expect } from '../fixtures';
import { ui, format } from '../data/i18n';
import { makePlant } from '../data/plants';

test.describe('Modes', () => {
  test('M1: Caretaker — "Нова рослина" (New plant) is disabled but does not disappear', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });
    await expect(app.header.addPlantButton).toBeEnabled();

    await app.header.caretakerToggle.click();

    await expect(app.header.addPlantButton).toBeVisible();
    await expect(app.header.addPlantButton).toBeDisabled();
    await expect(app.header.addPlantButton).toHaveClass(/is-disabled/);
    // force: a real mouse click on the disabled button; without it Playwright waits for the button to become enabled.
    // eslint-disable-next-line playwright/no-force-option -- the test checks that clicking a disabled button does nothing
    await app.header.addPlantButton.click({ force: true });
    await expect(app.form.root).toBeHidden();

    await app.header.caretakerToggle.click();
    await expect(app.header.addPlantButton).toBeEnabled();
  });

  test('M2: Caretaker — cards show instructions and buttons, details have no "Редагувати" (Edit)', async ({
    openApp, app,
  }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера', instructions: 'Поливати, коли підсохне' })] });

    // normal mode
    await expect(app.list.cardInstructions('Монстера')).toHaveCount(0);
    await expect(app.list.quickActions('Монстера')).toHaveCount(0);

    await app.header.caretakerToggle.click();

    await expect(app.list.cardInstructions('Монстера')).toHaveText('Поливати, коли підсохне');
    await expect(app.list.quickWaterButton('Монстера')).toBeVisible();
    await expect(app.list.quickFertButton('Монстера')).toBeVisible();

    await app.openCard('Монстера');
    await expect(app.detail.editButton).toBeHidden();
    await expect(app.detail.waterButton).toBeVisible();
  });

  test('M3: Caretaker mode is not kept after reload', async ({ openApp, app, page }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });
    await app.header.caretakerToggle.click();
    await expect(app.header.caretakerToggle).toHaveClass(/active/);

    await page.reload();

    await expect(app.header.caretakerToggle).not.toHaveClass(/active/);
    await expect(app.header.addPlantButton).toBeEnabled();
    await expect(app.list.quickActions('Монстера')).toHaveCount(0);
  });

  test('M4: clicking the logo leaves Caretaker mode and unlocks "Нова рослина" (New plant)', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });
    await app.header.caretakerToggle.click();
    await expect(app.header.addPlantButton).toBeDisabled();

    await app.header.logo.click();

    await expect(app.header.caretakerToggle).not.toHaveClass(/active/);
    await expect(app.header.addPlantButton).toBeEnabled();
  });

  test.describe('M5: modes are mutually exclusive', () => {
    test.beforeEach(async ({ openApp }) => {
      await openApp({ plants: [makePlant({ name: 'Ліна' }), makePlant({ name: 'Мона' })] });
    });

    test('reorder turns off caretaker', async ({ app }) => {
      await app.header.caretakerToggle.click();
      await app.header.reorderToggle.click();

      await expect(app.header.reorderToggle).toHaveClass(/active/);
      await expect(app.header.caretakerToggle).not.toHaveClass(/active/);
      await expect(app.header.addPlantButton).toBeEnabled();
    });

    test('caretaker turns off reorder', async ({ app }) => {
      await app.header.reorderToggle.click();
      await expect(app.list.reorderActiveCards).toHaveCount(2);

      await app.header.caretakerToggle.click();

      await expect(app.header.reorderToggle).not.toHaveClass(/active/);
      await expect(app.list.reorderActiveCards).toHaveCount(0);
    });

    test('reorder turns off bulk', async ({ app }) => {
      await app.header.bulkToggle.click();
      await app.list.card('Ліна').click();
      await expect(app.bulk.root).toBeVisible();

      await app.header.reorderToggle.click();

      await expect(app.header.bulkToggle).not.toHaveClass(/active/);
      await expect(app.bulk.root).toBeHidden();
    });

    test('bulk turns off reorder', async ({ app }) => {
      await app.header.reorderToggle.click();
      await app.header.bulkToggle.click();

      await expect(app.header.reorderToggle).not.toHaveClass(/active/);
      await expect(app.list.reorderActiveCards).toHaveCount(0);
    });

    test('"Відмітити всі" (Select all) turns off caretaker', async ({ app }) => {
      await app.header.caretakerToggle.click();

      await app.header.selectAllButton.click();

      await expect(app.header.caretakerToggle).not.toHaveClass(/active/);
      await expect(app.header.bulkToggle).toHaveClass(/active/);
    });

    // Agreed: caretaker and bulk are compatible (FR-143). Exception: "Відмітити всі" (Select all) turns off caretaker.
    test('caretaker and bulk can be turned on together', async ({ app }) => {
      await app.header.caretakerToggle.click();
      await app.header.bulkToggle.click();

      await expect(app.header.caretakerToggle).toHaveClass(/active/);
      await expect(app.header.bulkToggle).toHaveClass(/active/);

      await app.list.card('Ліна').click();
      await expect(app.bulk.root).toBeVisible();
      await expect(app.bulk.count).toContainText(format(ui.uk.bulkSelectedCount, { n: 1 }));
      // quick buttons on the card stay in Caretaker mode
      await expect(app.list.quickWaterButton('Мона')).toBeVisible();
    });
  });
});
