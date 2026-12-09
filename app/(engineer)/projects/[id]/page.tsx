import { notFound } from "next/navigation";
import { canOpenProject, requireRole } from "@/lib/auth";
import { formatLongDate, todayInAlbania } from "@/lib/dates";
import { loadProjectOverview } from "@/lib/project-overview";
import { AboutCard } from "./_components/AboutCard";
import { BudgetAndTime, DailyCostChart, MoneyBreakdown, MoneyCards } from "./_components/Money";
import { ProjectHeader } from "./_components/ProjectHeader";
import { Schedule, UpcomingDates } from "./_components/Schedule";

// Totals change whenever the technician submits a day — never serve a cached copy.
export const dynamic = "force-dynamic";

/**
 * A project's page, Përmbledhje tab —
 * docs/design/final-designs/engineer-dashboard/ProjectOverview(.Phone).dc.html.
 * Engineers on the project and the owner may open it.
 */
export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const profile = await requireRole(["engineer", "owner"]);
  // Someone else's project looks the same as one that doesn't exist.
  if (!canOpenProject(profile, id)) notFound();

  const today = todayInAlbania();
  const overview = await loadProjectOverview(id, today);
  if (!overview) notFound();

  const { project, money } = overview;

  return (
    <>
      <ProjectHeader
        name={project.name}
        location={project.location}
        startDate={project.startDate}
        endDate={project.endDate}
        status={overview.status}
        waiting={overview.waiting}
      />

      <main className="flex flex-col gap-3 px-4 pt-4 pb-6 sm:gap-5 sm:px-10 sm:py-6">
        <div className="flex flex-col gap-3 sm:gap-5 lg:flex-row lg:items-stretch">
          <AboutCard
            about={{
              ...project,
              permitLabel: project.permitDate ? formatLongDate(project.permitDate) : null,
            }}
            canEdit={profile.role === "engineer"}
          />
          <UpcomingDates dates={overview.upcoming} />
        </div>

        <Schedule
          phases={overview.phases}
          upcoming={overview.upcoming}
          startDate={project.startDate}
          endDate={project.endDate}
          today={today}
        />

        <MoneyCards money={money} endDate={project.endDate} today={today} />

        <div className="flex flex-col gap-3 sm:gap-5 lg:flex-row lg:items-start">
          <div className="flex flex-1 flex-col gap-3 sm:gap-5">
            <BudgetAndTime money={money} status={overview.status} endDate={project.endDate} />
            <DailyCostChart chart={overview.chart} average={money.monthAverage} today={today} />
          </div>
          <MoneyBreakdown split={overview.split} items={overview.items} />
        </div>
      </main>
    </>
  );
}
