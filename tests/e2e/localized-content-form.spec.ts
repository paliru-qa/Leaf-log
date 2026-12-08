import { test, expect } from '../fixtures';
import { daysAgo, TODAY } from '../data/dates';
import { makePlant } from '../data/plants';
import { captureDialogs } from '../helpers/dialogs';
import { App as AppPage, type App } from '../pages/App';

// Feature: English version of plant name and instructions, stage "form" (LC-020 … LC-043, AC-LC-05 … 12, 14).
// Ukrainian strings in values are test data (plant names, instructions) or the app's real UI text.

const monstera = () =>
  makePlant({
    name: 'Монстера',
    instructions: 'Поливати після підсихання ґрунту',
    nameEn: 'Monstera',
    instructionsEn: 'Water when the soil is dry',
  });

async function saveForm(app: App, backend: { plantWrites: unknown[] }) {
  const before = backend.plantWrites.length;
  await app.savePlant();
  await expect.poll(() => backend.plantWrites.length).toBeGreaterThan(before);
}

test.describe('English version: edit form', () => {
  test('LC-023: EN form prefills nameEn / instructionsEn', async ({ openApp, app }) => {
    await openApp({ lang: 'en', plants: [monstera()] });

    await app.openEditForm('Monstera');

    await expect(app.form.nameInput).toHaveValue('Monstera');
    await expect(app.form.instructionsInput).toHaveValue('Water when the soil is dry');
  });

  test('LC-023: EN form prefills the original when there is no English version', async ({ openApp, app }) => {
    await openApp({
      lang: 'en',
      plants: [makePlant({ name: 'Фікус', instructions: 'Не переливати' })],
    });

    await app.openEditForm('Фікус');

    await expect(app.form.nameInput).toHaveValue('Фікус');
    await expect(app.form.instructionsInput).toHaveValue('Не переливати');
  });

  test('LC-022: UA form prefills the original even when an English version exists', async ({ openApp, app }) => {
    await openApp({ lang: 'uk', plants: [monstera()] });

    await app.openEditForm('Монстера');

    await expect(app.form.nameInput).toHaveValue('Монстера');
    await expect(app.form.instructionsInput).toHaveValue('Поливати після підсихання ґрунту');
  });

  test('AC-LC-06: a new name in the EN form is saved to nameEn, the original is unchanged', async ({
    openApp, backend, listId, app,
  }) => {
    const plant = makePlant({ name: 'Фікус' });
    await openApp({ lang: 'en', plants: [plant] });
    await app.openEditForm('Фікус');

    await app.form.nameInput.fill('Ficus');
    await app.form.instructionsInput.fill('Do not overwater');
    await saveForm(app, backend);

    const saved = backend.plants(listId)[0];
    expect(saved).toMatchObject({
      id: plant.id,
      name: 'Фікус',
      instructions: '',
      nameEn: 'Ficus',
      instructionsEn: 'Do not overwater',
    });
    await expect(app.list.cardNames).toHaveText(['Ficus']);
    await app.toggleLang();
    await expect(app.list.cardNames).toHaveText(['Фікус']);
  });

  test('AC-LC-07: the name can be cleared in the EN form, then the original is shown again', async ({
    openApp, backend, listId, app,
  }) => {
    await openApp({ lang: 'en', plants: [monstera()] });
    await app.openEditForm('Monstera');
    await expect(app.form.nameInput).not.toHaveAttribute('required', /.*/);

    await app.form.nameInput.fill('');
    await app.form.instructionsInput.fill('');
    await saveForm(app, backend);

    const saved = backend.plants(listId)[0];
    expect(saved.name).toBe('Монстера');
    expect(saved).not.toHaveProperty('nameEn');
    expect(saved).not.toHaveProperty('instructionsEn');
    await expect(app.list.cardNames).toHaveText(['Монстера']);
  });

  test('AC-LC-08: saving the EN form without changes does not create English fields', async ({
    openApp, backend, listId, app,
  }) => {
    await openApp({
      lang: 'en',
      plants: [makePlant({ name: 'Фікус', instructions: 'Не переливати' })],
    });
    await app.openEditForm('Фікус');

    await saveForm(app, backend);

    const saved = backend.plants(listId)[0];
    expect(saved).toMatchObject({ name: 'Фікус', instructions: 'Не переливати' });
    expect(saved).not.toHaveProperty('nameEn');
    expect(saved).not.toHaveProperty('instructionsEn');
  });

  test('LC-024: a value equal to the original is not saved as an English version', async ({
    openApp, backend, listId, app,
  }) => {
    await openApp({ lang: 'en', plants: [monstera()] });
    await app.openEditForm('Monstera');

    await app.form.nameInput.fill('  Монстера  ');
    await saveForm(app, backend);

    expect(backend.plants(listId)[0]).not.toHaveProperty('nameEn');
    expect(backend.plants(listId)[0].instructionsEn).toBe('Water when the soil is dry');
  });
});

