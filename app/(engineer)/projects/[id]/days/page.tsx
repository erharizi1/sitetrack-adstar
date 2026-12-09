import Link from "next/link";
import { notFound } from "next/navigation";
import { canOpenProject, requireRole } from "@/lib/auth";
import { formatLongDate, parseDay, startOfMonth, todayInAlbania } from "@/lib/dates";
import { labels } from "@/lib/labels";
import { loadProjectDays, parseMonth } from "@/lib/project-days";
import { Calendar } from "./_components/Calendar";
import { DayPanel } from "./_components/DayPanel";

// Days change as the technician submits and the engineer decides.
export const dynamic = "force-dynamic";

const t = labels.project.days;

/**
 * The Ditët tab — docs/design/final-designs/engineer-dashboard/ProjectDays.dc.html.
 * ?month=2026-09 picks the month, ?day=2026-09-10 the day in the panel.
 */
export default async function ProjectDaysPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ month?: string; day?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const profile = await requireRole(["engineer", "owner"]);
  if (!canOpenProject(profile, id)) notFound();

  const today = todayInAlbania();
  const day = query.day && parseDay(query.day) ? query.day : null;
  // A day in the link wins over the month; otherwise this month.
  const month = day ? startOfMonth(parseDay(day)!) : (parseMonth(query.month) ?? startOfMonth(today));

  const data = await loadProjectDays(id, month, day, today);
  if (!data) notFound();

  const base = `/projects/${id}/days`;
  const hrefFor = ({ month, day }: { month: string; day?: string }) =>
    `${base}?month=${month}${day ? `&day=${day}#dita` : ""}`;

  return (
    <main className="flex flex-col gap-3 px-4 pt-4 pb-6 sm:gap-5 sm:px-10 sm:py-6 lg:flex-row lg:items-start">
      <div className="flex flex-col gap-3 lg:flex-1">
        <Calendar
          month={data.month}
          days={data.days}
          selectedKey={data.selectedKey}
          previous={data.previous}
          next={data.next}
          hrefFor={hrefFor}
        />
        {data.oldestWaiting && (
          <p className="px-1 text-[13px] text-ink-muted">
            {t.nothingWaiting} {t.oldestWaiting}{" "}
            <Link
              href={hrefFor({ month: data.oldestWaiting.slice(0, 7), day: data.oldestWaiting })}
              className="font-semibold text-steel"
            >
              {formatLongDate(parseDay(data.oldestWaiting)!)}
            </Link>
          </p>
        )}
      </div>
      <DayPanel day={data.selected} />
    </main>
  );
}
