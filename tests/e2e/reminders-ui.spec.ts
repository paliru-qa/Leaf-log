import { test, expect } from '../fixtures';
import { ui } from '../data/i18n';
import type { Plant } from '../data/plants';

// Footer bell control and dialog of the Telegram reminder (Feature 9: PN-002, PN-003, PN-006, PN-007, PN-011, PN-012, PN-501, PN-502).
// /api/reminders is mocked by FakeBackend: no real bot, no real database.

const TOKEN = 't'.repeat(32);

test.describe('Footer control', () => {
  for (const [lang, label] of [['en', 'Telegram reminders'], ['uk', 'Нагадування в Telegram']] as const) {
    test(`U1: off by default; label, tooltip and icon (${lang}) (PN-002, PN-011)`, async ({ openApp, app }) => {
      await openApp({ lang });
      await expect(app.footer.reminderButton).toHaveText(label);
      await expect(app.footer.reminderButton).toHaveAttribute('title', label);
      await expect(app.footer.reminderIcon).toHaveAttribute('src', /bell-off\.png$/);
      await expect(app.footer.reminderIcon).toBeVisible(); // the image really loads (not a broken file)
      expect(await app.footer.reminderIcon.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    });
  }

  test('U3: on state: label, icon and accessible name change (PN-502)', async ({ openApp, app, page, listId }) => {
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [`leaflog_reminder_${listId}`, TOKEN]);
    await openApp();
    await expect(app.footer.reminderButton).toHaveText(ui.en.reminderOn);
    await expect(app.footer.reminderButton).toHaveAccessibleName(ui.en.reminderOn);
    await expect(app.footer.reminderIcon).toHaveAttribute('src', /bell-on\.png$/);
  });

  test('U4: the state belongs to the list: another list shows "off" (PN-006, PN-011)', async ({ openApp, app, page }) => {
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), ['leaflog_reminder_list-with-reminder', TOKEN]);
    await openApp({ id: 'list-without-1' });
    await expect(app.footer.reminderButton).toHaveText(ui.en.reminderOff);
  });

  test('U6: other footer actions are still there', async ({ openApp, app }) => {
    await openApp();
    await expect(app.footer.shareLinkButton).toBeVisible();
    await expect(app.footer.newListButton).toBeVisible();
  });

  test('U7: mobile: control is visible and the page does not scroll sideways (PN-501)', async ({ openApp, app, page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await openApp();
    await app.footer.reminderButton.scrollIntoViewIfNeeded();
    await expect(app.footer.reminderButton).toBeVisible();
    // Layout check: horizontal overflow of the whole page has no user-facing locator.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('Explanation and linking', () => {
  test('U8: the explanation comes first, no code is requested (AC-PN-01)', async ({ openApp, app, backend }) => {
    await openApp();
    await app.footer.reminderButton.click();
    await expect(app.reminder.root).toBeVisible();
    await expect(app.reminder.root).toContainText(ui.en.reminderIntro);
    await expect(app.reminder.root).toContainText(ui.en.reminderPoint2);
    await expect(app.reminder.root).toContainText('/stop');
    await expect(app.reminder.text('What we store')).toBeVisible();
    expect(backend.reminderRequests).toHaveLength(0);
  });

  test('U9: Cancel closes the dialog and requests nothing; the page does not ask again (PN-012)', async ({ openApp, app, page, backend }) => {
    await openApp();
    await app.footer.reminderButton.click();
    await app.reminder.button(ui.en.reminderCancel).click();
    await expect(app.reminder.overlay).toBeHidden();
    await page.reload();
    await expect(app.reminder.overlay).toBeHidden();
    expect(backend.reminderRequests).toHaveLength(0);
  });

  test('U10: Continue requests a code with the list id and the UI language, shows the bot link (PN-004)', async ({ openApp, app, backend, listId }) => {
    await openApp({ lang: 'uk' });
    await app.footer.reminderButton.click();
    await app.reminder.button(ui.uk.reminderContinue).click();
    const link = app.reminder.link(ui.uk.reminderOpenTelegram);
    await expect(link).toHaveAttribute('href', backend.reminder.botUrl);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
    expect(backend.reminderRequests[0].body).toEqual({ action: 'request-code', id: listId, lang: 'uk' });
    await expect(app.footer.reminderButton).toHaveText(ui.uk.reminderOff); // still off until the bot confirms
  });

  test('U11: when the bot confirms, the control turns on and the state survives a reload (PN-006)', async ({ openApp, app, page, backend }) => {
    await openApp();
    await app.footer.reminderButton.click();
    await app.reminder.button(ui.en.reminderContinue).click();
    await expect(app.reminder.link(ui.en.reminderOpenTelegram)).toBeVisible();

    backend.reminder.codeStatus = 'linked';
    await page.clock.fastForward(3500);
    await expect(app.reminder.root).toContainText(ui.en.reminderDoneText);
    await expect(app.footer.reminderButton).toHaveText(ui.en.reminderOn);
    await expect(app.footer.reminderIcon).toHaveAttribute('src', /bell-on\.png$/);

    await page.reload();
    await expect(app.footer.reminderButton).toHaveText(ui.en.reminderOn);
  });

  test('U12: the status is also checked when the user returns to the page (PN-006)', async ({ openApp, app, page, backend }) => {
    await openApp();
    await app.footer.reminderButton.click();
    await app.reminder.button(ui.en.reminderContinue).click();
    await expect(app.reminder.link(ui.en.reminderOpenTelegram)).toBeVisible();
    backend.reminder.codeStatus = 'linked';
    // The window focus event (user returns to the tab) cannot be produced by a page interaction.
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(app.footer.reminderButton).toHaveText(ui.en.reminderOn);
  });

  test('U13: an expired code shows a message and a way to start again', async ({ openApp, app, page, backend }) => {
    await openApp();
    await app.footer.reminderButton.click();
    await app.reminder.button(ui.en.reminderContinue).click();
    backend.reminder.codeStatus = 'expired';
    await page.clock.fastForward(3500);
    await expect(app.reminder.root).toContainText(ui.en.reminderExpired);
    await app.reminder.button(ui.en.reminderTryAgain).click();
    await expect(app.reminder.root).toContainText(ui.en.reminderIntro);
    await expect(app.footer.reminderButton).toHaveText(ui.en.reminderOff);
  });

  for (const [status, text] of [
    [429, 'Too many attempts'],
    [404, 'Add at least one plant'],
    [409, 'Too many chats'],
    [500, 'Something went wrong'],
  ] as const) {
    test(`U14: server answer ${status} shows a clear message and no bot link`, async ({ openApp, app, backend }) => {
      backend.reminder.requestStatus = status;
      await openApp();
      await app.footer.reminderButton.click();
      await app.reminder.button(ui.en.reminderContinue).click();
      await expect(app.reminder.root).toContainText(text);
      await expect(app.reminder.links).toHaveCount(0);
      await expect(app.footer.reminderButton).toHaveText(ui.en.reminderOff);
    });
  }

  test('U15: a bot link that does not point to t.me is never shown (safety)', async ({ openApp, app, backend }) => {
    backend.reminder.botUrl = 'javascript:alert(1)';
    await openApp();
    await app.footer.reminderButton.click();
    await app.reminder.button(ui.en.reminderContinue).click();
    await expect(app.reminder.root).toContainText(ui.en.reminderErrGeneric);
    await expect(app.reminder.links).toHaveCount(0);
  });
});

test.describe('Turning off', () => {
  test.beforeEach(async ({ page, listId }) => {
    await page.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, [`leaflog_reminder_${listId}`, TOKEN]);
  });

  test('U16: turn off sends the token, the control goes back to "off" (PN-007, AC-PN-05)', async ({ openApp, app, page, backend, listId }) => {
    await openApp();
    await app.footer.reminderButton.click();
    await expect(app.reminder.root).toContainText(ui.en.reminderOnTitle);
    await app.reminder.button(ui.en.reminderTurnOff).click();
    expect(backend.reminderRequests.at(-1)!.body).toEqual({ action: 'off', id: listId, token: TOKEN });
    await expect(app.reminder.root).toContainText(ui.en.reminderOffDone);
    await expect(app.footer.reminderButton).toHaveText(ui.en.reminderOff);
    // Storage check: the token must be removed from the browser.
    expect(await page.evaluate((k) => localStorage.getItem(k), `leaflog_reminder_${listId}`)).toBeNull();
  });

  test('U17: if the Link is already gone on the server (403), the state is still reset', async ({ openApp, app, backend }) => {
    backend.reminder.offStatus = 403;
    await openApp();
    await app.footer.reminderButton.click();
    await app.reminder.button(ui.en.reminderTurnOff).click();
    await expect(app.footer.reminderButton).toHaveText(ui.en.reminderOff);
  });

  test('U18: on a server error the state stays "on" and the user sees a message', async ({ openApp, app, backend }) => {
    backend.reminder.offStatus = 500;
    await openApp();
    await app.footer.reminderButton.click();
    await app.reminder.button(ui.en.reminderTurnOff).click();
    await expect(app.reminder.root).toContainText(ui.en.reminderErrGeneric);
    await expect(app.footer.reminderButton).toHaveText(ui.en.reminderOn);
  });
});

