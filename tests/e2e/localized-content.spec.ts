import { test, expect } from '../fixtures';
import { TODAY } from '../data/dates';
import { PNG_DATA_URL } from '../data/images';
import { makePlant } from '../data/plants';

// Feature: English version of plant name and instructions (LC-010 … LC-016, AC-LC-01 … 04, 13).
// Stage "display": plants with nameEn / instructionsEn fields are served by the API mock;
// the form for entering them is a separate stage.
// Ukrainian strings in values are test data (plant names, instructions) or the app's real UI text.

const monstera = () =>
  makePlant({
    name: 'Монстера',
    instructions: 'Поливати після підсихання ґрунту',
    nameEn: 'Monstera',
    instructionsEn: 'Water when the soil is dry',
  });

test.describe('Localized content: display', () => {
  test('AC-LC-01: without English fields the EN UI shows the original', async ({ openApp, app }) => {
    await openApp({
      lang: 'en',
      plants: [makePlant({ name: 'Фікус', instructions: 'Не переливати' })],
    });

    await expect(app.cardNames()).toHaveText(['Фікус']);
    await app.caretakerToggle().click();
    await expect(app.card('Фікус').locator('.card-instructions')).toHaveText('Не переливати');
    await app.openCard('Фікус');
    await expect(app.page.locator('#detailInstructions')).toHaveText('Не переливати');
  });

  test('LC-010: the Ukrainian UI always shows the original, even when an English version exists', async ({ openApp, app }) => {
    await openApp({ lang: 'uk', plants: [monstera()] });

    await expect(app.cardNames()).toHaveText(['Монстера']);
    await app.openCard('Монстера');
    await expect(app.page.locator('#detailInstructions')).toHaveText('Поливати після підсихання ґрунту');
  });

  test('AC-LC-02: in EN the card shows nameEn; in Caretaker mode — instructionsEn', async ({ openApp, app }) => {
    await openApp({ lang: 'en', plants: [monstera()] });

    await expect(app.cardNames()).toHaveText(['Monstera']);
    await expect(app.card('Monstera')).not.toContainText('Монстера');
    await app.caretakerToggle().click();
    await expect(app.card('Monstera').locator('.card-instructions')).toHaveText('Water when the soil is dry');
  });

  test('AC-LC-02: in EN the detail view shows nameEn and instructionsEn', async ({ openApp, app }) => {
    await openApp({ lang: 'en', plants: [monstera()] });

    await app.openCard('Monstera');

    await expect(app.detailName()).toHaveText('Monstera');
    await expect(app.page.locator('#detailInstructions')).toHaveText('Water when the soil is dry');
  });

  test('AC-LC-02: in EN the photo comparison shows nameEn in the title', async ({ openApp, backend, listId, app, page }) => {
    const plant = monstera();
    backend.seedPhotos(listId, plant.id, [
      { id: 'a', url: PNG_DATA_URL, date: TODAY },
      { id: 'b', url: PNG_DATA_URL, date: TODAY },
    ]);
    await openApp({ lang: 'en', plants: [plant] });

    await app.openCard('Monstera');
    await page.locator('#compareLink').click();

    await expect(page.locator('#compareplantName')).toHaveText('Monstera');
  });

  test('AC-LC-02: in EN the fertilizing calendar shows nameEn', async ({ openApp, app, page }) => {
    await openApp({ lang: 'en', plants: [monstera()] });

    await page.locator('#fertCalTriggerBtn').click();
    await page.locator('#fertCalGrid .fertcal-today').click();

    await expect(page.locator('#fertCalSelectedList .fertcal-plant-name')).toHaveText(['Monstera']);
  });

  test('LC-013: photo alt text on the card and in the detail view is the displayed name', async ({ openApp, backend, listId, app }) => {
    const plant = monstera();
    backend.seedPhotos(listId, plant.id, [{ id: 'a', url: PNG_DATA_URL, date: TODAY }]);
    await openApp({ lang: 'en', plants: [plant] });

    await expect(app.card('Monstera').locator('.card-photo-wrap img')).toHaveAttribute('alt', 'Monstera');
    await app.openCard('Monstera');
    await expect(app.page.locator('#detailPhotoWrap img')).toHaveAttribute('alt', 'Monstera');
  });

  test('AC-LC-03: each field falls back to the original independently', async ({ openApp, app }) => {
    await openApp({
      lang: 'en',
      plants: [
        makePlant({ name: 'Фікус', instructions: 'Не переливати', instructionsEn: 'Do not overwater' }),
        makePlant({ name: 'Алоє', instructions: 'Рідко поливати', nameEn: 'Aloe' }),
      ],
    });

    // Фікус: name — original, instructions — English
    await app.openCard('Фікус');
    await expect(app.detailName()).toHaveText('Фікус');
    await expect(app.page.locator('#detailInstructions')).toHaveText('Do not overwater');
    await app.detailClose().click();

    // Алоє: name — English, instructions — original
    await app.openCard('Aloe');
    await expect(app.detailName()).toHaveText('Aloe');
    await expect(app.page.locator('#detailInstructions')).toHaveText('Рідко поливати');
  });

  test('LC-011: an English version made only of whitespace counts as empty', async ({ openApp, app }) => {
    await openApp({
      lang: 'en',
      plants: [makePlant({ name: 'Фікус', instructions: 'Не переливати', nameEn: '   ', instructionsEn: '  ' })],
    });

    await expect(app.cardNames()).toHaveText(['Фікус']);
    await app.openCard('Фікус');
    await expect(app.page.locator('#detailInstructions')).toHaveText('Не переливати');
  });

  test('LC-014: with no instructions at all the detail view shows the default text in the UI language', async ({ openApp, app }) => {
    await openApp({ lang: 'en', plants: [makePlant({ name: 'Фікус', nameEn: 'Ficus', instructions: '' })] });

    await app.openCard('Ficus');

    await expect(app.page.locator('#detailInstructions')).toHaveText('No instructions yet — add them while editing.');
  });

  test('LC-016: plant order does not depend on the language or on English names', async ({ openApp, app }) => {
    await openApp({
      lang: 'en',
      plants: [
        makePlant({ name: 'Алоє', nameEn: 'Zebra plant' }),
        makePlant({ name: 'Бегонія', nameEn: 'Apple' }),
      ],
    });

    await expect(app.cardNames()).toHaveText(['Zebra plant', 'Apple']);

    await app.toggleLang();
    await expect(app.cardNames()).toHaveText(['Алоє', 'Бегонія']);
  });

  test('LC-043: Ask AI sends the displayed name and the UI language', async ({ openApp, app, page }) => {
    const bodies: Record<string, string>[] = [];
    await page.route('**/api/diagnose', (route) => {
      bodies.push(route.request().postDataJSON());
      return route.fulfill({ json: { answer: 'ok' } });
    });
    await openApp({ lang: 'en', plants: [monstera()] });
    await app.openCard('Monstera');
    await page.locator('#questionInput').fill('Yellow leaves');
    await page.locator('#askAiBtn').click();
    await expect(page.locator('#aiAnswerBox')).toHaveText('ok');

    expect(bodies[0]).toMatchObject({ name: 'Monstera', lang: 'en' });
  });
});

