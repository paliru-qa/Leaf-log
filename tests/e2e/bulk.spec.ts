import { test, expect } from '../fixtures';
import { daysAgo, TODAY } from '../data/dates';
import { makePlant } from '../data/plants';
import { captureDialogs } from '../helpers/dialogs';

const OLD = daysAgo(10);
const plants = () => [
  makePlant({ name: 'Ліна', lastWatered: OLD }),
  makePlant({ name: 'Мона', lastWatered: OLD }),
  makePlant({ name: 'Нора', lastWatered: OLD }),
];

test.describe('Bulk', () => {
  test('B1: the bar is visible only when at least 1 plant is selected', async ({ openApp, app }) => {
    await openApp({ plants: plants() });

    await app.bulkToggle().click();
    await expect(app.bulkBar()).toBeHidden();

    await app.card('Ліна').click();
    await expect(app.bulkBar()).toBeVisible();
    await expect(app.bulkCount()).toContainText('1 обрано'); // UI label: "1 selected"

    await app.card('Ліна').click();
    await expect(app.bulkBar()).toBeHidden();
  });

  test('B2: "Удобрено" (Fertilized) automatically turns on "Полито" (Watered)', async ({ openApp, app, page }) => {
    await openApp({ plants: plants() });
    await app.bulkToggle().click();
    await app.card('Ліна').click();

    await page.locator('#bulkFertToggle').click();

    await expect(page.locator('#bulkFertToggle')).toHaveClass(/active/);
    await expect(page.locator('#bulkWaterToggle')).toHaveClass(/active/);
    await expect(app.bulkCount()).toContainText('полив і добриво'); // UI label: "watering and fertilizer"
  });

  test('B3: "Застосувати" (Apply) with no action chosen — alert, the popover does not open', async ({ openApp, app, page }) => {
    const dialogs = captureDialogs(page, true);
    await openApp({ plants: plants() });
    await app.bulkToggle().click();
    await app.card('Ліна').click();

    await page.locator('#bulkApplyBtn').click();

    await expect.poll(() => dialogs.length).toBe(1);
    expect(dialogs[0]).toMatchObject({
      type: 'alert',
      message: 'Обери хоча б одне — «Полито» або «Удобрено» — перед застосуванням.', // UI alert: "Choose at least one action before applying"
    });
    await expect(app.popover()).toBeHidden();
  });

  async function applyWaterToTwo(app: import('../pages/LeafLog').LeafLog, page: import('@playwright/test').Page) {
    await app.bulkToggle().click();
    await app.card('Ліна').click();
    await app.card('Мона').click();
    await page.locator('#bulkWaterToggle').click();
    await page.locator('#bulkApplyBtn').click();
    await app.confirmPopover();
  }

  test('B4: "Застосувати" (Apply) with a date — all selected plants updated, the others not', async ({ openApp, app, backend, listId, page }) => {
    await openApp({ plants: plants() });

    await applyWaterToTwo(app, page);

    await expect(app.waterBadge('Ліна')).toHaveText('Полито');
    await expect(app.waterBadge('Мона')).toHaveText('Полито');
    await expect(app.waterBadge('Нора')).toHaveText('Полити');
    await expect(app.bulkBar()).toBeHidden();
    await expect(app.bulkToggle()).not.toHaveClass(/active/);
    await expect(app.undoToast()).toContainText('Оновлено полив для 2 рослин'); // UI label: "Watering updated for 2 plants"
    await expect.poll(() => backend.plant(listId, 'Ліна')?.lastWatered).toBe(TODAY);
    expect(backend.plant(listId, 'Мона')?.lastWatered).toBe(TODAY);
    expect(backend.plant(listId, 'Нора')?.lastWatered).toBe(OLD);
  });

  test('B5: Undo restores the old dates', async ({ openApp, app, backend, listId, page }) => {
    await openApp({ plants: plants() });
    await applyWaterToTwo(app, page);
    await expect(app.waterBadge('Ліна')).toHaveText('Полито');

    await page.locator('#undoToastBtn').click();

    await expect(app.waterBadge('Ліна')).toHaveText('Полити');
    await expect(app.waterBadge('Мона')).toHaveText('Полити');
    await expect(app.undoToast()).toBeHidden();
    await expect.poll(() => backend.plant(listId, 'Ліна')?.lastWatered).toBe(OLD);
    expect(backend.plant(listId, 'Мона')?.lastWatered).toBe(OLD);
  });

  test('B6: the toast disappears after 15 s', async ({ openApp, app, page }) => {
    await openApp({ plants: plants() });
    await applyWaterToTwo(app, page);
    await expect(app.undoToast()).toBeVisible();

    await page.clock.fastForward(14_000);
    await expect(app.undoToast()).toBeVisible();

    await page.clock.fastForward(2_000);
    await expect(app.undoToast()).toBeHidden();
  });
});
