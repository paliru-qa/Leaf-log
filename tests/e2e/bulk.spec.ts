import { test, expect } from '../fixtures';
import { ui } from '../data/i18n';
import { daysAgo, TODAY } from '../data/dates';
import { makePlant } from '../data/plants';
import { captureDialogs } from '../helpers/dialogs';
import type { App } from '../pages/App';

const OLD = daysAgo(10);
const plants = () => [
  makePlant({ name: 'Ліна', lastWatered: OLD }),
  makePlant({ name: 'Мона', lastWatered: OLD }),
  makePlant({ name: 'Нора', lastWatered: OLD }),
];

test.describe('Bulk', () => {
  test('B1: the bar is visible only when at least 1 plant is selected', async ({ openApp, app }) => {
    await openApp({ plants: plants() });

    await app.header.bulkToggle.click();
    await expect(app.bulk.root).toBeHidden();

    await app.list.card('Ліна').click();
    await expect(app.bulk.root).toBeVisible();
    await expect(app.bulk.count).toContainText('1 обрано'); // UI label: "1 selected"

    await app.list.card('Ліна').click();
    await expect(app.bulk.root).toBeHidden();
  });

  test('B2: "Удобрено" (Fertilized) automatically turns on "Полито" (Watered)', async ({ openApp, app }) => {
    await openApp({ plants: plants() });
    await app.header.bulkToggle.click();
    await app.list.card('Ліна').click();

    await app.bulk.fertToggle.click();

    await expect(app.bulk.fertToggle).toHaveClass(/active/);
    await expect(app.bulk.waterToggle).toHaveClass(/active/);
    await expect(app.bulk.count).toContainText('полив і добриво'); // UI label: "watering and fertilizer"
  });

  test('B3: "Застосувати" (Apply) with no action chosen — alert, the popover does not open', async ({ openApp, app, page }) => {
    const dialogs = captureDialogs(page, true);
    await openApp({ plants: plants() });
    await app.header.bulkToggle.click();
    await app.list.card('Ліна').click();

    await app.bulk.applyButton.click();

    await expect.poll(() => dialogs.length).toBe(1);
    expect(dialogs[0]).toMatchObject({
      type: 'alert',
      message: 'Обери хоча б одне — «Полито» або «Удобрено» — перед застосуванням.', // UI alert: "Choose at least one action before applying"
    });
    await expect(app.popover.root).toBeHidden();
  });

  async function applyWaterToTwo(app: App) {
    await app.header.bulkToggle.click();
    await app.list.card('Ліна').click();
    await app.list.card('Мона').click();
    await app.bulk.waterToggle.click();
    await app.bulk.applyButton.click();
    await app.popover.confirm();
  }

  test('B4: "Застосувати" (Apply) with a date — all selected plants updated, the others not', async ({ openApp, app, backend, listId }) => {
    await openApp({ plants: plants() });

    await applyWaterToTwo(app);

    await expect(app.list.waterBadge('Ліна')).toHaveText(ui.uk.statusWaterOk);
    await expect(app.list.waterBadge('Мона')).toHaveText(ui.uk.statusWaterOk);
    await expect(app.list.waterBadge('Нора')).toHaveText(ui.uk.statusWaterToday);
    await expect(app.bulk.root).toBeHidden();
    await expect(app.header.bulkToggle).not.toHaveClass(/active/);
    await expect(app.bulk.undoToast).toContainText('Оновлено полив для 2 рослин'); // UI label: "Watering updated for 2 plants"
    await expect.poll(() => backend.plant(listId, 'Ліна')?.lastWatered).toBe(TODAY);
    expect(backend.plant(listId, 'Мона')?.lastWatered).toBe(TODAY);
    expect(backend.plant(listId, 'Нора')?.lastWatered).toBe(OLD);
  });

  test('B5: Undo restores the old dates', async ({ openApp, app, backend, listId }) => {
    await openApp({ plants: plants() });
    await applyWaterToTwo(app);
    await expect(app.list.waterBadge('Ліна')).toHaveText(ui.uk.statusWaterOk);

    await app.bulk.undoButton.click();

    await expect(app.list.waterBadge('Ліна')).toHaveText(ui.uk.statusWaterToday);
    await expect(app.list.waterBadge('Мона')).toHaveText(ui.uk.statusWaterToday);
    await expect(app.bulk.undoToast).toBeHidden();
    await expect.poll(() => backend.plant(listId, 'Ліна')?.lastWatered).toBe(OLD);
    expect(backend.plant(listId, 'Мона')?.lastWatered).toBe(OLD);
  });

  test('B6: the toast disappears after 15 s', async ({ openApp, app, page }) => {
    await openApp({ plants: plants() });
    await applyWaterToTwo(app);
    await expect(app.bulk.undoToast).toBeVisible();

    await page.clock.fastForward(14_000);
    await expect(app.bulk.undoToast).toBeVisible();

    await page.clock.fastForward(2_000);
    await expect(app.bulk.undoToast).toBeHidden();
  });
});
