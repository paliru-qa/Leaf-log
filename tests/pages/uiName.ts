/**
 * Exact accessible name in either UI language.
 * The app switches between UA and EN at runtime, so one locator must match both.
 */
export function uiName(uk: string, en: string): RegExp {
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^(${escape(uk)}|${escape(en)})$`);
}