test.describe('Localized content: language switching (LC-015, AC-LC-04)', () => {
  test('an open detail view re-renders without a reload', async ({ openApp, app }) => {
    await openApp({ lang: 'uk', plants: [monstera()] });
    await app.openCard('Монстера');
    await expect(app.page.locator('#detailInstructions')).toHaveText('Поливати після підсихання ґрунту');

    // The detail view covers the header, so the event is dispatched directly (as in L5).
    await app.toggleLangDirect();

    await expect(app.detailName()).toHaveText('Monstera');
    await expect(app.page.locator('#detailInstructions')).toHaveText('Water when the soil is dry');

    await app.toggleLangDirect();
    await expect(app.detailName()).toHaveText('Монстера');
  });

  test('an open photo comparison re-renders', async ({ openApp, backend, listId, app, page }) => {
    const plant = monstera();
    backend.seedPhotos(listId, plant.id, [
      { id: 'a', url: PNG_DATA_URL, date: TODAY },
      { id: 'b', url: PNG_DATA_URL, date: TODAY },
    ]);
    await openApp({ lang: 'uk', plants: [plant] });
    await app.openCard('Монстера');
    await page.locator('#compareLink').click();
    await expect(page.locator('#compareplantName')).toHaveText('Монстера');

    await app.toggleLangDirect();

    await expect(page.locator('#compareplantName')).toHaveText('Monstera');
  });

  test('an open fertilizing calendar re-renders', async ({ openApp, app, page }) => {
    await openApp({ lang: 'uk', plants: [monstera()] });
    await page.locator('#fertCalTriggerBtn').click();
    await page.locator('#fertCalGrid .fertcal-today').click();
    await expect(page.locator('#fertCalSelectedList .fertcal-plant-name')).toHaveText(['Монстера']);

    await app.toggleLangDirect();

    await expect(page.locator('#fertCalSelectedList .fertcal-plant-name')).toHaveText(['Monstera']);
  });
});
