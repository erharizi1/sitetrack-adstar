import { prisma } from "@/lib/prisma";
import {
  SPENT_STATUSES,
  averagePerDay,
  budgetStatus,
  dailyPace,
  isAboveAverage,
  runOutDate,
  share,
  timePassed,
  type BudgetStatus,
  type CountedDay,
} from "@/lib/cost";
import { addDays, daysBetween, dayKey, isRestDay, startOfMonth } from "@/lib/dates";

/**
 * Everything the project page's Përmbledhje tab shows, worked out on the
 * server from the database. The screen only lays it out.
 */

export type PhaseState = "done" | "current" | "upcoming";

export type ChartDay =
  | { day: number; kind: "logged"; total: number; aboveAverage: boolean }
  | { day: number; kind: "missing" | "rest" | "open" };

export type ProjectOverview = NonNullable<Awaited<ReturnType<typeof loadProjectOverview>>>;

const TOP_ITEMS = 5;
const UPCOMING_DATES = 3;

/** The days that count as spent and what they say about the budget. */
async function loadBudget(
  project: { id: string; totalBudget: unknown; endDate: Date },
  today: Date,
) {
  const logs = await prisma.dailyLog.findMany({
    where: { projectId: project.id, status: { in: [...SPENT_STATUSES] } },
    select: { logDate: true, totalCost: true },
    orderBy: { logDate: "asc" },
  });
  const days: CountedDay[] = logs.map((log) => ({
    date: log.logDate,
    total: Number(log.totalCost),
  }));
  const budget = Number(project.totalBudget);
  const spent = days.reduce((sum, day) => sum + day.total, 0);
  const remaining = budget - spent;
  const pace = dailyPace(days, today);
  const runOut = runOutDate(remaining, pace, today);
  const status: BudgetStatus = budgetStatus(runOut, project.endDate, today);
  return { days, budget, spent, remaining, pace, runOut, status };
}

/** Days the technician submitted that wait for the engineer. */
export function countWaiting(projectId: string) {
  return prisma.dailyLog.count({ where: { projectId, status: "submitted" } });
}

/** What every tab's header shows: name, dates, status label, days waiting. */
export async function loadProjectHeader(projectId: string, today: Date) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, name: true, location: true, startDate: true, endDate: true, totalBudget: true },
  });
  if (!project) return null;
  const [{ status }, waiting] = await Promise.all([loadBudget(project, today), countWaiting(projectId)]);
  const { id, name, location, startDate, endDate } = project;
  return { id, name, location, startDate, endDate, status, waiting };
}

export async function loadProjectOverview(projectId: string, today: Date) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      phases: { orderBy: { startDate: "asc" } },
      dates: { where: { date: { gte: today } }, orderBy: { date: "asc" }, take: UPCOMING_DATES },
      members: {
        where: { profile: { role: "engineer", status: { not: "deactivated" } } },
        include: { profile: { select: { name: true } } },
      },
    },
  });
  if (!project) return null;

  const counted = { projectId, status: { in: [...SPENT_STATUSES] } };
  const [{ days, budget, spent, remaining, pace, runOut, status }, materialItems, laborItems] = await Promise.all([
    loadBudget(project, today),
    prisma.logMaterial.groupBy({
      by: ["name"],
      where: { dailyLog: counted },
      _sum: { totalCost: true },
    }),
    prisma.logLabor.groupBy({
      by: ["roleName"],
      where: { dailyLog: counted },
      _sum: { totalCost: true },
    }),
  ]);

  // ── This month, day by day ──
  const monthStart = startOfMonth(today);
  const monthDays = days.filter((day) => day.date >= monthStart && day.date <= today);
  const monthAverage = averagePerDay(monthDays);
  const totalsByDay = new Map(monthDays.map((day) => [dayKey(day.date), day.total]));
  const chart: ChartDay[] = [];
  for (let day = monthStart; day <= today; day = addDays(day, 1)) {
    const total = totalsByDay.get(dayKey(day));
    const n = day.getUTCDate();
    if (total !== undefined) {
      chart.push({ day: n, kind: "logged", total, aboveAverage: isAboveAverage(total, monthAverage) });
    } else if (isRestDay(day)) {
      chart.push({ day: n, kind: "rest" });
    } else if (day < today && day >= project.startDate) {
      // A past working day nobody submitted. Today isn't missing yet.
      chart.push({ day: n, kind: "missing" });
    } else {
      chart.push({ day: n, kind: "open" });
    }
  }

  // ── Where the money goes ──
  const materialsTotal = sumOf(materialItems);
  const laborTotal = sumOf(laborItems);
  const items = [
    ...materialItems.map((item) => ({
      name: item.name,
      kind: "material" as const,
      total: Number(item._sum.totalCost ?? 0),
    })),
    ...laborItems.map((item) => ({
      name: item.roleName,
      kind: "labor" as const,
      total: Number(item._sum.totalCost ?? 0),
    })),
  ]
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, TOP_ITEMS);

  // ── Schedule ──
  const phases = project.phases.map((phase) => {
    const state: PhaseState =
      phase.endDate < today ? "done" : phase.startDate <= today ? "current" : "upcoming";
    return {
      id: phase.id,
      name: phase.name,
      startDate: phase.startDate,
      endDate: phase.endDate,
      state,
      // How far along the current phase is, by time.
      progress: state === "current" ? timePassed(phase.startDate, phase.endDate, today) : state === "done" ? 1 : 0,
    };
  });

  // Upcoming: the dates the engineer marked, plus the end of each phase still ahead.
  const upcoming = [
    ...project.dates.map((date) => ({
      date: date.date,
      title: date.title,
      kind: date.kind,
      phaseEnd: false,
    })),
    ...phases
      .filter((phase) => phase.endDate >= today)
      .map((phase) => ({ date: phase.endDate, title: phase.name, kind: "phase", phaseEnd: true })),
  ]
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .slice(0, UPCOMING_DATES)
    .map((date) => ({ ...date, inDays: daysBetween(today, date.date) }));

  return {
    project: {
      id: project.id,
      name: project.name,
      location: project.location,
      startDate: project.startDate,
      endDate: project.endDate,
      description: project.description,
      workType: project.workType,
      buildingUse: project.buildingUse,
      client: project.client,
      areaM2: project.areaM2 === null ? null : Number(project.areaM2),
      permitDate: project.permitDate,
      leads: project.members.map((member) => member.profile.name),
    },
    status,
    money: {
      budget,
      spent,
      remaining,
      spentShare: share(spent, budget),
      timeShare: timePassed(project.startDate, project.endDate, today),
      pace,
      runOut,
      monthAverage,
      monthWorkingDays: monthDays.length,
    },
    chart,
    split: { materials: materialsTotal, labor: laborTotal },
    items,
    phases,
    upcoming,
  };
}

function sumOf(groups: { _sum: { totalCost: unknown } }[]): number {
  return groups.reduce((sum, group) => sum + Number(group._sum.totalCost ?? 0), 0);
}
