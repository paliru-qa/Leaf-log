import { test, expect } from '../fixtures';
import { makePlant } from '../data/plants';
import { captureDialogs } from '../helpers/dialogs';

test.describe('Shared list', () => {
  test('SL1: opening without an id adds ?id=… (16 hex characters) to the URL', { tag: '@smoke' }, async ({ openApp, page }) => {
    await openApp({ path: '/' });

    await expect(page).toHaveURL(/[?&]id=[a-f0-9]{16}(&|$)/);

    const idInUrl = new URL(page.url()).searchParams.get('id');
    // Storage check: the household id saved in the browser.
    const idInStorage = await page.evaluate(() => localStorage.getItem('leaflog_household_id'));
    expect(idInStorage).toBe(idInUrl);
  });

  test('SL2: opening with an id shows exactly that list, the URL does not change', async ({ openApp, backend, app, page }) => {
    backend.seed('list-a', [makePlant({ name: 'Monstera from A' })]);
    backend.seed('list-b', [makePlant({ name: 'Ficus from B' })]);

    await openApp({ id: 'list-a' });
    await expect(app.list.cardNames).toHaveText(['Monstera from A']);
    expect(new URL(page.url()).searchParams.get('id')).toBe('list-a');

    // Someone else's link opens their list but does not replace "our" id in localStorage.
    await page.goto('/?id=list-b');
    await expect(app.list.cardNames).toHaveText(['Ficus from B']);
    expect(new URL(page.url()).searchParams.get('id')).toBe('list-b');
    // Storage check: someone else's link must not replace our saved id.
    expect(await page.evaluate(() => localStorage.getItem('leaflog_household_id'))).toBe('list-a');
  });

  test('SL3: "Create your own list" ("Створити свій список") gives a new id, the old list is unchanged', async ({
    openApp, backend, listId, app, page,
  }) => {
    const dialogs = captureDialogs(page, true);
    await openApp({ plants: [makePlant({ name: 'Monstera' })] });
    await expect(app.list.card('Monstera')).toBeVisible();

    await app.footer.newListButton.click();

    await page.waitForURL((url) => url.searchParams.get('id') !== listId);
    const newId = new URL(page.url()).searchParams.get('id');
    expect(newId).toBeTruthy();
    expect(newId).not.toBe(listId);
    expect(dialogs[0].type).toBe('confirm');
    expect(dialogs[0].message).toContain('OWN'); // the confirm text mentions creating an "OWN" list

    await expect(app.list.emptyState).toBeVisible();
    expect(backend.plants(listId).map((p) => p.name)).toEqual(['Monstera']);
    expect(backend.plants(newId!)).toEqual([]);
  });

  test('SL3b: Cancel in the confirm dialog keeps the current list', async ({ openApp, listId, app, page }) => {
    captureDialogs(page, false);
    await openApp({ plants: [makePlant({ name: 'Monstera' })] });

    await app.footer.newListButton.click();

    await expect(app.list.card('Monstera')).toBeVisible();
    expect(new URL(page.url()).searchParams.get('id')).toBe(listId);
  });

  test.describe('clipboard', () => {
    test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

    test('SL4: "Copy share link" ("Скопіювати посилання") puts the current URL into the clipboard', async ({ openApp, page, app }) => {
      const dialogs = captureDialogs(page, true);
      await openApp({ plants: [makePlant({ name: 'Monstera' })] });

      await app.footer.shareLinkButton.click();

      await expect.poll(() => dialogs.length).toBe(1);
      expect(dialogs[0].message).toContain('Link copied');
      // Clipboard: read back what the app copied.
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      expect(copied).toBe(page.url());
    });
  });
});
