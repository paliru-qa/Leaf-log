/**
 * Exact accessible name in either UI language (English first, then Ukrainian).
 * The app switches between EN and UA at runtime, so one locator must match both.
 */
export function uiName(en: string, uk: string): RegExp {
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^(${escape(en)}|${escape(uk)})$`);
}