test.describe('Keyboard, language and the rest of the app', () => {
  test('U19: keyboard: Enter opens, focus moves into the dialog, Tab stays inside, Escape closes and returns focus (PN-502)', async ({ openApp, app, page }) => {
    await openApp();
    await app.footer.reminderButton.focus();
    await page.keyboard.press('Enter');
    await expect(app.reminder.root).toBeVisible();
    await expect(app.reminder.button(ui.en.reminderContinue)).toBeFocused();
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      // Focus trap: document.activeElement is the only way to check where the focus is after each Tab.
      expect(await page.evaluate(() => !!document.activeElement?.closest('#reminderPanel'))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(app.reminder.overlay).toBeHidden();
    await expect(app.footer.reminderButton).toBeFocused();
  });

  test('U20: switching the UI language updates the open dialog and the control (PN-011)', async ({ openApp, app }) => {
    await openApp();
    await app.footer.reminderButton.click();
    await expect(app.reminder.root).toContainText(ui.en.reminderIntro);
    // The backdrop covers the language button for the mouse, so the click is dispatched directly (robustness check).
    await app.toggleLangDirect();
    await expect(app.reminder.root).toContainText(ui.uk.reminderIntro);
    await expect(app.footer.reminderButton).toHaveText(ui.uk.reminderOff);
  });

  test('U21: the dialog closes by the close button and by a click on the backdrop', async ({ openApp, app, page }) => {
    await openApp();
    await app.footer.reminderButton.click();
    await app.reminder.closeButton.click();
    await expect(app.reminder.overlay).toBeHidden();
    await app.footer.reminderButton.click();
    await page.mouse.click(5, 5);
    await expect(app.reminder.overlay).toBeHidden();
  });

  test('U22: reminders do not change the rest of the app: plants load and save as before', async ({ openApp, app, backend }) => {
    await openApp({ plants: [{ id: 'p_1', name: 'Monstera', waterFreq: 7, lastWatered: '2026-06-15', fertEnabled: false } as Plant] });
    await expect(app.list.cards).toHaveCount(1);
    await app.footer.reminderButton.click();
    await app.reminder.button(ui.en.reminderCancel).click();
    await expect(app.list.cards).toHaveCount(1);
    expect(backend.plantWrites).toHaveLength(0);
    expect(backend.reminderRequests).toHaveLength(0);
  });
});
