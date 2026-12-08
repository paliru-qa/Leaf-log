import { test, expect } from '../fixtures';
import { makePlant } from '../data/plants';

// Quick basic checks: the app loads and the main elements are in place.
// Deeper scenarios live in separate specs (crud, filters, bulk …).
test.describe('Smoke', () => {
  test('SM0: page title contains LeafLOG', { tag: '@smoke' }, async ({ openApp, page }) => {
    await openApp();

    await expect(page).toHaveTitle(/LeafLOG/);
  });

  test('SM1: no console errors during page load', { tag: '@smoke' }, async ({ openApp, page, app }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await openApp({ plants: [makePlant({ name: 'Монстера' })] });
    await expect(app.list.cards).toHaveCount(1);

    expect(errors).toEqual([]);
  });

  test('SM2: empty list shows the empty state with no cards', { tag: '@smoke' }, async ({ openApp, app }) => {
    await openApp();

    await expect(app.list.emptyState).toBeVisible();
    await expect(app.list.cards).toHaveCount(0);
    await expect(app.header.addPlantButton).toBeVisible();
  });

  test('SM3: plants from the list are rendered as cards', { tag: '@smoke' }, async ({ openApp, app }) => {
    await openApp({
      plants: [makePlant({ name: 'Монстера' }), makePlant({ name: 'Фікус' }), makePlant({ name: 'Алое' })],
    });

    await expect(app.list.emptyState).toBeHidden();
    await expect(app.list.cardNames).toHaveText(['Монстера', 'Фікус', 'Алое']);
  });

  test('SM4: header buttons are in place', { tag: '@smoke' }, async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });

    await expect(app.header.logo).toBeVisible();
    await expect(app.header.langButton).toBeVisible();
    await expect(app.header.addPlantButton).toBeVisible();
    await expect(app.header.caretakerToggle).toBeVisible();
    await expect(app.header.bulkToggle).toBeVisible();
  });

  test('SM5: "Додати рослину" (Add plant) opens the form, closing hides it', { tag: '@smoke' }, async ({ openApp, app }) => {
    await openApp();

    await app.header.addPlantButton.click();
    await expect(app.form.root).toBeVisible();
    await expect(app.form.nameInput).toBeVisible();

    await app.form.closeControls.first().click();
    await expect(app.form.root).toBeHidden();
  });

  test('SM6: clicking a card opens the details, closing returns to the list', { tag: '@smoke' }, async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });

    await app.openCard('Монстера');
    await app.detail.close();

    await expect(app.detail.root).toBeHidden();
    await expect(app.list.cards).toHaveCount(1);
  });

  test('SM7: footer shows the tagline and the new-list button', { tag: '@smoke' }, async ({ openApp, app }) => {
    await openApp();

    await expect(app.footer.tagline).toBeVisible();
    await expect(app.footer.newListButton).toBeVisible();
  });
});
