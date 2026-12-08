import { test, expect } from '../fixtures';
import { makePlant } from '../data/plants';

const three = () => [
  makePlant({ name: 'Алоє' }),
  makePlant({ name: 'Бегонія' }),
  makePlant({ name: 'Каланхое' }),
];

test.describe('Reorder', () => {
  test('RD1: in reorder mode clicking a card does not open the details', async ({ openApp, app }) => {
    await openApp({ plants: three() });

    await app.reorderToggle().click();
    await expect(app.page.locator('.card-drag-handle')).toHaveCount(3);
    await app.card('Алоє').click();

    await expect(app.detail()).toBeHidden();
  });

  test('RD2: dragging by the handle changes the order, which is kept after reload', async ({ openApp, app, backend, listId, page }) => {
    await openApp({ plants: three() });
    await app.reorderToggle().click();

    const handle = await app.card('Алоє').locator('.card-drag-handle').boundingBox();
    const target = await app.card('Каланхое').boundingBox();
    expect(handle && target).toBeTruthy();
    const hx = handle!.x + handle!.width / 2;
    const hy = handle!.y + handle!.height / 2;

    // Drag logic uses pointer events with a 6 px threshold: move in several steps.
    await page.mouse.move(hx, hy);
    await page.mouse.down();
    await page.mouse.move(hx + 20, hy + 8, { steps: 5 });
    await page.mouse.move(target!.x + target!.width * 0.9, target!.y + target!.height / 2, { steps: 15 });
    // the placeholder has moved to the end — then release
    await expect(page.locator('#plantGrid > *').last()).toHaveClass(/reorder-placeholder/);
    await page.mouse.up();

    await expect(app.cardNames()).toHaveText(['Бегонія', 'Каланхое', 'Алоє']);
    await expect.poll(() => backend.plants(listId).map((p) => p.name)).toEqual(['Бегонія', 'Каланхое', 'Алоє']);

    await page.reload();
    await expect(app.cardNames()).toHaveText(['Бегонія', 'Каланхое', 'Алоє']);
  });
});

test.describe('Plant details', () => {
  test('RD3: prev/next arrows, wrap-around navigation', async ({ openApp, app, page }) => {
    await openApp({ plants: three() });
    await app.openCard('Алоє');
    await expect(page.locator('#swipeCounter')).toHaveText('1 / 3');

    await page.locator('#nextPlantBtn').click();
    await expect(app.detailName()).toHaveText('Бегонія');
    await page.locator('#nextPlantBtn').click();
    await expect(app.detailName()).toHaveText('Каланхое');
    await expect(page.locator('#swipeCounter')).toHaveText('3 / 3');

    await page.locator('#nextPlantBtn').click(); // from the last to the first
    await expect(app.detailName()).toHaveText('Алоє');

    await page.locator('#prevPlantBtn').click(); // from the first to the last
    await expect(app.detailName()).toHaveText('Каланхое');
  });

  test('RD4: opening another detail resets the AI question field', async ({ openApp, app, page }) => {
    await page.route('**/api/diagnose', (route) => route.fulfill({ json: { answer: 'Поливай рідше' } }));
    await openApp({ plants: three() });
    await app.openCard('Алоє');

    await page.locator('#questionInput').fill('Жовтіє листя');
    await page.locator('#askAiBtn').click();
    await expect(page.locator('#aiAnswerBox')).toHaveText('Поливай рідше');

    await page.locator('#nextPlantBtn').click();
    await expect(app.detailName()).toHaveText('Бегонія');

    await expect(page.locator('#questionInput')).toHaveValue('');
    await expect(page.locator('#aiAnswerBox')).toBeHidden();
  });
});
