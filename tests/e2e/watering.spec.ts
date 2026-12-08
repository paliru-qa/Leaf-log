import { test, expect } from '../fixtures';
import { ui } from '../data/i18n';
import { daysAgo, TODAY } from '../data/dates';
import { makePlant } from '../data/plants';

test.describe('Watering and fertilizing logic', () => {
  test('W1: "Полито" (Watered) via the date popover — status and date updated', { tag: '@smoke' }, async ({
    openApp, app, backend, listId,
  }) => {
    await openApp({ plants: [makePlant({ name: 'Спрагла', lastWatered: daysAgo(10) })] });
    await expect(app.list.waterBadge('Спрагла')).toHaveText(ui.uk.statusWaterToday);

    await app.openCard('Спрагла');
    await app.detail.waterButton.click();
    await expect(app.popover.input).toHaveValue(TODAY);
    await app.popover.confirm();

    await expect(app.list.waterBadge('Спрагла')).toHaveText(ui.uk.statusWaterOk);
    await expect(app.detail.waterInfo).toContainText('15');
    await expect.poll(() => backend.plants(listId)[0].lastWatered).toBe(TODAY);
  });

  test('W1b: "Полито" (Watered) from the quick button on the card in Caretaker mode', async ({ openApp, app, backend, listId }) => {
    await openApp({ plants: [makePlant({ name: 'Спрагла', lastWatered: daysAgo(10) })] });
    await app.header.caretakerToggle.click();

    await app.list.quickWaterButton('Спрагла').click();
    await app.popover.confirm();

    await expect(app.list.waterBadge('Спрагла')).toHaveText(ui.uk.statusWaterOk);
    await expect.poll(() => backend.plants(listId)[0].lastWatered).toBe(TODAY);
  });

  test('W2: watering status depends on the interval (boundary: exactly N days = "Полити" / Water)', async ({ openApp, app }) => {
    await openApp({
      plants: [
        makePlant({ name: 'Сьогодні', waterFreq: 7, lastWatered: daysAgo(0) }),
        makePlant({ name: 'Шість днів', waterFreq: 7, lastWatered: daysAgo(6) }),
        makePlant({ name: 'Сім днів', waterFreq: 7, lastWatered: daysAgo(7) }),
        makePlant({ name: 'Місяць', waterFreq: 7, lastWatered: daysAgo(30) }),
        makePlant({ name: 'Інтервал 3, два дні', waterFreq: 3, lastWatered: daysAgo(2) }),
        makePlant({ name: 'Інтервал 3, три дні', waterFreq: 3, lastWatered: daysAgo(3) }),
      ],
    });

    await expect(app.list.waterBadge('Сьогодні')).toHaveText(ui.uk.statusWaterOk);
    await expect(app.list.waterBadge('Шість днів')).toHaveText(ui.uk.statusWaterOk);
    await expect(app.list.waterBadge('Сім днів')).toHaveText(ui.uk.statusWaterToday);
    await expect(app.list.waterBadge('Місяць')).toHaveText(ui.uk.statusWaterToday);
    await expect(app.list.waterBadge('Інтервал 3, два дні')).toHaveText(ui.uk.statusWaterOk);
    await expect(app.list.waterBadge('Інтервал 3, три дні')).toHaveText(ui.uk.statusWaterToday);
  });

  test('W3: without lastWatered the status is "Полити" (Water)', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Без дати', lastWatered: '', lastFertilized: '' })] });

    await expect(app.list.waterBadge('Без дати')).toHaveText(ui.uk.statusWaterToday);
    await expect(app.list.fertBadge('Без дати')).toHaveText(ui.uk.statusFertDue);
  });

  test('W4: fertilizer disabled — "Не удобрювати" (Do not fertilize)', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Кактус', fertEnabled: false })] });

    await expect(app.list.fertBadge('Кактус')).toHaveText(ui.uk.statusFertOff);
    await expect(app.list.card('Кактус')).toContainText('Добриво не потрібне'); // UI text: "Fertilizer not needed"

    await app.openCard('Кактус');
    await expect(app.detail.fertInfo).toHaveText('Зараз не потрібне'); // UI text: "Not needed right now"
  });

  test('W5: fertilizer enabled — "Удобрено" (Fertilized) / "Удобрити" (Fertilize) by interval', async ({ openApp, app }) => {
    await openApp({
      plants: [
        makePlant({ name: 'Двадцять дев’ять', fertFreq: 30, lastFertilized: daysAgo(29) }),
        makePlant({ name: 'Тридцять', fertFreq: 30, lastFertilized: daysAgo(30) }),
      ],
    });

    await expect(app.list.fertBadge('Двадцять дев’ять')).toHaveText(ui.uk.statusFertOk);
    await expect(app.list.fertBadge('Тридцять')).toHaveText(ui.uk.statusFertDue);
  });

  test('W6: "Удобрено" (Fertilized) sets both lastFertilized and lastWatered', async ({ openApp, app, backend, listId }) => {
    await openApp({
      plants: [makePlant({ name: 'Голодна', lastWatered: daysAgo(10), lastFertilized: daysAgo(40) })],
    });
    await expect(app.list.waterBadge('Голодна')).toHaveText(ui.uk.statusWaterToday);
    await expect(app.list.fertBadge('Голодна')).toHaveText(ui.uk.statusFertDue);

    await app.openCard('Голодна');
    await app.detail.fertButton.click();
    await app.popover.confirm();

    await expect(app.list.waterBadge('Голодна')).toHaveText(ui.uk.statusWaterOk);
    await expect(app.list.fertBadge('Голодна')).toHaveText(ui.uk.statusFertOk);
    await expect.poll(() => backend.plants(listId)[0].lastFertilized).toBe(TODAY);
    expect(backend.plants(listId)[0].lastWatered).toBe(TODAY);
  });

  test('W7: date popover — max = today', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });

    await app.openCard('Монстера');
    await app.detail.waterButton.click();
    await expect(app.popover.input).toHaveAttribute('max', TODAY);
    await expect(app.popover.input).toHaveValue(TODAY);

    // A click outside the popover closes it (it covers the "Удобрено" / Fertilized button).
    await app.detail.name.click();
    await expect(app.popover.root).toBeHidden();

    // the second popover (fertilizer) has the same limit
    await app.detail.fertButton.click();
    await expect(app.popover.input).toHaveAttribute('max', TODAY);
  });
});
