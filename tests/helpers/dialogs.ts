import type { Page } from '@playwright/test';

export type Dialogs = { type: string; message: string }[];

/**
 * Log of system dialogs (alert/confirm/prompt). accept=true means "OK", false means "Cancel".
 * Without this Playwright silently dismisses dialogs and the test never learns about them.
 */
export function captureDialogs(page: Page, accept = true): Dialogs {
  const log: Dialogs = [];
  page.on('dialog', async (d) => {
    log.push({ type: d.type(), message: d.message() });
    if (accept) await d.accept();
    else await d.dismiss();
  });
  return log;
}