test.describe('English version: other saves do not lose English fields', () => {
  test('AC-LC-05: editing in the UA form keeps the English version (also after reload)', async ({
    openApp, backend, listId, app, page,
  }) => {
    await openApp({ lang: 'uk', plants: [monstera()] });
    await app.openEditForm('Монстера');

    await app.form.nameInput.fill('Монстера велика');
    await app.form.roomInput.fill('Вітальня');
    await saveForm(app, backend);

    expect(backend.plants(listId)[0]).toMatchObject({
      name: 'Монстера велика',
      room: 'Вітальня',
      nameEn: 'Monstera',
      instructionsEn: 'Water when the soil is dry',
    });

    // After reload the language is Ukrainian again (openApp sets it), so switch manually.
    await page.reload();
    await expect(app.list.cardNames).toHaveText(['Монстера велика']);
    await app.toggleLang();
    await expect(app.list.cardNames).toHaveText(['Monstera']);
  });

  test('LC-027: "Полито" (Watered) from the detail view does not lose English fields', async ({ openApp, backend, listId, app }) => {
    await openApp({ lang: 'en', plants: [{ ...monstera(), lastWatered: daysAgo(10) }] });

    await app.openCard('Monstera');
    await app.detail.waterButton.click();
    await app.popover.confirm();

    await expect.poll(() => backend.plants(listId)[0].lastWatered).toBe(TODAY);
    expect(backend.plants(listId)[0]).toMatchObject({ nameEn: 'Monstera', instructionsEn: 'Water when the soil is dry' });
  });

  test('LC-027: a Caretaker quick action does not lose English fields', async ({ openApp, backend, listId, app }) => {
    await openApp({ lang: 'en', plants: [{ ...monstera(), lastWatered: daysAgo(10) }] });
    await app.header.caretakerToggle.click();

    await app.list.quickWaterButton('Monstera').click();
    await app.popover.confirm();

    await expect.poll(() => backend.plants(listId)[0].lastWatered).toBe(TODAY);
    expect(backend.plants(listId)[0]).toMatchObject({ nameEn: 'Monstera', instructionsEn: 'Water when the soil is dry' });
  });

  test('LC-027: a bulk action does not lose English fields', async ({ openApp, backend, listId, app }) => {
    await openApp({ lang: 'en', plants: [{ ...monstera(), lastWatered: daysAgo(10) }] });

    await app.header.bulkToggle.click();
    await app.list.card('Monstera').click();
    await app.bulk.waterToggle.click();
    await app.bulk.applyButton.click();
    await app.popover.confirm();

    await expect.poll(() => backend.plants(listId)[0].lastWatered).toBe(TODAY);
    expect(backend.plants(listId)[0]).toMatchObject({ nameEn: 'Monstera', instructionsEn: 'Water when the soil is dry' });
  });

  test('LC-028: deleting a plant removes it together with its English fields', async ({
    openApp, backend, listId, app, page,
  }) => {
    captureDialogs(page, true);
    await openApp({ lang: 'en', plants: [monstera()] });
    await app.openEditForm('Monstera');

    await app.form.deleteButton.click();

    await expect(app.list.emptyState).toBeVisible();
    await expect.poll(() => backend.plants(listId)).toHaveLength(0);
  });
});

