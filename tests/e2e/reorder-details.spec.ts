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

    await app.header.reorderToggle.click();
    await expect(app.list.dragHandles).toHaveCount(3);
    await app.list.card('Алоє').click();

    await expect(app.detail.root).toBeHidden();
  });

  test('RD2: dragging by the handle changes the order, which is kept after reload', async ({ openApp, app, backend, listId, page }) => {
    await openApp({ plants: three() });
    await app.header.reorderToggle.click();

    const handle = await app.list.dragHandle('Алоє').boundingBox();
    const target = await app.list.card('Каланхое').boundingBox();
    expect(handle && target).toBeTruthy();
    const hx = handle!.x + handle!.width / 2;
    const hy = handle!.y + handle!.height / 2;

    // Drag logic uses pointer events with a 6 px threshold: move in several steps.
    await page.mouse.move(hx, hy);
    await page.mouse.down();
    await page.mouse.move(hx + 20, hy + 8, { steps: 5 });
    await page.mouse.move(target!.x + target!.width * 0.9, target!.y + target!.height / 2, { steps: 15 });
    // the placeholder has moved to the end — then release
    await expect(app.list.gridItems.last()).toHaveClass(/reorder-placeholder/);
    await page.mouse.up();

    await expect(app.list.cardNames).toHaveText(['Бегонія', 'Каланхое', 'Алоє']);
    await expect.poll(() => backend.plants(listId).map((p) => p.name)).toEqual(['Бегонія', 'Каланхое', 'Алоє']);

    await page.reload();
    await expect(app.list.cardNames).toHaveText(['Бегонія', 'Каланхое', 'Алоє']);
  });
});

test.describe('Plant details', () => {
  test('RD3: prev/next arrows, wrap-around navigation', async ({ openApp, app }) => {
    await openApp({ plants: three() });
    await app.openCard('Алоє');
    await expect(app.detail.counter).toHaveText('1 / 3');

    await app.detail.nextButton.click();
    await expect(app.detail.name).toHaveText('Бегонія');
    await app.detail.nextButton.click();
    await expect(app.detail.name).toHaveText('Каланхое');
    await expect(app.detail.counter).toHaveText('3 / 3');

    await app.detail.nextButton.click(); // from the last to the first
    await expect(app.detail.name).toHaveText('Алоє');

    await app.detail.prevButton.click(); // from the first to the last
    await expect(app.detail.name).toHaveText('Каланхое');
  });

  test('RD4: opening another detail resets the AI question field', async ({ openApp, app, page }) => {
    await page.route('**/api/diagnose', (route) => route.fulfill({ json: { answer: 'Поливай рідше' } }));
    await openApp({ plants: three() });
    await app.openCard('Алоє');

    await app.detail.questionInput.fill('Жовтіє листя');
    await app.detail.askAiButton.click();
    await expect(app.detail.aiAnswer).toHaveText('Поливай рідше');

    await app.detail.nextButton.click();
    await expect(app.detail.name).toHaveText('Бегонія');

    await expect(app.detail.questionInput).toHaveValue('');
    await expect(app.detail.aiAnswer).toBeHidden();
  });
});
