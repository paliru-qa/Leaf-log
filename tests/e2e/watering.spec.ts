import { test, expect } from '../fixtures';
import { ui } from '../data/i18n';
import { daysAgo, TODAY } from '../data/dates';
import { makePlant } from '../data/plants';

test.describe('Watering and fertilizing logic', () => {
  test('W1: "Watered" ("Полито") via the date popover — status and date updated', { tag: '@smoke' }, async ({
    openApp, app, backend, listId,
  }) => {
    await openApp({ plants: [makePlant({ name: 'Thirsty', lastWatered: daysAgo(10) })] });
    await expect(app.list.waterBadge('Thirsty')).toHaveText(ui.en.statusWaterToday);

    await app.openCard('Thirsty');
    await app.detail.waterButton.click();
    await expect(app.popover.input).toHaveValue(TODAY);
    await app.popover.confirm();

    await expect(app.list.waterBadge('Thirsty')).toHaveText(ui.en.statusWaterOk);
    await expect(app.detail.waterInfo).toContainText('15');
    await expect.poll(() => backend.plants(listId)[0].lastWatered).toBe(TODAY);
  });

  test('W1b: "Watered" ("Полито") from the quick button on the card in Caretaker mode', async ({ openApp, app, backend, listId }) => {
    await openApp({ plants: [makePlant({ name: 'Thirsty', lastWatered: daysAgo(10) })] });
    await app.header.caretakerToggle.click();

    await app.list.quickWaterButton('Thirsty').click();
    await app.popover.confirm();

    await expect(app.list.waterBadge('Thirsty')).toHaveText(ui.en.statusWaterOk);
    await expect.poll(() => backend.plants(listId)[0].lastWatered).toBe(TODAY);
  });

  test('W2: watering status depends on the interval (boundary: exactly N days = "Water" ("Полити"))', async ({ openApp, app }) => {
    await openApp({
      plants: [
        makePlant({ name: 'Today', waterFreq: 7, lastWatered: daysAgo(0) }),
        makePlant({ name: 'Six days', waterFreq: 7, lastWatered: daysAgo(6) }),
        makePlant({ name: 'Seven days', waterFreq: 7, lastWatered: daysAgo(7) }),
        makePlant({ name: 'Month', waterFreq: 7, lastWatered: daysAgo(30) }),
        makePlant({ name: 'Interval 3, two days', waterFreq: 3, lastWatered: daysAgo(2) }),
        makePlant({ name: 'Interval 3, three days', waterFreq: 3, lastWatered: daysAgo(3) }),
      ],
    });

    await expect(app.list.waterBadge('Today')).toHaveText(ui.en.statusWaterOk);
    await expect(app.list.waterBadge('Six days')).toHaveText(ui.en.statusWaterOk);
    await expect(app.list.waterBadge('Seven days')).toHaveText(ui.en.statusWaterToday);
    await expect(app.list.waterBadge('Month')).toHaveText(ui.en.statusWaterToday);
    await expect(app.list.waterBadge('Interval 3, two days')).toHaveText(ui.en.statusWaterOk);
    await expect(app.list.waterBadge('Interval 3, three days')).toHaveText(ui.en.statusWaterToday);
  });

  test('W3: without lastWatered the status is "Water" ("Полити")', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'No date', lastWatered: '', lastFertilized: '' })] });

    await expect(app.list.waterBadge('No date')).toHaveText(ui.en.statusWaterToday);
    await expect(app.list.fertBadge('No date')).toHaveText(ui.en.statusFertDue);
  });

  test(`W4: fertilizer disabled — "Don't fertilize" ("Не удобрювати")`, async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Cactus', fertEnabled: false })] });

    await expect(app.list.fertBadge('Cactus')).toHaveText(ui.en.statusFertOff);
    await expect(app.list.card('Cactus')).toContainText(ui.en.cardFertOff);

    await app.openCard('Cactus');
    await expect(app.detail.fertInfo).toHaveText(ui.en.detailFertOffNow);
  });

  test('W5: fertilizer enabled — "Fertilized" ("Удобрено") / "Needs fertilizer" ("Удобрити") by interval', async ({ openApp, app }) => {
    await openApp({
      plants: [
        makePlant({ name: 'Twenty-nine', fertFreq: 30, lastFertilized: daysAgo(29) }),
        makePlant({ name: 'Thirty', fertFreq: 30, lastFertilized: daysAgo(30) }),
      ],
    });

    await expect(app.list.fertBadge('Twenty-nine')).toHaveText(ui.en.statusFertOk);
    await expect(app.list.fertBadge('Thirty')).toHaveText(ui.en.statusFertDue);
  });

  test('W6: "Fertilized" ("Удобрено") sets both lastFertilized and lastWatered', async ({ openApp, app, backend, listId }) => {
    await openApp({
      plants: [makePlant({ name: 'Hungry', lastWatered: daysAgo(10), lastFertilized: daysAgo(40) })],
    });
    await expect(app.list.waterBadge('Hungry')).toHaveText(ui.en.statusWaterToday);
    await expect(app.list.fertBadge('Hungry')).toHaveText(ui.en.statusFertDue);

    await app.openCard('Hungry');
    await app.detail.fertButton.click();
    await app.popover.confirm();

    await expect(app.list.waterBadge('Hungry')).toHaveText(ui.en.statusWaterOk);
    await expect(app.list.fertBadge('Hungry')).toHaveText(ui.en.statusFertOk);
    await expect.poll(() => backend.plants(listId)[0].lastFertilized).toBe(TODAY);
    expect(backend.plants(listId)[0].lastWatered).toBe(TODAY);
  });

  test('W7: date popover — max = today', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Monstera' })] });

    await app.openCard('Monstera');
    await app.detail.waterButton.click();
    await expect(app.popover.input).toHaveAttribute('max', TODAY);
    await expect(app.popover.input).toHaveValue(TODAY);

    // A click outside the popover closes it (it covers the "Fertilized" ("Удобрено") button).
    await app.detail.name.click();
    await expect(app.popover.root).toBeHidden();

    // the second popover (fertilizer) has the same limit
    await app.detail.fertButton.click();
    await expect(app.popover.input).toHaveAttribute('max', TODAY);
  });
});