test.describe('English version: new plant', () => {
  test('AC-LC-09: in the EN UI the entered value becomes both the original and the English version', async ({
    openApp, backend, listId, app,
  }) => {
    await openApp({ lang: 'en' });
    await app.header.addPlantButton.click();
    await expect(app.form.nameInput).toHaveAttribute('required', '');

    await app.form.nameInput.fill('Monstera');
    await saveForm(app, backend);

    expect(backend.plants(listId)[0]).toMatchObject({ name: 'Monstera', nameEn: 'Monstera' });
    await expect(app.list.cardNames).toHaveText(['Monstera']);
    await app.toggleLang();
    await expect(app.list.cardNames).toHaveText(['Monstera']);
  });

  test('LC-025: in the UA UI a new plant gets no English fields', async ({ openApp, backend, listId, app }) => {
    await openApp({ lang: 'uk' });
    await app.header.addPlantButton.click();

    await app.form.nameInput.fill('Монстера');
    await saveForm(app, backend);

    const saved = backend.plants(listId)[0];
    expect(saved.name).toBe('Монстера');
    expect(saved).not.toHaveProperty('nameEn');
    expect(saved).not.toHaveProperty('instructionsEn');
  });

  test('LC-026: the name stays required in the EN add form', async ({ openApp, backend, app }) => {
    await openApp({ lang: 'en' });
    await app.header.addPlantButton.click();

    await app.form.saveButton.click();
    await expect(app.form.root).toBeVisible();
    await app.form.nameInput.fill('   ');
    await app.form.saveButton.click();
    await expect(app.form.root).toBeVisible();

    expect(backend.plantWrites).toHaveLength(0);
  });
});

test.describe('English version: name hint (LC-030 … LC-032)', () => {
  test('AC-LC-10: UA form — the hint appears on change and disappears when the value is restored', async ({
    openApp, app,
  }) => {
    await openApp({ lang: 'uk', plants: [monstera()] });
    await app.openEditForm('Монстера');
    const hint = app.form.nameLangHint;
    await expect(hint).toBeHidden();

    await app.form.nameInput.fill('Монстера велика');
    await expect(hint).toBeVisible();
    await expect(hint).toHaveText('Зміна застосується лише до української версії'); // UI hint: "This change applies to the Ukrainian version only"

    await app.form.nameInput.fill('Монстера');
    await expect(hint).toBeHidden();
  });

  test('AC-LC-10: EN form — the hint is in English', async ({ openApp, app }) => {
    await openApp({ lang: 'en', plants: [monstera()] });
    await app.openEditForm('Monstera');

    await app.form.nameInput.fill('Giant monstera');

    await expect(app.form.nameLangHint).toHaveText('This change applies to the English version only');
  });

  test('AC-LC-10: no hint in the add form', async ({ openApp, app }) => {
    await openApp({ lang: 'uk' });
    await app.header.addPlantButton.click();

    await app.form.nameInput.fill('Нова рослина');

    await expect(app.form.nameLangHint).toBeHidden();
  });

  test('the hint does not persist after the form is reopened', async ({ openApp, app }) => {
    await openApp({ lang: 'uk', plants: [monstera()] });
    await app.openEditForm('Монстера');
    await app.form.nameInput.fill('Інша назва');
    await expect(app.form.nameLangHint).toBeVisible();

    await app.form.closeButton.click();
    await app.list.card('Монстера').click();
    await app.detail.editButton.click();

    await expect(app.form.nameLangHint).toBeHidden();
  });

  test('AC-LC-11: switching the language with the form open changes neither the fields nor the save target', async ({
    openApp, backend, listId, app,
  }) => {
    await openApp({ lang: 'uk', plants: [monstera()] });
    await app.openEditForm('Монстера');

    // The form covers the header, so the event is dispatched directly.
    await app.toggleLangDirect();
    await expect(app.header.langButton).toHaveText('EN');
    await expect(app.form.nameInput).toHaveValue('Монстера');

    await app.form.nameInput.fill('Монстера 2');
    await expect(app.form.nameLangHint).toHaveText('Зміна застосується лише до української версії'); // UI hint: "This change applies to the Ukrainian version only"
    await saveForm(app, backend);

    expect(backend.plants(listId)[0]).toMatchObject({ name: 'Монстера 2', nameEn: 'Monstera' });
    await expect(app.list.cardNames).toHaveText(['Monstera']);
  });
});

