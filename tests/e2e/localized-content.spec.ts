import { test, expect } from '../fixtures';
import { ui } from '../data/i18n';
import { TODAY } from '../data/dates';
import { PNG_DATA_URL } from '../data/images';
import { makePlant, monsteraWithEnglish } from '../data/plants';

// Feature: English version of plant name and instructions (LC-010 … LC-016, AC-LC-01 … 04, 13).
// Stage "display": plants with nameEn / instructionsEn fields are served by the API mock;
// the form for entering them is a separate stage.
// Plants here were typed in Ukrainian (the original) and may have an English version (nameEn / instructionsEn).
// Ukrainian values used as test data: Монстера = Monstera, Фікус = Ficus, Алоє = Aloe, Бегонія = Begonia,
// "Монстера велика" = "Big monstera", "Монстера 2" = "Monstera 2", "Нова рослина" = "New plant", "Інша назва" = "Another name",
// "Вітальня" = "Living room", "Не переливати" = "Do not overwater", "Рідко поливати" / "Поливати рідко" = "Water rarely",
// "Поливати після підсихання ґрунту" = "Water when the soil is dry".

test.describe('Localized content: display', () => {
  test('AC-LC-01: without English fields the EN UI shows the original', async ({ openApp, app }) => {
    await openApp({
      lang: 'en',
      plants: [makePlant({ name: 'Фікус', instructions: 'Не переливати' })],
    });

    await expect(app.list.cardNames).toHaveText(['Фікус']);
    await app.header.caretakerToggle.click();
    await expect(app.list.cardInstructions('Фікус')).toHaveText('Не переливати');
    await app.openCard('Фікус');
    await expect(app.detail.instructions).toHaveText('Не переливати');
  });

  test('LC-010: the Ukrainian UI always shows the original, even when an English version exists', async ({ openApp, app }) => {
    await openApp({ lang: 'uk', plants: [monsteraWithEnglish()] });

    await expect(app.list.cardNames).toHaveText(['Монстера']);
    await app.openCard('Монстера');
    await expect(app.detail.instructions).toHaveText('Поливати після підсихання ґрунту');
  });

  test('AC-LC-02: in EN the card shows nameEn; in Caretaker mode — instructionsEn', async ({ openApp, app }) => {
    await openApp({ lang: 'en', plants: [monsteraWithEnglish()] });

    await expect(app.list.cardNames).toHaveText(['Monstera']);
    await expect(app.list.card('Monstera')).not.toContainText('Монстера');
    await app.header.caretakerToggle.click();
    await expect(app.list.cardInstructions('Monstera')).toHaveText('Water when the soil is dry');
  });

  test('AC-LC-02: in EN the detail view shows nameEn and instructionsEn', async ({ openApp, app }) => {
    await openApp({ lang: 'en', plants: [monsteraWithEnglish()] });

    await app.openCard('Monstera');

    await expect(app.detail.name).toHaveText('Monstera');
    await expect(app.detail.instructions).toHaveText('Water when the soil is dry');
  });

  test('AC-LC-02: in EN the photo comparison shows nameEn in the title', async ({ openApp, backend, listId, app }) => {
    const plant = monsteraWithEnglish();
    backend.seedPhotos(listId, plant.id, [
      { id: 'a', url: PNG_DATA_URL, date: TODAY },
      { id: 'b', url: PNG_DATA_URL, date: TODAY },
    ]);
    await openApp({ lang: 'en', plants: [plant] });

    await app.openCard('Monstera');
    await app.detail.compareLink.click();

    await expect(app.comparison.plantName).toHaveText('Monstera');
  });

  test('AC-LC-02: in EN the fertilizing calendar shows nameEn', async ({ openApp, app }) => {
    await openApp({ lang: 'en', plants: [monsteraWithEnglish()] });

    await app.fertCalendar.openToday();

    await expect(app.fertCalendar.selectedPlantNames).toHaveText(['Monstera']);
  });

  test('LC-013: photo alt text on the card and in the detail view is the displayed name', async ({ openApp, backend, listId, app }) => {
    const plant = monsteraWithEnglish();
    backend.seedPhotos(listId, plant.id, [{ id: 'a', url: PNG_DATA_URL, date: TODAY }]);
    await openApp({ lang: 'en', plants: [plant] });

    await expect(app.list.cardPhoto('Monstera')).toHaveAttribute('alt', 'Monstera');
    await app.openCard('Monstera');
    await expect(app.detail.photo).toHaveAttribute('alt', 'Monstera');
  });

  test('AC-LC-03: each field falls back to the original independently', async ({ openApp, app }) => {
    await openApp({
      lang: 'en',
      plants: [
        makePlant({ name: 'Фікус', instructions: 'Не переливати', instructionsEn: 'Do not overwater' }),
        makePlant({ name: 'Алоє', instructions: 'Рідко поливати', nameEn: 'Aloe' }),
      ],
    });

    // Фікус (Ficus): name — original, instructions — English
    await app.openCard('Фікус');
    await expect(app.detail.name).toHaveText('Фікус');
    await expect(app.detail.instructions).toHaveText('Do not overwater');
    await app.detail.close();

    // Алоє (Aloe): name — English, instructions — original
    await app.openCard('Aloe');
    await expect(app.detail.name).toHaveText('Aloe');
    await expect(app.detail.instructions).toHaveText('Рідко поливати');
  });

  test('LC-011: an English version made only of whitespace counts as empty', async ({ openApp, app }) => {
    await openApp({
      lang: 'en',
      plants: [makePlant({ name: 'Фікус', instructions: 'Не переливати', nameEn: '   ', instructionsEn: '  ' })],
    });

    await expect(app.list.cardNames).toHaveText(['Фікус']);
    await app.openCard('Фікус');
    await expect(app.detail.instructions).toHaveText('Не переливати');
  });

  test('LC-014: with no instructions at all the detail view shows the default text in the UI language', async ({ openApp, app }) => {
    await openApp({ lang: 'en', plants: [makePlant({ name: 'Фікус', nameEn: 'Ficus', instructions: '' })] });

    await app.openCard('Ficus');

    await expect(app.detail.instructions).toHaveText(ui.en.noInstructions);
  });

  test('LC-016: plant order does not depend on the language or on English names', async ({ openApp, app }) => {
    await openApp({
      lang: 'en',
      plants: [
        makePlant({ name: 'Алоє', nameEn: 'Zebra plant' }),
        makePlant({ name: 'Бегонія', nameEn: 'Apple' }),
      ],
    });

    await expect(app.list.cardNames).toHaveText(['Zebra plant', 'Apple']);

    await app.toggleLang();
    await expect(app.list.cardNames).toHaveText(['Алоє', 'Бегонія']);
  });

  test('LC-043: Ask AI sends the displayed name and the UI language', async ({ openApp, app, backend }) => {
    backend.mockDiagnose({ answer: 'ok' });
    await openApp({ lang: 'en', plants: [monsteraWithEnglish()] });
    await app.openCard('Monstera');
    await app.detail.questionInput.fill('Yellow leaves');
    await app.detail.askAiButton.click();
    await expect(app.detail.aiAnswer).toHaveText('ok');

    expect(backend.diagnoseRequests[0]).toMatchObject({ name: 'Monstera', lang: 'en' });
  });
});

