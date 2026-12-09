/**
 * "Today" for all tests. The browser clock is set to this date,
 * so watering/fertilizing statuses do not depend on the day of the run.
 * 12:00 UTC, so the local date is the same in any time zone.
 */
export const NOW = '2026-06-15T12:00:00Z';
export const TODAY = '2026-06-15';

/** Date N days before "today" in YYYY-MM-DD format. */
export function daysAgo(n: number): string {
  const d = new Date(`${TODAY}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}