test.describe('English version: AI (LC-040 … LC-042)', () => {
  const aiResult = { instructions: 'Water when dry', waterDays: 5, fertDays: 21 };

  test('AC-LC-12: "Generate with AI" in the EN edit form fills the English instructions', async ({
    openApp, backend, listId, app, page,
  }) => {
    const dialogs = captureDialogs(page, true);
    let body: Record<string, string> | undefined;
    await page.route('**/api/generate-instructions', (route) => {
      body = route.request().postDataJSON();
      return route.fulfill({ json: aiResult });
    });
    await openApp({ lang: 'en', plants: [monstera()] });
    await app.openEditForm('Monstera');

    await app.form.aiGenerateButton.click();

    await expect(app.form.instructionsInput).toHaveValue('Water when dry');
    expect(dialogs[0].type).toBe('confirm'); // LC-042: the field was not empty
    expect(body).toMatchObject({ name: 'Monstera', lang: 'en' });

    await saveForm(app, backend);
    expect(backend.plants(listId)[0]).toMatchObject({
      instructions: 'Поливати після підсихання ґрунту',
      instructionsEn: 'Water when dry',
    });
    await app.openCard('Monstera');
    await expect(app.detail.instructions).toHaveText('Water when dry');
  });

  test('LC-042: Cancel in the confirm dialog leaves the instructions unchanged', async ({ openApp, app, page }) => {
    captureDialogs(page, false);
    let called = false;
    await page.route('**/api/generate-instructions', (route) => {
      called = true;
      return route.fulfill({ json: aiResult });
    });
    await openApp({ lang: 'en', plants: [monstera()] });
    await app.openEditForm('Monstera');

    await app.form.aiGenerateButton.click();

    await expect(app.form.instructionsInput).toHaveValue('Water when the soil is dry');
    expect(called).toBe(false);
  });

  test('LC-041: auto-suggest after leaving the name field in the EN add form', async ({
    openApp, backend, listId, app, page,
  }) => {
    let body: Record<string, string> | undefined;
    await page.route('**/api/generate-instructions', (route) => {
      body = route.request().postDataJSON();
      return route.fulfill({ json: aiResult });
    });
    await openApp({ lang: 'en' });
    await app.header.addPlantButton.click();

    await app.form.nameInput.fill('Fern');
    await app.form.nameInput.blur();

    await expect(app.form.instructionsInput).toHaveValue('Water when dry');
    expect(body).toMatchObject({ name: 'Fern', lang: 'en' });

    await saveForm(app, backend);
    expect(backend.plants(listId)[0]).toMatchObject({
      name: 'Fern',
      nameEn: 'Fern',
      instructions: 'Water when dry',
      instructionsEn: 'Water when dry',
    });
  });

  test('LC-040: in the UA form the request is sent with lang=uk and the result stays the original', async ({
    openApp, backend, listId, app, page,
  }) => {
    captureDialogs(page, true);
    let body: Record<string, string> | undefined;
    await page.route('**/api/generate-instructions', (route) => {
      body = route.request().postDataJSON();
      return route.fulfill({ json: { instructions: 'Поливати рідко', waterDays: 9, fertDays: 40 } });
    });
    await openApp({ lang: 'uk', plants: [monstera()] });
    await app.openEditForm('Монстера');

    await app.form.aiGenerateButton.click();
    await expect(app.form.instructionsInput).toHaveValue('Поливати рідко');
    expect(body).toMatchObject({ name: 'Монстера', lang: 'uk' });

    await saveForm(app, backend);
    expect(backend.plants(listId)[0]).toMatchObject({
      instructions: 'Поливати рідко',
      instructionsEn: 'Water when the soil is dry',
    });
  });
});

test.describe('English version: shared list (AC-LC-14)', () => {
  test('another browser that opens the same list sees the English fields', async ({
    openApp, backend, listId, app, context,
  }) => {
    await openApp({ lang: 'en' });
    await app.header.addPlantButton.click();
    await app.form.nameInput.fill('Monstera');
    await saveForm(app, backend);

    const other = await context.newPage();
    await other.addInitScript(() => localStorage.setItem('leaflog_lang', 'en'));
    await other.clock.install({ time: new Date('2026-06-15T12:00:00Z') });
    await backend.install(other);
    await other.goto(`/?id=${listId}`);

    await expect(new AppPage(other).list.cardNames).toHaveText(['Monstera']);
  });
});
