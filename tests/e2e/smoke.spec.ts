import { test, expect } from '../fixtures';
import { makePlant } from '../data/plants';

// Quick basic checks: the app loads and the main elements are in place.
// Deeper scenarios live in separate specs (crud, filters, bulk …).
test.describe('Smoke', () => {
  test('SM0: page title contains LeafLOG', { tag: '@smoke' }, async ({ openApp, page }) => {
    await openApp();

    await expect(page).toHaveTitle(/LeafLOG/);
  });

  test('SM1: no console errors during page load', { tag: '@smoke' }, async ({ openApp, page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await openApp({ plants: [makePlant({ name: 'Монстера' })] });
    await expect(page.locator('#plantGrid .plant-card')).toHaveCount(1);

    expect(errors).toEqual([]);
  });

  test('SM2: empty list shows the empty state with no cards', { tag: '@smoke' }, async ({ openApp, app }) => {
    await openApp();

    await expect(app.emptyState()).toBeVisible();
    await expect(app.cards()).toHaveCount(0);
    await expect(app.addPlantButton()).toBeVisible();
  });

  test('SM3: plants from the list are rendered as cards', { tag: '@smoke' }, async ({ openApp, app }) => {
    await openApp({
      plants: [makePlant({ name: 'Монстера' }), makePlant({ name: 'Фікус' }), makePlant({ name: 'Алое' })],
    });

    await expect(app.emptyState()).toBeHidden();
    await expect(app.cardNames()).toHaveText(['Монстера', 'Фікус', 'Алое']);
  });

  test('SM4: header buttons are in place', { tag: '@smoke' }, async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });

    await expect(app.logo()).toBeVisible();
    await expect(app.langButton()).toBeVisible();
    await expect(app.addPlantButton()).toBeVisible();
    await expect(app.caretakerToggle()).toBeVisible();
    await expect(app.bulkToggle()).toBeVisible();
  });

  test('SM5: "Додати рослину" (Add plant) opens the form, closing hides it', { tag: '@smoke' }, async ({ openApp, app }) => {
    await openApp();

    await app.addPlantButton().click();
    await expect(app.form()).toBeVisible();
    await expect(app.nameInput()).toBeVisible();

    await app.form().locator('[data-close-form]').first().click();
    await expect(app.form()).toBeHidden();
  });

  test('SM6: clicking a card opens the details, closing returns to the list', { tag: '@smoke' }, async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });

    await app.openCard('Монстера');
    await app.detailClose().first().click();

    await expect(app.detail()).toBeHidden();
    await expect(app.cards()).toHaveCount(1);
  });

  test('SM7: footer shows the tagline and the new-list button', { tag: '@smoke' }, async ({ openApp, page }) => {
    await openApp();

    await expect(page.locator('.footer-tagline')).toBeVisible();
    await expect(page.locator('#newListBtn')).toBeVisible();
  });
});