test.describe('Localized content: language switching (LC-015, AC-LC-04)', () => {
  test('an open detail view re-renders without a reload', async ({ openApp, app }) => {
    await openApp({ lang: 'uk', plants: [monsteraWithEnglish()] });
    await app.openCard('Монстера');
    await expect(app.detail.instructions).toHaveText('Поливати після підсихання ґрунту');

    // The detail view covers the header, so the event is dispatched directly (as in L5).
    await app.toggleLangDirect();

    await expect(app.detail.name).toHaveText('Monstera');
    await expect(app.detail.instructions).toHaveText('Water when the soil is dry');

    await app.toggleLangDirect();
    await expect(app.detail.name).toHaveText('Монстера');
  });

  test('an open photo comparison re-renders', async ({ openApp, backend, listId, app }) => {
    const plant = monsteraWithEnglish();
    backend.seedPhotos(listId, plant.id, [
      { id: 'a', url: PNG_DATA_URL, date: TODAY },
      { id: 'b', url: PNG_DATA_URL, date: TODAY },
    ]);
    await openApp({ lang: 'uk', plants: [plant] });
    await app.openCard('Монстера');
    await app.detail.compareLink.click();
    await expect(app.comparison.plantName).toHaveText('Монстера');

    await app.toggleLangDirect();

    await expect(app.comparison.plantName).toHaveText('Monstera');
  });

  test('an open fertilizing calendar re-renders', async ({ openApp, app }) => {
    await openApp({ lang: 'uk', plants: [monsteraWithEnglish()] });
    await app.fertCalendar.openToday();
    await expect(app.fertCalendar.selectedPlantNames).toHaveText(['Монстера']);

    await app.toggleLangDirect();

    await expect(app.fertCalendar.selectedPlantNames).toHaveText(['Monstera']);
  });
});
