/**
 * Calendar days, the way the site counts them.
 *
 * The database stores days as @db.Date, which come back as midnight UTC.
 * Every "day" here is that same shape — a Date at 00:00 UTC — so comparing
 * and subtracting them never drifts with the server's time zone. "Today" is
 * the day in Albania, not wherever the server happens to run.
 */

const DAY_MS = 86_400_000;

/** Today in Albania, as midnight UTC. */
export function todayInAlbania(now = new Date()): Date {
  // en-CA formats as YYYY-MM-DD.
  const iso = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Tirane" }).format(now);
  return new Date(`${iso}T00:00:00Z`);
}

export function addDays(day: Date, count: number): Date {
  return new Date(day.getTime() + count * DAY_MS);
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

/** Sunday is the rest day (pushim) on site. */
export function isRestDay(day: Date): boolean {
  return day.getUTCDay() === 0;
}

export function startOfMonth(day: Date): Date {
  return new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1));
}

/** "Date" | "YYYY-MM-DD" → the YYYY-MM-DD key used to match days. */
export function dayKey(day: Date): string {
  return day.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" from a form → midnight UTC, or null if it isn't a real date. */
export function parseDay(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const day = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(day.getTime()) || dayKey(day) !== value ? null : day;
}

const longDate = new Intl.DateTimeFormat("sq-AL", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const dayMonth = new Intl.DateTimeFormat("sq-AL", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const monthYear = new Intl.DateTimeFormat("sq-AL", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const monthName = new Intl.DateTimeFormat("sq-AL", { month: "long", timeZone: "UTC" });
const monthShort = new Intl.DateTimeFormat("sq-AL", { month: "short", timeZone: "UTC" });

/** "11 janar 2027" */
export const formatLongDate = (day: Date) => longDate.format(day);
/** "11 shtator" */
export const formatDayMonth = (day: Date) => dayMonth.format(day);
/** "shtator 2026" */
export const formatMonthYear = (day: Date) => monthYear.format(day);
/** "shtator" */
export const formatMonth = (day: Date) => monthName.format(day);
/** "sht" */
export const formatMonthShort = (day: Date) => monthShort.format(day);

/**
 * A span of months as the design writes it: "shk – pri 2026", or
 * "dhj 2026 – mar 2027" when it crosses a year.
 */
export function formatMonthSpan(start: Date, end: Date): string {
  const startYear = start.getUTCFullYear();
  const endYear = end.getUTCFullYear();
  const from = formatMonthShort(start) + (startYear !== endYear ? ` ${startYear}` : "");
  return `${from} – ${formatMonthShort(end)} ${endYear}`;
}

const weekdayDate = new Intl.DateTimeFormat("sq-AL", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const clock = new Intl.DateTimeFormat("sq-AL", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Tirane",
});

/** "e enjte, 10 shtator" */
export const formatWeekdayDate = (day: Date) => weekdayDate.format(day);
/** "18:42", in Albania's time — for moments (timestamps), not days. */
export const formatTime = (moment: Date) => clock.format(moment);
