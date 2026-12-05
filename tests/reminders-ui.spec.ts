import { test, expect } from './fixtures';

// Footer bell control and dialog of the Telegram reminder (Feature 9: PN-002, PN-003, PN-006, PN-007, PN-011, PN-012, PN-501, PN-502).
// /api/reminders is mocked by FakeBackend: no real bot, no real database.

const TOKEN = 't'.repeat(32);

test.describe('Footer control', () => {
  test('U1: off by default; localized label, tooltip and icon (PN-002, PN-011)', async ({ openApp, app }) => {
    await openApp({ lang: 'uk' });
    await expect(app.reminderButton()).toHaveText('Нагадування в Telegram');
    await expect(app.reminderButton()).toHaveAttribute('title', 'Нагадування в Telegram');
    await expect(app.reminderIcon()).toHaveAttribute('src', /bell-off\.png$/);
    await expect(app.reminderIcon()).toBeVisible(); // the image really loads (not a broken file)
    expect(await app.reminderIcon().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  });

  test('U2: English labels', async ({ openApp, app }) => {
    await openApp({ lang: 'en' });
    await expect(app.reminderButton()).toHaveText('Telegram reminders');
  });

  test('U3: on state: label, icon and accessible name change (PN-502)', async ({ openApp, app, page, listId }) => {
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), [`leaflog_reminder_${listId}`, TOKEN]);
    await openApp({ lang: 'uk' });
    await expect(app.reminderButton()).toHaveText('Нагадування увімкнено');
    await expect(app.reminderButton()).toHaveAccessibleName('Нагадування увімкнено');
    await expect(app.reminderIcon()).toHaveAttribute('src', /bell-on\.png$/);
  });

  test('U4: the state belongs to the list: another list shows "off" (PN-006, PN-011)', async ({ openApp, app, page }) => {
    await page.addInitScript(([k, v]) => localStorage.setItem(k, v), ['leaflog_reminder_list-with-reminder', TOKEN]);
    await openApp({ lang: 'uk', id: 'list-without-1' });
    await expect(app.reminderButton()).toHaveText('Нагадування в Telegram');
  });

  test('U5: nothing is requested on page load (PN-003, PN-012)', async ({ openApp, app, backend }) => {
    await openApp({ lang: 'uk' });
    await expect(app.reminderButton()).toBeVisible();
    expect(backend.reminderRequests).toHaveLength(0);
  });

  test('U6: other footer actions are still there', async ({ openApp, page }) => {
    await openApp({ lang: 'uk' });
    await expect(page.locator('#shareLinkBtn')).toBeVisible();
    await expect(page.locator('#newListBtn')).toBeVisible();
  });

  test('U7: mobile: control is visible and the page does not scroll sideways (PN-501)', async ({ openApp, app, page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await openApp({ lang: 'uk' });
    await app.reminderButton().scrollIntoViewIfNeeded();
    await expect(app.reminderButton()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe('Explanation and linking', () => {
  test('U8: the explanation comes first, no code is requested (AC-PN-01)', async ({ openApp, app, backend }) => {
    await openApp({ lang: 'uk' });
    await app.reminderButton().click();
    await expect(app.reminderDialog()).toBeVisible();
    await expect(app.reminderDialog()).toContainText('одне коротке повідомлення');
    await expect(app.reminderDialog()).toContainText('лише кількість рослин, без назв');
    await expect(app.reminderDialog()).toContainText('/stop');
    await expect(app.reminderDialog().getByText('Що ми зберігаємо')).toBeVisible();
    expect(backend.reminderRequests).toHaveLength(0);
  });

  test('U9: Cancel closes the dialog and requests nothing; the page does not ask again (PN-012)', async ({ openApp, app, page, backend }) => {
    await openApp({ lang: 'uk' });
    await app.reminderButton().click();
    await app.reminderDialog().getByRole('button', { name: 'Скасувати' }).click();
    await expect(app.reminderOverlay()).toBeHidden();
    await page.reload();
    await expect(app.reminderOverlay()).toBeHidden();
    expect(backend.reminderRequests).toHaveLength(0);
  });

  test('U10: Continue requests a code with the list id and the UI language, shows the bot link (PN-004)', async ({ openApp, app, backend, listId }) => {
    await openApp({ lang: 'en' });
    await app.reminderButton().click();
    await app.reminderDialog().getByRole('button', { name: 'Continue' }).click();
    const link = app.reminderDialog().getByRole('link', { name: 'Open Telegram' });
    await expect(link).toHaveAttribute('href', backend.reminder.botUrl);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
    expect(backend.reminderRequests[0].body).toEqual({ action: 'request-code', id: listId, lang: 'en' });
    await expect(app.reminderButton()).toHaveText('Telegram reminders'); // still off until the bot confirms
  });

  test('U11: when the bot confirms, the control turns on and the state survives a reload (PN-006)', async ({ openApp, app, page, backend }) => {
    await openApp({ lang: 'uk' });
    await app.reminderButton().click();
    await app.reminderDialog().getByRole('button', { name: 'Продовжити' }).click();
    await expect(app.reminderDialog().getByRole('link', { name: 'Відкрити Telegram' })).toBeVisible();

    backend.reminder.codeStatus = 'linked';
    await page.clock.fastForward(3500);
    await expect(app.reminderDialog()).toContainText('Нагадування увімкнено для цього списку');
    await expect(app.reminderButton()).toHaveText('Нагадування увімкнено');
    await expect(app.reminderIcon()).toHaveAttribute('src', /bell-on\.png$/);

    await page.reload();
    await expect(app.reminderButton()).toHaveText('Нагадування увімкнено');
  });

  test('U12: the status is also checked when the user returns to the page (PN-006)', async ({ openApp, app, page, backend }) => {
    await openApp({ lang: 'uk' });
    await app.reminderButton().click();
    await app.reminderDialog().getByRole('button', { name: 'Продовжити' }).click();
    await expect(app.reminderDialog().getByRole('link', { name: 'Відкрити Telegram' })).toBeVisible();
    backend.reminder.codeStatus = 'linked';
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(app.reminderButton()).toHaveText('Нагадування увімкнено');
  });

  test('U13: an expired code shows a message and a way to start again', async ({ openApp, app, page, backend }) => {
    await openApp({ lang: 'uk' });
    await app.reminderButton().click();
    await app.reminderDialog().getByRole('button', { name: 'Продовжити' }).click();
    backend.reminder.codeStatus = 'expired';
    await page.clock.fastForward(3500);
    await expect(app.reminderDialog()).toContainText('Посилання застаріло');
    await app.reminderDialog().getByRole('button', { name: 'Спробувати ще раз' }).click();
    await expect(app.reminderDialog()).toContainText('одне коротке повідомлення');
    await expect(app.reminderButton()).toHaveText('Нагадування в Telegram');
  });

  for (const [status, text] of [
    [429, 'Забагато спроб'],
    [404, 'додайте хоча б одну рослину'],
    [409, 'підключено забагато чатів'],
    [500, 'Не вдалося'],
  ] as const) {
    test(`U14: server answer ${status} shows a clear message and no bot link`, async ({ openApp, app, backend }) => {
      backend.reminder.requestStatus = status;
      await openApp({ lang: 'uk' });
      await app.reminderButton().click();
      await app.reminderDialog().getByRole('button', { name: 'Продовжити' }).click();
      await expect(app.reminderDialog()).toContainText(text);
      await expect(app.reminderDialog().getByRole('link')).toHaveCount(0);
      await expect(app.reminderButton()).toHaveText('Нагадування в Telegram');
    });
  }

  test('U15: a bot link that does not point to t.me is never shown (safety)', async ({ openApp, app, backend }) => {
    backend.reminder.botUrl = 'javascript:alert(1)';
    await openApp({ lang: 'uk' });
    await app.reminderButton().click();
    await app.reminderDialog().getByRole('button', { name: 'Продовжити' }).click();
    await expect(app.reminderDialog()).toContainText('Не вдалося');
    await expect(app.reminderDialog().getByRole('link')).toHaveCount(0);
  });
});

test.describe('Turning off', () => {
  test.beforeEach(async ({ page, listId }) => {
    await page.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, [`leaflog_reminder_${listId}`, TOKEN]);
  });

  test('U16: turn off sends the token, the control goes back to "off" (PN-007, AC-PN-05)', async ({ openApp, app, page, backend, listId }) => {
    await openApp({ lang: 'uk' });
    await app.reminderButton().click();
    await expect(app.reminderDialog()).toContainText('Нагадування увімкнено');
    await app.reminderDialog().getByRole('button', { name: 'Вимкнути нагадування' }).click();
    expect(backend.reminderRequests.at(-1)!.body).toEqual({ action: 'off', id: listId, token: TOKEN });
    await expect(app.reminderDialog()).toContainText('Нагадування вимкнено.');
    await expect(app.reminderButton()).toHaveText('Нагадування в Telegram');
    expect(await page.evaluate((k) => localStorage.getItem(k), `leaflog_reminder_${listId}`)).toBeNull();
  });

  test('U17: if the Link is already gone on the server (403), the state is still reset', async ({ openApp, app, backend }) => {
    backend.reminder.offStatus = 403;
    await openApp({ lang: 'uk' });
    await app.reminderButton().click();
    await app.reminderDialog().getByRole('button', { name: 'Вимкнути нагадування' }).click();
    await expect(app.reminderButton()).toHaveText('Нагадування в Telegram');
  });

  test('U18: on a server error the state stays "on" and the user sees a message', async ({ openApp, app, backend }) => {
    backend.reminder.offStatus = 500;
    await openApp({ lang: 'uk' });
    await app.reminderButton().click();
    await app.reminderDialog().getByRole('button', { name: 'Вимкнути нагадування' }).click();
    await expect(app.reminderDialog()).toContainText('Не вдалося');
    await expect(app.reminderButton()).toHaveText('Нагадування увімкнено');
  });
});

test.describe('Keyboard, language and the rest of the app', () => {
  test('U19: keyboard: Enter opens, focus moves into the dialog, Tab stays inside, Escape closes and returns focus (PN-502)', async ({ openApp, app, page }) => {
    await openApp({ lang: 'uk' });
    await app.reminderButton().focus();
    await page.keyboard.press('Enter');
    await expect(app.reminderDialog()).toBeVisible();
    await expect(app.reminderDialog().getByRole('button', { name: 'Продовжити' })).toBeFocused();
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('#reminderPanel'))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(app.reminderOverlay()).toBeHidden();
    await expect(app.reminderButton()).toBeFocused();
  });

  test('U20: switching the UI language updates the open dialog and the control (PN-011)', async ({ openApp, app }) => {
    await openApp({ lang: 'uk' });
    await app.reminderButton().click();
    await expect(app.reminderDialog()).toContainText('одне коротке повідомлення');
    // The backdrop covers the language button for the mouse, so the click is dispatched directly (robustness check).
    await app.langButton().dispatchEvent('click');
    await expect(app.reminderDialog()).toContainText('one short message');
    await expect(app.reminderButton()).toHaveText('Telegram reminders');
  });

  test('U21: the dialog closes by the close button and by a click on the backdrop', async ({ openApp, app, page }) => {
    await openApp({ lang: 'uk' });
    await app.reminderButton().click();
    await page.locator('#reminderClose').click();
    await expect(app.reminderOverlay()).toBeHidden();
    await app.reminderButton().click();
    await page.mouse.click(5, 5);
    await expect(app.reminderOverlay()).toBeHidden();
  });

  test('U22: reminders do not change the rest of the app: plants load and save as before', async ({ openApp, app, backend, listId }) => {
    await openApp({ lang: 'uk', plants: [{ id: 'p_1', name: 'Монстера', waterFreq: 7, lastWatered: '2026-06-15', fertEnabled: false } as any] });
    await expect(app.cards()).toHaveCount(1);
    await app.reminderButton().click();
    await app.reminderDialog().getByRole('button', { name: 'Скасувати' }).click();
    await expect(app.cards()).toHaveCount(1);
    expect(backend.plantWrites).toHaveLength(0);
    expect(backend.reminderRequests).toHaveLength(0);
  });
});
