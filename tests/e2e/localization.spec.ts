import { test, expect } from '../fixtures';
import { ui } from '../data/i18n';
import { makePlant } from '../data/plants';

test.describe('Localization', () => {
  // L1, L2, L16 query by role and accessible name on purpose: the localized names are what they check.
  test('L1: switching UA → EN', { tag: '@smoke' }, async ({ openApp, page, app }) => {
    await openApp();

    await page.getByRole('button', { name: 'Змінити мову' }).click(); // UI label: "Change language"
    await page.getByRole('option', { name: 'EN' }).click();

    const langButton = page.getByRole('button', { name: 'Change language' });
    await expect(langButton).toBeVisible();
    await expect(langButton).toHaveText('EN');
    await expect(page.getByRole('button', { name: 'Select multiple' })).toBeVisible();
    await expect(app.document).toHaveAttribute('lang', 'en');
  });

  test('L2: switching EN → UA', { tag: '@smoke' }, async ({ openApp, page, app }) => {
    // Start in English right away, independent of L1
    await openApp({ lang: 'en' });

    // Precondition: the page really opened in English
    await expect(page.getByRole('button', { name: 'Change language' })).toBeVisible();

    await page.getByRole('button', { name: 'Change language' }).click();
    await page.getByRole('option', { name: 'UA' }).click();

    const langButton = page.getByRole('button', { name: 'Змінити мову' }); // UI label: "Change language"
    await expect(langButton).toBeVisible();
    await expect(langButton).toHaveText('UA');
    await expect(page.getByRole('button', { name: 'Відмітити кілька' })).toBeVisible(); // UI label: "Select multiple"
    await expect(app.document).toHaveAttribute('lang', 'uk');
  });

  test('L4: legend, footer and card captions change language', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера', waterFreq: 7, fertFreq: 30 })] });
    await expect(app.list.card('Монстера')).toContainText('Полив кожні 7 дн.'); // UI text: "Water every 7 days"

    await app.toggleLang();

    await expect(app.list.chip('water-ok')).toHaveText(ui.en.statusWaterOk);
    await expect(app.list.chip('water-today')).toHaveText(ui.en.statusWaterToday);
    await expect(app.list.chip('fert-ok')).toHaveText(ui.en.statusFertOk);
    await expect(app.list.chip('fert-due')).toHaveText(ui.en.statusFertDue);
    await expect(app.list.chip('fert-off')).toHaveText(ui.en.statusFertOff);
    await expect(app.footer.tagline).toHaveText('Care for your plants with ease');
    await expect(app.list.card('Монстера')).toContainText('Water every 7 days');
    await expect(app.list.card('Монстера')).toContainText('Fertilize every 30 days');
  });

  test('L5: an open plant detail is re-rendered in the new language', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Монстера' })] });
    await app.openCard('Монстера');
    await expect(app.detail.waterButton).toHaveText(ui.uk.waterAction);

    // The detail is a modal that covers the header, so a regular click
    // on the language button would not work. We dispatch the event directly: we check
    // the re-rendering logic itself, not clickability.
    await app.toggleLangDirect();

    await expect(app.detail.waterButton).toHaveText(ui.en.waterAction);
    await expect(app.detail.fertButton).toHaveText(ui.en.fertAction);
    await expect(app.detail.editButton).toHaveText(ui.en.editAction);
    await expect(app.detail.instructions).toHaveText(ui.en.noInstructions);
    await expect(app.detail.root).toBeVisible();
  });

  test('L6: a user-entered plant name is not translated', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Моя улюблена Монстера' })] });
    await expect(app.list.cardNames).toHaveText(['Моя улюблена Монстера']);

    await app.toggleLang();

    await expect(app.header.langButton).toHaveText('EN');
    await expect(app.list.cardNames).toHaveText(['Моя улюблена Монстера']);
  });

  test('L7: the counter in the bulk bar changes language', async ({ openApp, app }) => {
    await openApp({ plants: [makePlant({ name: 'Ліна' }), makePlant({ name: 'Мона' })] });

    await app.header.bulkToggle.click();
    await app.list.card('Ліна').click();
    await app.list.card('Мона').click();
    await expect(app.bulk.count).toHaveText('2 обрано · застосується: нічого не вибрано'); // UI text: "2 selected · will apply: nothing selected"

    await app.toggleLang();

    await expect(app.bulk.count).toHaveText('2 selected · will apply: nothing selected');
  });

  test('L8: the language switcher is a dropdown with UA and EN; choosing a value changes the language', async ({ openApp, app }) => {
    await openApp();
    await expect(app.header.langButton).toHaveText('UA');
    await app.header.langButton.click();
    await expect(app.header.langOptions).toHaveText(['UA', 'EN']);
    await app.header.langButton.click(); // close

    await app.setLang('en');
    await expect(app.document).toHaveAttribute('lang', 'en');
    await expect(app.header.bulkToggle).toContainText(ui.en.modeBulk);

    await app.setLang('uk');
    await expect(app.document).toHaveAttribute('lang', 'uk');
    await expect(app.header.bulkToggle).toContainText(ui.uk.modeBulk);
  });

  test('L9: the dropdown works with the keyboard', async ({ openApp, app, page }) => {
    await openApp();
    await app.header.langButton.focus();
    await page.keyboard.press('ArrowDown'); // opens the list on UA
    await expect(app.header.langButton).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowDown'); // moves to EN
    await page.keyboard.press('Enter');
    await expect(app.document).toHaveAttribute('lang', 'en');
    await expect(app.header.langButton).toHaveText('EN');
    await expect(app.header.langButton).toBeFocused();
    await expect(app.header.langButton).toHaveAttribute('aria-expanded', 'false');
  });

  test('L10: the chosen language is kept after reload (storage, dropdown, page text)', async ({ openApp, app, page }) => {
    await openApp();
    await app.setLang('en');
    // Storage check: the saved choice has no user-facing equivalent before the reload.
    expect(await page.evaluate(() => localStorage.getItem('leaflog_lang'))).toBe('en');
    await page.reload();
    await expect(app.header.langButton).toHaveText('EN');
    await expect(app.document).toHaveAttribute('lang', 'en');
    await expect(app.header.bulkToggle).toContainText(ui.en.modeBulk);
  });

  for (const [name, width] of [['desktop', 1100], ['mobile', 390]] as const) {
    test(`L11: button widths in the header do not change with the language (${name})`, async ({ openApp, app, page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openApp({ lang: 'uk' });
      const ids = ['#bulkToggle', '#selectAllBtn', '#reorderToggle', '#addPlantBtn', '#caretakerToggle', '#langSwitcherBtn'];
      // Element dimensions: read in one pass; hidden buttons report 0 instead of failing.
      const widths = () =>
        page.evaluate((list) => list.map((sel) => Math.round(document.querySelector(sel)!.getBoundingClientRect().width)), ids);

      const uk = await widths();
      await app.setLang('en');
      await expect(app.document).toHaveAttribute('lang', 'en');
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
      // Element dimensions: read in one pass; hidden buttons report 0 instead of failing.
      const widths = () =>
        page.evaluate((list) => list.map((sel) => Math.round(document.querySelector(sel)!.getBoundingClientRect().width)), ids);

      const uk = await widths();
      await app.setLang('en');
      await expect(app.document).toHaveAttribute('lang', 'en');
      expect(await widths()).toEqual(uk);
    });
  }

  for (const [name, width] of [['desktop', 1100], ['mobile', 390]] as const) {
    test(`L13: the language list opens under the button, has the same width and does not cover it (${name})`, async ({ openApp, app, page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openApp({ lang: 'uk' });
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
    await openApp({ lang: 'uk' });
    // Computed styles: the look of the button has no accessible equivalent.
    expect(await app.header.langButton.evaluate((el) => getComputedStyle(el).backgroundImage)).toBe('none');
    await app.header.langButton.click();
    const border = await app.header.langButton.evaluate((el) => getComputedStyle(el).borderTopWidth);
    expect(border).toBe('1px');
    // no thick custom outline while the list is open (the focus is inside the list)
    expect(await app.header.langButton.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('none');
  });

  test('L15: Escape closes the list and returns the focus; a click outside closes it', async ({ openApp, app, page }) => {
    await openApp({ lang: 'uk' });
    await app.header.langButton.click();
    await expect(app.header.langList).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(app.header.langList).toBeHidden();
    await expect(app.header.langButton).toBeFocused();
    await expect(app.document).toHaveAttribute('lang', 'uk');

    await app.header.langButton.click();
    await page.mouse.click(5, 400);
    await expect(app.header.langList).toBeHidden();
  });

  test('L16: the list exposes roles and the selected language to assistive technology', async ({ openApp, app, page }) => {
    await openApp({ lang: 'en' });
    await expect(app.header.langButton).toHaveAttribute('aria-haspopup', 'listbox');
    await expect(app.header.langButton).toHaveAccessibleName('Change language');
    await app.header.langButton.click();
    await expect(page.getByRole('listbox', { name: 'Change language' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'EN' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('option', { name: 'UA' })).toHaveAttribute('aria-selected', 'false');
  });
});
