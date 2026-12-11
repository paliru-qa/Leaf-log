import { test, expect } from '../fixtures';
import { ui } from '../data/i18n';
import { TODAY } from '../data/dates';
import { PNG_1X1, PNG_DATA_URL } from '../data/images';
import { makePlant } from '../data/plants';
import { captureDialogs } from '../helpers/dialogs';
import type { FormCloseVia } from '../pages/PlantFormModal';

test.describe('CRUD and photos', () => {
  test('C1: add a plant with a name only', { tag: '@smoke' }, async ({ openApp, app, backend, listId }) => {
    await openApp();
    await expect(app.list.emptyState).toBeVisible();

    await app.header.addPlantButton.click();
    await expect(app.form.title).toHaveText(ui.en.formTitleAdd);
    await app.fillPlantForm({ name: 'Monstera' });
    await app.savePlant();

    await expect(app.list.cardNames).toHaveText(['Monstera']);
    await expect(app.list.emptyState).toBeHidden();
    await expect(app.list.card('Monstera')).toContainText('Water every 7 days');
    await expect.poll(() => backend.plants(listId).map((p) => p.name)).toEqual(['Monstera']);
    expect(backend.plants(listId)[0]).toMatchObject({ waterFreq: 7, fertEnabled: true, lastWatered: TODAY });
  });

  test('C2: empty name — the form is not saved', { tag: '@smoke' }, async ({ openApp, app, backend }) => {
    await openApp();
    await app.header.addPlantButton.click();

    await test.step('completely empty field (blocked by the browser, required)', async () => {
      await app.form.saveButton.click();
      await expect(app.form.root).toBeVisible();
    });

    await test.step('spaces only (blocked by the JS check)', async () => {
      await app.form.nameInput.fill('   ');
      await app.form.saveButton.click();
      await expect(app.form.root).toBeVisible();
      await expect(app.form.nameInput).toBeFocused();
    });

    expect(backend.plantWrites).toHaveLength(0);
    await expect(app.list.emptyState).toBeVisible();
  });

  test('C3: edit — the form is prefilled, changes are saved', async ({ openApp, app, backend, listId }) => {
    // Added in the English UI: the name is both the original and the English version (LC-026).
    const plant = makePlant({ name: 'Ficus', nameEn: 'Ficus', latin: 'Ficus', room: 'Kitchen', waterFreq: 5 });
    await openApp({ plants: [plant] });

    await app.openEditForm('Ficus');

    await expect(app.form.title).toHaveText(ui.en.formTitleEdit);
    await expect(app.form.nameInput).toHaveValue('Ficus');
    await expect(app.form.latinInput).toHaveValue('Ficus');
    await expect(app.form.roomInput).toHaveValue('Kitchen');
    await expect(app.form.waterFreqInput).toHaveValue('5');
    await expect(app.form.deleteButton).toBeVisible();

    await app.fillPlantForm({ name: 'Ficus benjamina', room: 'Living room', waterFreq: '10' });
    await app.savePlant();

    await expect(app.list.cardNames).toHaveText(['Ficus benjamina']);
    await expect.poll(() => backend.plants(listId)[0]?.room).toBe('Living room');
    // The English edit form writes the name to the English version (LC-020).
    expect(backend.plants(listId)[0]).toMatchObject({
      id: plant.id,
      nameEn: 'Ficus benjamina',
      waterFreq: 10,
    });
    expect(backend.plants(listId)).toHaveLength(1);
  });

  test('C4: delete — confirm OK deletes', async ({ openApp, app, backend, listId, page }) => {
    const plant = makePlant({ name: 'Ficus' });
    const dialogs = captureDialogs(page, true);
    await openApp({ plants: [plant] });

    await app.deletePlant('Ficus');

    await expect(app.form.root).toBeHidden();
    await expect(app.list.emptyState).toBeVisible();
    expect(dialogs[0]).toMatchObject({ type: 'confirm', message: 'Delete this plant from the list?' });
    await expect.poll(() => backend.plants(listId)).toHaveLength(0);
    await expect.poll(() => backend.photoDeletes).toContain(plant.id);
  });

  test('C4b: delete — Cancel keeps the plant', async ({ openApp, app, backend, listId, page }) => {
    const plant = makePlant({ name: 'Ficus' });
    captureDialogs(page, false);
    await openApp({ plants: [plant] });

    await app.deletePlant('Ficus');

    await expect(app.form.root).toBeVisible();
    expect(backend.plants(listId)).toHaveLength(1);
    expect(backend.plantWrites).toHaveLength(0);

    await app.form.close('closeButton');
    await expect(app.list.cardNames).toHaveText(['Ficus']);
  });

  const closers: [string, FormCloseVia][] = [
    ['the × button', 'closeButton'],
    ['"Cancel" ("Скасувати")', 'cancel'],
    ['a click on the backdrop', 'backdrop'],
  ];

  for (const [label, via] of closers) {
    test(`C5: closing the form via ${label} does not save changes`, async ({ openApp, app, backend }) => {
      await openApp({ plants: [makePlant({ name: 'Original' })] });
      await app.openEditForm('Original');
      await app.form.nameInput.fill('Changed');

      await app.form.close(via);

      await expect(app.form.root).toBeHidden();
      await expect(app.list.cardNames).toHaveText(['Original']);
      expect(backend.plantWrites).toHaveLength(0);

      await app.list.card('Original').click();
      await app.detail.editButton.click();
      await expect(app.form.nameInput).toHaveValue('Original');
    });
  }

  test('C6: photo upload — thumbnail in the form, photo on the card', async ({ openApp, app, backend, listId }) => {
    await openApp();
    await app.header.addPlantButton.click();
    await app.form.nameInput.fill('Violet');

    await app.form.photoInput.setInputFiles({ name: 'leaf.png', mimeType: 'image/png', buffer: PNG_1X1 });
    await expect(app.form.photoThumbs).toHaveCount(1);

    await app.savePlant();

    await expect(app.list.cardPhoto('Violet')).toHaveAttribute('src', /^data:image\//);
    await expect.poll(() => backend.photosOf(listId, backend.plant(listId, 'Violet')!.id).length).toBe(1);
  });

  test('C7: 2+ photos — badge on the card, "Compare" ("Порівняти") only with 2 or more', async ({ openApp, app, backend, listId }) => {
    const one = makePlant({ name: 'One photo' });
    const two = makePlant({ name: 'Two photos' });
    backend.seedPhotos(listId, one.id, [{ id: 'a', url: PNG_DATA_URL, date: TODAY }]);
    backend.seedPhotos(listId, two.id, [
      { id: 'b', url: PNG_DATA_URL, date: TODAY },
      { id: 'c', url: PNG_DATA_URL, date: TODAY },
    ]);
    await openApp({ plants: [one, two] });

    // photos are loaded by separate requests after the first render
    await expect(app.list.photoCount('Two photos')).toHaveText('2 📷');
    await expect(app.list.cardPhoto('One photo')).toHaveAttribute('src', /^data:image\//);
    await expect(app.list.photoCount('One photo')).toHaveCount(0);

    await app.openCard('Two photos');
    await expect(app.detail.compareLink).toBeVisible();
    await app.detail.close();

    await app.openCard('One photo');
    await expect(app.detail.compareLink).toBeHidden();
  });

  test('C8: a photo with an unsafe URL is never put into an <img> (CodeQL, SEC-008)', async ({ openApp, app, backend, listId, page }) => {
    const plant = makePlant({ name: 'Unsafe photo' });
    backend.seedPhotos(listId, plant.id, [
      { id: 'a', url: PNG_DATA_URL, date: TODAY },
      { id: 'b', url: 'javascript:alert(1)', date: TODAY },
      { id: 'c', url: 'https://example.com/x.png', date: TODAY },
    ]);
    const dialogs = captureDialogs(page, true);
    await openApp({ plants: [plant] });
    await expect(app.list.photoCount('Unsafe photo')).toHaveText('3 📷');

    await app.openCard('Unsafe photo');
    // Image src values: the unsafe URL must never reach any <img> on the page.
    const srcs = await app.images.evaluateAll((imgs) => imgs.map((i) => i.getAttribute('src') ?? ''));
    expect(srcs.filter((v) => /^(javascript:|https?:)/i.test(v))).toEqual([]);
    expect(srcs.filter((v) => v.startsWith('data:image/png'))).not.toHaveLength(0); // the valid photo is still shown
    expect(dialogs).toEqual([]);
  });

  test('P1: after a reload the plants are still there', { tag: '@smoke' }, async ({ openApp, app, page }) => {
    await openApp();
    await app.header.addPlantButton.click();
    await app.fillPlantForm({ name: 'Monstera' });
    await app.savePlant();
    await expect(app.list.cardNames).toHaveText(['Monstera']);

    await page.reload();

    await expect(app.list.cardNames).toHaveText(['Monstera']);
    await expect(app.list.emptyState).toBeHidden();
  });
});
