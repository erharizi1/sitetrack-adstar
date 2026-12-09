/**
 * All cost arithmetic lives here — one place to check, and one place to fix
 * when the real site's rules turn out to differ from our assumptions.
 *
 * Money is handled as plain numbers of Lek at this layer. The database stores
 * Decimal (never float); conversion happens at the edges.
 */

import { addDays, daysBetween, isRestDay } from "./dates";

/** A material line: quantity of a unit at a per-unit cost. */
export function materialLineCost(quantity: number, unitCost: number): number {
  return round2(quantity * unitCost);
}

/**
 * A labor line: workers × hours × rate, plus any overtime hours paid at
 * `rate × overtimeMultiplier`.
 */
export function laborLineCost({
  workerCount,
  hoursWorked,
  hourlyRate,
  overtimeHours = 0,
  overtimeMultiplier = 1.5,
}: {
  workerCount: number;
  hoursWorked: number;
  hourlyRate: number;
  overtimeHours?: number;
  overtimeMultiplier?: number;
}): number {
  const regular = workerCount * hoursWorked * hourlyRate;
  const overtime = workerCount * overtimeHours * hourlyRate * overtimeMultiplier;
  return round2(regular + overtime);
}

/** Sum of any set of line costs. */
export function sumLines(lines: { totalCost: number }[]): number {
  return round2(lines.reduce((total, line) => total + line.totalCost, 0));
}

/** The day's cost: materials plus labor. */
export function dayTotal(materialsTotal: number, laborTotal: number): number {
  return round2(materialsTotal + laborTotal);
}

/**
 * Albanian number formatting: "142.000" — period as the thousands separator,
 * comma for decimals. (Node's own "sq-AL" groups with a space, "142 000",
 * which isn't how the designs or the site write it — so we use a locale
 * that writes numbers the same way.)
 */
const numberFormat = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });
const decimalFormat = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });

export function formatNumber(value: number, { decimals = false } = {}): string {
  return (decimals ? decimalFormat : numberFormat).format(value);
}

/** Money in Lek: "142.000 L". */
export function formatLek(amount: number): string {
  return `${formatNumber(amount)} L`;
}

// ─── Budget vs time ─────────────────────────────────────────────────────────
//
// The rules behind the engineer's project page and dashboard
// (docs/BUILD-PLAN.md, Phase 2, "Rules the screens use"). A day "counts"
// once the technician has submitted it: submitted and approved days are
// spent money; drafts are still being written, rejected days are sent back.

/** The statuses whose totals count as money spent. */
export const SPENT_STATUSES = ["submitted", "approved"] as const;

/** A day that counts: its date (midnight UTC) and its total in Lek. */
export type CountedDay = { date: Date; total: number };

/** How many past days the pace looks at. */
export const PACE_WINDOW_DAYS = 30;

/** A day costing more than this × the month's average is flagged. */
export const ABOVE_AVERAGE_FACTOR = 1.3;

/** Money that runs out within this many days is a risk (Rrezik). */
export const DANGER_DAYS = 60;

export type BudgetStatus = "ok" | "warn" | "danger";

/** Share of a whole, between 0 and 1 (0 when the whole is 0). */
export function share(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return Math.min(Math.max(part / whole, 0), 1);
}

/** Whole-number percent for display: 0.537 → 54. */
export function percent(fraction: number): number {
  return Math.round(fraction * 100);
}

/** Time passed: days since the start ÷ days from start to end, 0–1. */
export function timePassed(start: Date, end: Date, today: Date): number {
  return share(daysBetween(start, today), daysBetween(start, end));
}

/**
 * Average cost of a working day: the counted days' total ÷ how many of them
 * there are. Days nobody submitted don't pull the average down — the average
 * is what a day of work costs. Null when there are no days to average.
 */
export function averagePerDay(days: CountedDay[]): number | null {
  if (days.length === 0) return null;
  return round2(sumLines(days.map((day) => ({ totalCost: day.total }))) / days.length);
}

/** The pace: average cost per working day over the last 30 days, today included. */
export function dailyPace(days: CountedDay[], today: Date): number | null {
  const from = addDays(today, -(PACE_WINDOW_DAYS - 1));
  return averagePerDay(days.filter((day) => day.date >= from && day.date <= today));
}

/**
 * When the money runs out: the remaining budget ÷ the pace, counted forward
 * from today in working days (Sundays are rest days, so they cost nothing).
 * Null when there's no pace yet — nothing to project from.
 */
export function runOutDate(remaining: number, pace: number | null, today: Date): Date | null {
  if (pace === null || pace <= 0) return null;
  if (remaining <= 0) return today;

  let workingDays = Math.ceil(remaining / pace);
  let day = today;
  // Twenty years is far past any project — stops a tiny pace from looping forever.
  for (let guard = 0; workingDays > 0 && guard < 7300; guard++) {
    day = addDays(day, 1);
    if (!isRestDay(day)) workingDays--;
  }
  return day;
}

/**
 * The project's label — proposed, to confirm with Moisi:
 * Në rregull if the money lasts until the end date; Kujdes if it runs out
 * before the end date; Rrezik if it runs out within the next 60 days.
 */
export function budgetStatus(runOut: Date | null, end: Date, today: Date): BudgetStatus {
  if (runOut === null || runOut >= end) return "ok";
  return daysBetween(today, runOut) <= DANGER_DAYS ? "danger" : "warn";
}

/** A day noticeably dearer than the month's average so far. */
export function isAboveAverage(total: number, monthAverage: number | null): boolean {
  return monthAverage !== null && total > monthAverage * ABOVE_AVERAGE_FACTOR;
}


/** Avoids floating-point drift accumulating across many added lines. */
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
