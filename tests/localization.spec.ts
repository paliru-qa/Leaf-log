import { test, expect, makePlant } from './fixtures';

test.describe('Localization', () => {
  test('L1: switching UA → EN', { tag: '@smoke' }, async ({ page }) => {
    await page.goto('/?id=rycu0sei');

    await page.getByRole('combobox', { name: 'Змінити мову' }).selectOption('en'); // UI label: "Change language"

    const langButton = page.getByRole('combobox', { name: 'Change language' });
    await expect(langButton).toBeVisible();
    await expect(langButton).toHaveValue('en');
    await expect(page.getByRole('button', { name: 'Select multiple' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('L2: switching EN → UA', { tag: '@smoke' }, async ({ page }) => {
    // Start in English right away, independent of L1
    await page.addInitScript(() => {
      localStorage.setItem('leaflog_lang', 'en');
    });
    await page.goto('/?id=rycu0sei');

    // Precondition: the page really opened in English
    await expect(page.getByRole('combobox', { name: 'Change language' })).toBeVisible();

    await page.getByRole('combobox', { name: 'Change language' }).selectOption('uk');

    const langButton = page.getByRole('combobox', { name: 'Змінити мову' }); // UI label: "Change language"
    await expect(langButton).toBeVisible();
    await expect(langButton).toHaveValue('uk');
    await expect(page.getByRole('button', { name: 'Відмітити кілька' })).toBeVisible(); // UI label: "Select multiple"
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  });

  test('L3: language is kept after reload', async ({ openApp, app, page }) => {
    await openApp();

    await app.toggleLang();
    await expect(app.langButton()).toHaveValue('en');
    expect(await page.evaluate(() => localStorage.getItem('leaflog_lang'))).toBe('en');

    await page.reload();

    await expect(app.langButton()).toHaveValue('en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(app.bulkToggle()).toContainText('Select multiple');
  });

  test('L4: legend, footer and card captions change language', async ({ openApp, app, page }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера', waterFreq: 7, fertFreq: 30 })] });
    await expect(app.card('Монстера')).toContainText('Полив кожні 7 дн.'); // UI text: "Water every 7 days"

    await app.toggleLang();

    await expect(app.chip('water-ok')).toHaveText('Watered');
    await expect(app.chip('water-today')).toHaveText('Water');
    await expect(app.chip('fert-ok')).toHaveText('Fertilized');
    await expect(app.chip('fert-due')).toHaveText('Needs fertilizer');
    await expect(app.chip('fert-off')).toHaveText("Don't fertilize");
    await expect(page.locator('.footer-tagline')).toHaveText('Care for your plants with ease');
    await expect(app.card('Монстера')).toContainText('Water every 7 days');
    await expect(app.card('Монстера')).toContainText('Fertilize every 30 days');
  });

  test('L5: an open plant detail is re-rendered in the new language', async ({ openApp, app, page }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });
    await app.openCard('Монстера');
    await expect(page.locator('#waterBtn')).toHaveText('Полито'); // UI label: "Watered"

    // The detail is a modal that covers the header, so a regular click
    // on the language button would not work. We dispatch the event directly: we check
    // the re-rendering logic itself, not clickability.
    await app.toggleLangDirect();

    await expect(page.locator('#waterBtn')).toHaveText('Watered');
    await expect(page.locator('#fertBtn')).toHaveText('Fertilized');
    await expect(page.locator('#editBtn')).toHaveText('Edit');
    await expect(page.locator('#detailInstructions')).toHaveText(
      'No instructions yet — add them while editing.',
    );
    await expect(app.detail()).toBeVisible();
  });

  test('L6: a user-entered plant name is not translated', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Моя улюблена Монстера' })] });
    await expect(app.cardNames()).toHaveText(['Моя улюблена Монстера']);

    await app.toggleLang();

    await expect(app.langButton()).toHaveValue('en');
    await expect(app.cardNames()).toHaveText(['Моя улюблена Монстера']);
  });

  test('L7: the counter in the bulk bar changes language', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Ліна' }), makePlant({ name: 'Мона' })] });

    await app.bulkToggle().click();
    await app.card('Ліна').click();
    await app.card('Мона').click();
    await expect(app.bulkCount()).toHaveText('2 обрано · застосується: нічого не вибрано'); // UI text: "2 selected · will apply: nothing selected"

    await app.toggleLang();

    await expect(app.bulkCount()).toHaveText('2 selected · will apply: nothing selected');
  });

  test('L8: the language switcher is a dropdown with UA and EN; choosing a value changes the language', async ({ openApp, app, page }) => {
    await openApp();
    await expect(app.langButton()).toHaveValue('uk');
    await expect(app.langButton().locator('option')).toHaveText(['UA', 'EN']);

    await app.langButton().selectOption('en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(app.bulkToggle()).toContainText('Select multiple');

    await app.langButton().selectOption('uk');
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
    await expect(app.bulkToggle()).toContainText('Відмітити кілька'); // UI label: "Select multiple"
  });

  test('L9: the dropdown works with the keyboard', async ({ openApp, app, page }) => {
    await openApp();
    await app.langButton().focus();
    await page.keyboard.press('ArrowDown'); // next option: EN
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(app.langButton()).toHaveValue('en');
  });

  test('L10: the language is kept in the dropdown after reload', async ({ openApp, app, page }) => {
    await openApp();
    await app.langButton().selectOption('en');
    await page.reload();
    await expect(app.langButton()).toHaveValue('en');
  });

  for (const [name, width] of [['desktop', 1100], ['mobile', 390]] as const) {
    test(`L11: button widths in the header do not change with the language (${name})`, async ({ openApp, app, page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openApp({ lang: 'uk' });
      const ids = ['#bulkToggle', '#selectAllBtn', '#reorderToggle', '#addPlantBtn', '#caretakerToggle', '#langSwitcherBtn'];
      const widths = () =>
        page.evaluate((list) => list.map((sel) => Math.round(document.querySelector(sel)!.getBoundingClientRect().width)), ids);

      const uk = await widths();
      await app.langButton().selectOption('en');
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      const en = await widths();
      expect(en).toEqual(uk);
    });
  }

  for (const font of ['serif', 'monospace', '"DejaVu Sans", sans-serif']) {
    test(`L12: button widths do not depend on the font (${font})`, async ({ openApp, app, page }) => {
      // Fonts differ between systems (macOS, Windows, Linux): the widths must not be tuned to one font.
      await page.setViewportSize({ width: 1100, height: 800 });
      await openApp({ lang: 'uk' });
      await page.addStyleTag({ content: `body, button, select { font-family: ${font} !important; }` });
      const ids = ['#bulkToggle', '#selectAllBtn', '#reorderToggle', '#addPlantBtn', '#caretakerToggle'];
      const widths = () =>
        page.evaluate((list) => list.map((sel) => Math.round(document.querySelector(sel)!.getBoundingClientRect().width)), ids);

      const uk = await widths();
      await app.langButton().selectOption('en');
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      expect(await widths()).toEqual(uk);
    });
  }
});
