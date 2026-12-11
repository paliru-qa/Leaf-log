import { test, expect } from '../fixtures';
import { ui, format } from '../data/i18n';
import { TODAY } from '../data/dates';
import { thirstyTrio, TRIO_LAST_WATERED } from '../data/plants';
import { captureDialogs } from '../helpers/dialogs';
import type { App } from '../pages/App';

const OLD = TRIO_LAST_WATERED;

test.describe('Bulk', () => {
  test('B1: the bar is visible only when at least 1 plant is selected', async ({ openApp, app }) => {
    await openApp({ plants: thirstyTrio() });

    await app.header.bulkToggle.click();
    await expect(app.bulk.root).toBeHidden();

    await app.list.card('Lina').click();
    await expect(app.bulk.root).toBeVisible();
    await expect(app.bulk.count).toContainText(format(ui.en.bulkSelectedCount, { n: 1 }));

    await app.list.card('Lina').click();
    await expect(app.bulk.root).toBeHidden();
  });

  test('B2: "Fertilized" ("Удобрено") automatically turns on "Watered" ("Полито")', async ({ openApp, app }) => {
    await openApp({ plants: thirstyTrio() });
    await app.header.bulkToggle.click();
    await app.list.card('Lina').click();

    await app.bulk.fertToggle.click();

    await expect(app.bulk.fertToggle).toHaveClass(/active/);
    await expect(app.bulk.waterToggle).toHaveClass(/active/);
    await expect(app.bulk.count).toContainText(ui.en.bulkWaterAndFert);
  });

  test('B3: "Apply" ("Застосувати") with no action chosen — alert, the popover does not open', async ({ openApp, app, page }) => {
    const dialogs = captureDialogs(page, true);
    await openApp({ plants: thirstyTrio() });
    await app.header.bulkToggle.click();
    await app.list.card('Lina').click();

    await app.bulk.applyButton.click();

    await expect.poll(() => dialogs.length).toBe(1);
    expect(dialogs[0]).toMatchObject({
      type: 'alert',
      message: 'Choose at least one — "Watered" or "Fertilized" — before applying.',
    });
    await expect(app.popover.root).toBeHidden();
  });

  async function applyWaterToTwo(app: App) {
    await app.header.bulkToggle.click();
    await app.list.card('Lina').click();
    await app.list.card('Mona').click();
    await app.bulk.waterToggle.click();
    await app.bulk.applyButton.click();
    await app.popover.confirm();
  }

  test('B4: "Apply" ("Застосувати") with a date — all selected plants updated, the others not', async ({ openApp, app, backend, listId }) => {
    await openApp({ plants: thirstyTrio() });

    await applyWaterToTwo(app);

    await expect(app.list.waterBadge('Lina')).toHaveText(ui.en.statusWaterOk);
    await expect(app.list.waterBadge('Mona')).toHaveText(ui.en.statusWaterOk);
    await expect(app.list.waterBadge('Nora')).toHaveText(ui.en.statusWaterToday);
    await expect(app.bulk.root).toBeHidden();
    await expect(app.header.bulkToggle).not.toHaveClass(/active/);
    await expect(app.bulk.undoToast).toContainText(format(ui.en.undoUpdated, { what: ui.en.bulkWater, count: 2, noun: ui.en.plantsMany }));
    await expect.poll(() => backend.plant(listId, 'Lina')?.lastWatered).toBe(TODAY);
    expect(backend.plant(listId, 'Mona')?.lastWatered).toBe(TODAY);
    expect(backend.plant(listId, 'Nora')?.lastWatered).toBe(OLD);
  });

  test('B5: Undo restores the old dates', async ({ openApp, app, backend, listId }) => {
    await openApp({ plants: thirstyTrio() });
    await applyWaterToTwo(app);
    await expect(app.list.waterBadge('Lina')).toHaveText(ui.en.statusWaterOk);

    await app.bulk.undoButton.click();

    await expect(app.list.waterBadge('Lina')).toHaveText(ui.en.statusWaterToday);
    await expect(app.list.waterBadge('Mona')).toHaveText(ui.en.statusWaterToday);
    await expect(app.bulk.undoToast).toBeHidden();
    await expect.poll(() => backend.plant(listId, 'Lina')?.lastWatered).toBe(OLD);
    expect(backend.plant(listId, 'Mona')?.lastWatered).toBe(OLD);
  });

  test('B6: the toast disappears after 15 s', async ({ openApp, app, page }) => {
    await openApp({ plants: thirstyTrio() });
    await applyWaterToTwo(app);
    await expect(app.bulk.undoToast).toBeVisible();

    await page.clock.fastForward(14_000);
    await expect(app.bulk.undoToast).toBeVisible();

    await page.clock.fastForward(2_000);
    await expect(app.bulk.undoToast).toBeHidden();
  });
});
