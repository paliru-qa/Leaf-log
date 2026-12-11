import { test, expect } from '../fixtures';
import { ui, format } from '../data/i18n';
import { makePlant } from '../data/plants';

test.describe('Localization', () => {
  // L1, L2, L16 query by role and accessible name on purpose: the localized names are what they check.
  test('L1: switching EN → UA', { tag: '@smoke' }, async ({ openApp, page, app }) => {
    await openApp();

    await page.getByRole('button', { name: ui.en.langAria }).click();
    await page.getByRole('option', { name: 'UA' }).click();

    const langButton = page.getByRole('button', { name: ui.uk.langAria });
    await expect(langButton).toBeVisible();
    await expect(langButton).toHaveText('UA');
    await expect(page.getByRole('button', { name: ui.uk.modeBulk })).toBeVisible();
    await expect(app.document).toHaveAttribute('lang', 'uk');
  });

  test('L2: switching UA → EN', { tag: '@smoke' }, async ({ openApp, page, app }) => {
    // Start in Ukrainian right away, independent of L1
    await openApp({ lang: 'uk' });

    // Precondition: the page really opened in Ukrainian
    await expect(page.getByRole('button', { name: ui.uk.langAria })).toBeVisible();

    await page.getByRole('button', { name: ui.uk.langAria }).click();
    await page.getByRole('option', { name: 'EN' }).click();

    const langButton = page.getByRole('button', { name: ui.en.langAria });
    await expect(langButton).toBeVisible();
    await expect(langButton).toHaveText('EN');
    await expect(page.getByRole('button', { name: ui.en.modeBulk })).toBeVisible();
    await expect(app.document).toHaveAttribute('lang', 'en');
  });

  test('L4: legend, footer and card captions change language', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Monstera', waterFreq: 7, fertFreq: 30 })] });
    await expect(app.list.card('Monstera')).toContainText('Water every 7 days');

    await app.toggleLang();

    await expect(app.list.chip('water-ok')).toHaveText(ui.uk.statusWaterOk);
    await expect(app.list.chip('water-today')).toHaveText(ui.uk.statusWaterToday);
    await expect(app.list.chip('fert-ok')).toHaveText(ui.uk.statusFertOk);
    await expect(app.list.chip('fert-due')).toHaveText(ui.uk.statusFertDue);
    await expect(app.list.chip('fert-off')).toHaveText(ui.uk.statusFertOff);
    await expect(app.footer.tagline).toHaveText('Доглядай за рослинами без зайвого клопоту'); // "Care for your plants with ease"
    await expect(app.list.card('Monstera')).toContainText('Полив кожні 7 дн.'); // "Water every 7 days"
    await expect(app.list.card('Monstera')).toContainText('Добриво кожні 30 дн.'); // "Fertilize every 30 days"
  });

  test('L5: an open plant detail is re-rendered in the new language', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Monstera' })] });
    await app.openCard('Monstera');
    await expect(app.detail.waterButton).toHaveText(ui.en.waterAction);

    // The detail is a modal that covers the header, so a regular click
    // on the language button would not work. We dispatch the event directly: we check
    // the re-rendering logic itself, not clickability.
    await app.toggleLangDirect();

    await expect(app.detail.waterButton).toHaveText(ui.uk.waterAction);
    await expect(app.detail.fertButton).toHaveText(ui.uk.fertAction);
    await expect(app.detail.editButton).toHaveText(ui.uk.editAction);
    await expect(app.detail.instructions).toHaveText(ui.uk.noInstructions);
    await expect(app.detail.root).toBeVisible();
  });

  test('L6: a user-entered plant name is not translated', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'My favourite Monstera' })] });
    await expect(app.list.cardNames).toHaveText(['My favourite Monstera']);

    await app.toggleLang();

    await expect(app.header.langButton).toHaveText('UA');
    await expect(app.list.cardNames).toHaveText(['My favourite Monstera']);
  });

  test('L7: the counter in the bulk bar changes language', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Lina' }), makePlant({ name: 'Mona' })] });

    await app.header.bulkToggle.click();
    await app.list.card('Lina').click();
    await app.list.card('Mona').click();
    await expect(app.bulk.count).toHaveText(format(ui.en.bulkSelectedCount, { n: 2 }) + ui.en.bulkWillApply + ui.en.bulkNothingSelected);

    await app.toggleLang();

    await expect(app.bulk.count).toHaveText(format(ui.uk.bulkSelectedCount, { n: 2 }) + ui.uk.bulkWillApply + ui.uk.bulkNothingSelected);
  });

  test('L8: the language switcher is a dropdown with EN and UA; choosing a value changes the language', async ({ openApp, app }) => {
    await openApp();
    await expect(app.header.langButton).toHaveText('EN');
    await app.header.langButton.click();
    await expect(app.header.langOptions).toHaveText(['EN', 'UA']);
    await app.header.langButton.click(); // close

    await app.setLang('uk');
    await expect(app.document).toHaveAttribute('lang', 'uk');
    await expect(app.header.bulkToggle).toContainText(ui.uk.modeBulk);

    await app.setLang('en');
    await expect(app.document).toHaveAttribute('lang', 'en');
    await expect(app.header.bulkToggle).toContainText(ui.en.modeBulk);
  });

  test('L9: the dropdown works with the keyboard', async ({ openApp, app, page }) => {
    await openApp();
    await app.header.langButton.focus();
    await page.keyboard.press('ArrowDown'); // opens the list on EN
    await expect(app.header.langButton).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowDown'); // moves to UA
    await page.keyboard.press('Enter');
    await expect(app.document).toHaveAttribute('lang', 'uk');
    await expect(app.header.langButton).toHaveText('UA');
    await expect(app.header.langButton).toBeFocused();
    await expect(app.header.langButton).toHaveAttribute('aria-expanded', 'false');
  });

  test('L10: the chosen language is kept after reload (storage, dropdown, page text)', async ({ openApp, app, page }) => {
    await openApp();
    await app.setLang('uk');
    // Storage check: the saved choice has no user-facing equivalent before the reload.
    expect(await page.evaluate(() => localStorage.getItem('leaflog_lang'))).toBe('uk');
    await page.reload();
    await expect(app.header.langButton).toHaveText('UA');
    await expect(app.document).toHaveAttribute('lang', 'uk');
    await expect(app.header.bulkToggle).toContainText(ui.uk.modeBulk);
  });

  for (const [name, width] of [['desktop', 1100], ['mobile', 390]] as const) {
    test(`L11: button widths in the header do not change with the language (${name})`, async ({ openApp, app, page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openApp();
      const h = app.header;
      const widths = () => h.buttonWidths([h.bulkToggle, h.selectAllButton, h.reorderToggle, h.addPlantButton, h.caretakerToggle, h.langButton]);

      const en = await widths();
      await app.setLang('uk');
      await expect(app.document).toHaveAttribute('lang', 'uk');
      const uk = await widths();
      expect(uk).toEqual(en);
    });
  }

  for (const font of ['serif', 'monospace', '"DejaVu Sans", sans-serif']) {
    test(`L12: button widths do not depend on the font (${font})`, async ({ openApp, app, page }) => {
      // Fonts differ between systems (macOS, Windows, Linux): the widths must not be tuned to one font.
      await page.setViewportSize({ width: 1100, height: 800 });
      await openApp();
      await page.addStyleTag({ content: `body, button, select { font-family: ${font} !important; }` });
      const h = app.header;
      const widths = () => h.buttonWidths([h.bulkToggle, h.selectAllButton, h.reorderToggle, h.addPlantButton, h.caretakerToggle]);

      const en = await widths();
      await app.setLang('uk');
      await expect(app.document).toHaveAttribute('lang', 'uk');
      expect(await widths()).toEqual(en);
    });
  }

  for (const [name, width] of [['desktop', 1100], ['mobile', 390]] as const) {
    test(`L13: the language list opens under the button, has the same width and does not cover it (${name})`, async ({ openApp, app, page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openApp();
      await app.header.langButton.click();
      const list = app.header.langList;
      await expect(list).toBeVisible();
      const b = (await app.header.langButton.boundingBox())!;
      const l = (await list.boundingBox())!;
      expect(l.y).toBeGreaterThanOrEqual(b.y + b.height); // below the button, no overlap
      expect(Math.abs(l.width - b.width)).toBeLessThanOrEqual(1); // same width
      expect(Math.abs(l.x - b.x)).toBeLessThanOrEqual(1); // aligned
    });
  }

  test('L14: no arrow on the button; the open state uses a thin border like other buttons', async ({ openApp, app }) => {
    await openApp();
    // Computed styles: the look of the button has no accessible equivalent.
    expect(await app.header.langButton.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe('none');
    await app.header.langButton.click();
    const border = await app.header.langButton.evaluate((el) => getComputedStyle(el).borderTopWidth);
    expect(border).toBe('1px');
    // no thick custom outline while the list is open (the focus is inside the list)
    expect(await app.header.langButton.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
  });

  test('L15: Escape closes the list and returns the focus; a click outside closes it', async ({ openApp, app, page }) => {
    await openApp();
    await app.header.langButton.click();
    await expect(app.header.langList).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(app.header.langList).toBeHidden();
    await expect(app.header.langButton).toBeFocused();
    await expect(app.document).toHaveAttribute('lang', 'en');

    await app.header.langButton.click();
    await page.mouse.click(5, 400);
    await expect(app.header.langList).toBeHidden();
  });

  test('L16: the list exposes roles and the selected language to assistive technology', async ({ openApp, app, page }) => {
    await openApp();
    await expect(app.header.langButton).toHaveAttribute('aria-haspopup', 'listbox');
    await expect(app.header.langButton).toHaveAccessibleName('Change language');
    await app.header.langButton.click();
    await expect(page.getByRole('listbox', { name: 'Change language' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'EN' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('option', { name: 'UA' })).toHaveAttribute('aria-selected', 'false');
  });
});

// LF-011: with no saved choice the UI language comes from the browser; English when the browser has neither.
test.describe('Default language from the browser', () => {
  test('L17: English browser opens in English', async ({ openApp, app }) => {
    await openApp();

    await expect(app.document).toHaveAttribute('lang', 'en');
    await expect(app.header.langButton).toHaveText('EN');
    await expect(app.header.bulkToggle).toContainText(ui.en.modeBulk);
  });

  test.describe('Ukrainian browser', () => {
    test.use({ locale: 'uk-UA' });

    test('L18: opens in Ukrainian', async ({ openApp, app }) => {
      await openApp();

      await expect(app.document).toHaveAttribute('lang', 'uk');
      await expect(app.header.langButton).toHaveText('UA');
      await expect(app.header.bulkToggle).toContainText(ui.uk.modeBulk);
    });

    test('L19: a saved choice wins over the browser language', async ({ openApp, app }) => {
      await openApp({ lang: 'en' });

      await expect(app.document).toHaveAttribute('lang', 'en');
      await expect(app.header.bulkToggle).toContainText(ui.en.modeBulk);
    });
  });

  test.describe('browser in another language', () => {
    test.use({ locale: 'de-DE' });

    test('L20: a German browser opens in English', async ({ openApp, app }) => {
      await openApp();

      await expect(app.document).toHaveAttribute('lang', 'en');
      await expect(app.header.bulkToggle).toContainText(ui.en.modeBulk);
    });
  });
});
