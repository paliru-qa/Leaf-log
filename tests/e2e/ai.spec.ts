import { test, expect } from '../fixtures';
import { makePlant } from '../data/plants';
import { captureDialogs } from '../helpers/dialogs';

// All AI endpoints are mocked: the real Groq is never called (rate limits, unstable answers).

test.describe('AI (mock)', () => {
  test('A1: instruction generation fills instructions / water / fert', async ({ openApp, app, page }) => {
    captureDialogs(page, true);
    await page.route('**/api/generate-instructions', (route) =>
      route.fulfill({ json: { instructions: 'Поливати помірно, не ставити на сонце', waterDays: 5, fertDays: 21 } }),
    );
    await openApp();
    await app.header.addPlantButton.click();
    await app.form.nameInput.fill('Монстера');

    await app.form.aiGenerateButton.click();

    await expect(app.form.instructionsInput).toHaveValue('Поливати помірно, не ставити на сонце');
    await expect(app.form.waterFreqInput).toHaveValue('5');
    await expect(app.form.fertFreqInput).toHaveValue('21');
    await expect(app.form.aiGenerateButton).toBeEnabled();
  });

  test('A2: "Запитати ШІ" (Ask AI) with an empty question — alert shown, no request sent', async ({ openApp, app, backend, page }) => {
    const dialogs = captureDialogs(page, true);
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });
    await app.openCard('Монстера');

    await app.detail.askAiButton.click();

    await expect.poll(() => dialogs.length).toBe(1);
    expect(dialogs[0].message).toBe(
      'Опиши проблему з рослиною — наприклад, що саме сталося з листям чи стеблом.', // UI alert: "Describe the plant problem…"
    );
    expect(backend.aiRequests).toHaveLength(0);
    await expect(app.detail.questionInput).toBeFocused();
  });

  test('A3: the AI answer is shown, the request contains the name and the question', async ({ openApp, app, page }) => {
    let body: Record<string, string> | undefined;
    await page.route('**/api/diagnose', (route) => {
      body = route.request().postDataJSON();
      return route.fulfill({ json: { answer: 'Схоже на перелив. Дай ґрунту підсохнути.' } });
    });
    await openApp({ plants: [makePlant({ name: 'Монстера', room: 'Вітальня' })] });
    await app.openCard('Монстера');

    await app.detail.questionInput.fill('Жовтіє листя');
    await app.detail.askAiButton.click();

    await expect(app.detail.aiAnswer).toBeVisible();
    await expect(app.detail.aiAnswer).toHaveText('Схоже на перелив. Дай ґрунту підсохнути.');
    expect(body).toMatchObject({ name: 'Монстера', room: 'Вітальня', question: 'Жовтіє листя' });
  });

  test('A4: API error (500) — alert with the error text', async ({ openApp, app, page }) => {
    const dialogs = captureDialogs(page, true);
    await page.route('**/api/diagnose', (route) =>
      route.fulfill({ status: 500, json: { error: 'Ліміт вичерпано' } }),
    );
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });
    await app.openCard('Монстера');

    await app.detail.questionInput.fill('Жовтіє листя');
    await app.detail.askAiButton.click();

    await expect.poll(() => dialogs.length).toBe(1);
    expect(dialogs[0].message).toBe('Не вдалося отримати відповідь: Ліміт вичерпано'); // UI alert: "Could not get an answer: <error>"
    await expect(app.detail.aiAnswer).toBeHidden();
    await expect(app.detail.askAiButton).toBeEnabled();
    await expect(app.detail.askAiButton).toContainText('Запитати ШІ'); // UI label: "Ask AI"
  });

  // BR-003: the AI answer language = the UI language. This checks the client side:
  // what the browser actually sends to the API. The server side is covered by api-ai-language.spec.ts.
  for (const [label, uiLang, expected] of [
    ['UA', 'uk', 'uk'],
    ['EN', 'en', 'en'],
  ] as const) {
    test(`A5: Ask AI sends the UI language (${label})`, async ({ openApp, app, page }) => {
      let body: Record<string, string> | undefined;
      await page.route('**/api/diagnose', (route) => {
        body = route.request().postDataJSON();
        return route.fulfill({ json: { answer: 'ok' } });
      });
      await openApp({ lang: uiLang, plants: [makePlant({ name: 'Монстера' })] });
      await app.openCard('Монстера');

      await app.detail.questionInput.fill('Leaves are turning yellow');
      await app.detail.askAiButton.click();

      await expect(app.detail.aiAnswer).toHaveText('ok');
      expect(body?.lang).toBe(expected);
    });

    test(`A6: instruction generation sends the UI language (${label})`, async ({ openApp, app, page }) => {
      captureDialogs(page, true);
      let body: Record<string, string> | undefined;
      await page.route('**/api/generate-instructions', (route) => {
        body = route.request().postDataJSON();
        return route.fulfill({ json: { instructions: 'x', waterDays: 5, fertDays: 20 } });
      });
      await openApp({ lang: uiLang });
      await app.header.addPlantButton.click();
      await app.form.nameInput.fill('Монстера');

      await app.form.aiGenerateButton.click();

      await expect(app.form.instructionsInput).toHaveValue('x');
      expect(body?.lang).toBe(expected);
    });
  }

  test('A7: after switching the language, the new language is sent in the request', async ({ openApp, app, page }) => {
    const langs: string[] = [];
    await page.route('**/api/diagnose', (route) => {
      langs.push(route.request().postDataJSON().lang);
      return route.fulfill({ json: { answer: 'ok' } });
    });
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });

    await app.toggleLang(); // UA → EN
    await app.openCard('Монстера');
    await app.detail.questionInput.fill('Yellow leaves');
    await app.detail.askAiButton.click();
    await expect(app.detail.aiAnswer).toBeVisible();

    expect(langs).toEqual(['en']);
  });
});
