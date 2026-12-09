import { prisma } from "@/lib/prisma";
import { sumLines } from "@/lib/cost";
import { requireRole } from "@/lib/auth";
import { dayKey, formatDayMonth, formatLongDate, parseDay, todayInAlbania } from "@/lib/dates";
import { labels } from "@/lib/labels";
import { signOut } from "@/actions/auth";
import { DailyLogScreen } from "./_components/DailyLogScreen";

// The day's log changes as the technician works — never serve a cached copy.
export const dynamic = "force-dynamic";

/**
 * Today's log — or, with ?day=YYYY-MM-DD, a day the engineer sent back, so
 * the technician can fix it and send it again.
 */
export default async function TechnicianPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  const { day } = await searchParams;
  const profile = await requireRole(["technician"]);

  // One project per technician in the pilot, so there's nothing to pick —
  // see docs/decisions/log.md.
  const projectId = profile.memberships[0]?.projectId;
  const project = projectId
    ? await prisma.project.findUnique({
        where: { id: projectId },
        include: {
          materials: { orderBy: { name: "asc" } },
          laborRoles: { orderBy: { name: "asc" } },
        },
      })
    : null;

  if (!project) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-sm text-ink-muted">{labels.technician.noProject}</p>
        <form action={signOut}>
          <button type="submit" className="min-h-11 text-sm font-semibold text-steel">
            {labels.common.logout}
          </button>
        </form>
      </main>
    );
  }

  const today = todayInAlbania();
  // Days the engineer rejected, oldest first — they need fixing.
  const rejected = await prisma.dailyLog.findMany({
    where: { projectId: project.id, status: "rejected" },
    orderBy: { logDate: "asc" },
    select: { logDate: true },
  });
  const asked = day ? parseDay(day) : null;
  // Only a rejected day can be opened besides today.
  const logDate =
    asked && rejected.some((r) => dayKey(r.logDate) === dayKey(asked)) ? asked : today;
  const isToday = dayKey(logDate) === dayKey(today);

  const log = await prisma.dailyLog.findUnique({
    where: { projectId_logDate: { projectId: project.id, logDate } },
    include: {
      materials: { orderBy: { createdAt: "asc" } },
      labor: { orderBy: { createdAt: "asc" } },
    },
  });

  const materialLines = (log?.materials ?? []).map((line) => ({
    id: line.id,
    name: line.name,
    quantity: Number(line.quantity),
    unit: line.unit,
    unitCost: Number(line.unitCost),
    totalCost: Number(line.totalCost),
  }));

  const laborLines = (log?.labor ?? []).map((line) => ({
    id: line.id,
    roleName: line.roleName,
    workerCount: line.workerCount,
    hoursWorked: Number(line.hoursWorked),
    hourlyRate: Number(line.hourlyRate),
    totalCost: Number(line.totalCost),
  }));

  return (
    <DailyLogScreen
      projectId={project.id}
      projectName={project.name}
      dateLabel={formatLongDate(logDate)}
      logDate={dayKey(logDate)}
      isToday={isToday}
      rejectionNote={log?.status === "rejected" ? (log.managerNotes ?? "") : null}
      otherRejected={rejected
        .filter((r) => dayKey(r.logDate) !== dayKey(logDate))
        .map((r) => ({ key: dayKey(r.logDate), label: formatDayMonth(r.logDate) }))}
      dailyLogId={log?.id ?? null}
      status={log?.status ?? "draft"}
      materialPresets={project.materials.map((m) => ({
        id: m.id,
        name: m.name,
        defaultUnit: m.defaultUnit,
        defaultCost: Number(m.defaultCost),
      }))}
      laborPresets={project.laborRoles.map((r) => ({
        id: r.id,
        name: r.name,
        baseHourlyRate: Number(r.baseHourlyRate),
      }))}
      materialLines={materialLines}
      laborLines={laborLines}
      materialsTotal={sumLines(materialLines)}
      laborTotal={sumLines(laborLines)}
    />
  );
}
