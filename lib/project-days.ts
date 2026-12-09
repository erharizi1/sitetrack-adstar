import { prisma } from "@/lib/prisma";
import { SPENT_STATUSES, averagePerDay, isAboveAverage } from "@/lib/cost";
import { addDays, dayKey, isRestDay, startOfMonth } from "@/lib/dates";

/**
 * The Ditët tab: one month as a calendar, and the day the engineer opened.
 * Worked out on the server; the screen only lays it out.
 */

export type DayKind =
  | "approved"
  | "submitted"
  | "rejected"
  | "missing" // a past working day nobody submitted
  | "rest" // Sunday, nothing logged
  | "today" // today, not submitted yet
  | "future"
  | "outside"; // before the project started, or another month's day filling the grid

export type CalendarDay = {
  key: string; // YYYY-MM-DD
  day: number;
  kind: DayKind;
  total: number | null;
  aboveAverage: boolean;
  /** An important date on this day, e.g. "Inspektim zyrtar". */
  marker: string | null;
  /** Whether there's a log to open (a past draft counts — its lines can be read). */
  openable: boolean;
};

export type ProjectDays = NonNullable<Awaited<ReturnType<typeof loadProjectDays>>>;

/** "2026-09" → the 1st of that month; anything else → null. */
export function parseMonth(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return null;
  return new Date(`${value}-01T00:00:00Z`);
}

export function monthKey(month: Date): string {
  return dayKey(month).slice(0, 7);
}

function addMonths(month: Date, count: number): Date {
  return new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + count, 1));
}

export async function loadProjectDays(
  projectId: string,
  month: Date,
  selected: string | null,
  today: Date,
) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { startDate: true, endDate: true },
  });
  if (!project) return null;

  const monthEnd = addDays(addMonths(month, 1), -1);
  const [logs, dates, oldestWaiting] = await Promise.all([
    prisma.dailyLog.findMany({
      where: { projectId, logDate: { gte: month, lte: monthEnd } },
      select: { id: true, logDate: true, status: true, totalCost: true },
    }),
    prisma.projectDate.findMany({
      where: { projectId, date: { gte: month, lte: monthEnd } },
      orderBy: { date: "asc" },
      select: { date: true, title: true },
    }),
    prisma.dailyLog.findFirst({
      where: { projectId, status: "submitted" },
      orderBy: { logDate: "asc" },
      select: { logDate: true },
    }),
  ]);

  const byDay = new Map(logs.map((log) => [dayKey(log.logDate), log]));
  const markers = new Map<string, string>();
  for (const date of dates) {
    const key = dayKey(date.date);
    if (!markers.has(key)) markers.set(key, date.title);
  }

  // "Above average" compares with the month's average so far, as on Përmbledhje.
  const counted = logs.filter((log) =>
    (SPENT_STATUSES as readonly string[]).includes(log.status),
  );
  const monthAverage = averagePerDay(
    counted.map((log) => ({ date: log.logDate, total: Number(log.totalCost) })),
  );

  // Weeks run Monday to Sunday, as on an Albanian calendar.
  const gridStart = addDays(month, -((month.getUTCDay() + 6) % 7));
  const gridEnd = addDays(monthEnd, (7 - monthEnd.getUTCDay()) % 7);

  const days: CalendarDay[] = [];
  for (let date = gridStart; date <= gridEnd; date = addDays(date, 1)) {
    const key = dayKey(date);
    const log = byDay.get(key);
    const inMonth = date >= month && date <= monthEnd;
    const total = log ? Number(log.totalCost) : null;

    let kind: DayKind;
    if (!inMonth || date < project.startDate) kind = "outside";
    else if (log && (log.status === "approved" || log.status === "submitted" || log.status === "rejected")) {
      kind = log.status;
    } else if (date.getTime() === today.getTime()) kind = "today";
    else if (date > today) kind = "future";
    else if (isRestDay(date)) kind = "rest";
    else kind = "missing"; // includes a past draft the technician never sent

    const shown = kind === "approved" || kind === "submitted" || kind === "rejected";
    days.push({
      key,
      day: date.getUTCDate(),
      kind,
      total: shown ? total : null,
      aboveAverage: shown && total !== null && isAboveAverage(total, monthAverage),
      marker: inMonth ? (markers.get(key) ?? null) : null,
      openable: inMonth && log !== undefined,
    });
  }

  const waitingHere = days.filter((day) => day.kind === "submitted");
  // Open the asked-for day; otherwise the oldest day waiting this month.
  const selectedKey =
    selected && days.some((day) => day.key === selected && day.openable)
      ? selected
      : (waitingHere[0]?.key ?? null);

  return {
    month,
    previous: month > startOfMonth(project.startDate) ? monthKey(addMonths(month, -1)) : null,
    next: addMonths(month, 1) <= startOfMonth(project.endDate) ? monthKey(addMonths(month, 1)) : null,
    days,
    selectedKey,
    selected: selectedKey ? await loadDay(byDay.get(selectedKey)!.id) : null,
    // When nothing waits in this month, point at the oldest day that does.
    oldestWaiting:
      waitingHere.length === 0 && oldestWaiting ? dayKey(oldestWaiting.logDate) : null,
  };
}

/** One day with its lines, for the panel beside the calendar. */
async function loadDay(dailyLogId: string) {
  const log = await prisma.dailyLog.findUniqueOrThrow({
    where: { id: dailyLogId },
    include: {
      materials: { orderBy: { createdAt: "asc" } },
      labor: { orderBy: { createdAt: "asc" } },
    },
  });
  return {
    id: log.id,
    date: log.logDate,
    status: log.status,
    technicianName: log.technicianName,
    submittedAt: log.submittedAt,
    approvedAt: log.approvedAt,
    note: log.managerNotes,
    total: Number(log.totalCost),
    materials: log.materials.map((line) => ({
      id: line.id,
      name: line.name,
      quantity: Number(line.quantity),
      unit: line.unit,
      unitCost: Number(line.unitCost),
      totalCost: Number(line.totalCost),
    })),
    labor: log.labor.map((line) => ({
      id: line.id,
      roleName: line.roleName,
      workerCount: line.workerCount,
      hoursWorked: Number(line.hoursWorked),
      totalCost: Number(line.totalCost),
    })),
  };
}
