import { formatLek, formatNumber } from "@/lib/cost";
import { formatDayMonth, formatTime, formatWeekdayDate } from "@/lib/dates";
import { labels } from "@/lib/labels";
import type { ProjectDays } from "@/lib/project-days";
import { DayIcon } from "./DayIcon";
import { ReviewForm } from "./ReviewForm";

const t = labels.project.days;

type Day = NonNullable<ProjectDays["selected"]>;

const CHIP: Record<string, { style: string; icon: "approved" | "submitted" | "rejected" | "missing"; label: string }> = {
  approved: { style: "bg-good-soft text-good", icon: "approved", label: t.legend.approved },
  submitted: { style: "bg-steel-soft text-steel", icon: "submitted", label: t.legend.submitted },
  rejected: { style: "bg-danger-soft text-danger", icon: "rejected", label: t.legend.rejected },
  draft: { style: "bg-warn-soft text-warn", icon: "missing", label: t.legend.draft },
};

/** Who sent the day and when: "Agron Krasniqi · dërguar 18:42". */
function byline(day: Day): string {
  const parts = [day.technicianName];
  if (day.submittedAt) {
    const sameDay = formatDayMonth(day.submittedAt) === formatDayMonth(day.date);
    parts.push(
      `${t.sentAt} ${sameDay ? "" : `${formatDayMonth(day.submittedAt)} `}${formatTime(day.submittedAt)}`,
    );
  }
  if (day.status === "approved" && day.approvedAt) {
    parts.push(`${t.approvedAt} ${formatDayMonth(day.approvedAt)}`);
  }
  return parts.join(" · ");
}

/**
 * The day the engineer opened: its lines, its total, and — while it waits —
 * approve, or reject with a note for the technician.
 */
export function DayPanel({ day }: { day: Day | null }) {
  if (!day) {
    return (
      <aside id="dita" className="rounded-xl border border-line bg-surface px-5 py-6 text-sm text-ink-muted sm:rounded-[14px] lg:w-[420px] lg:shrink-0">
        {t.pickDay}
      </aside>
    );
  }

  const chip = CHIP[day.status] ?? CHIP.draft;
  const materialsTotal = day.materials.reduce((sum, line) => sum + line.totalCost, 0);
  const laborTotal = day.labor.reduce((sum, line) => sum + line.totalCost, 0);

  return (
    <aside
      id="dita"
      className="flex scroll-mt-4 flex-col overflow-hidden rounded-xl border border-line bg-surface sm:rounded-[14px] lg:w-[420px] lg:shrink-0 lg:self-start"
    >
      <div className="flex flex-col gap-3 px-4 py-4 sm:px-[22px] sm:py-[18px]">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex flex-col gap-[3px]">
            <h2 className="text-[17px] font-bold">{formatWeekdayDate(day.date)}</h2>
            <p className="text-[12.5px] text-ink-muted">{byline(day)}</p>
          </div>
          <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-semibold ${chip.style}`}>
            <DayIcon name={chip.icon} size={13} />
            {chip.label}
          </span>
        </div>

        {day.status === "draft" && (
          <p className="rounded-[10px] bg-warn-soft px-3 py-2.5 text-[13px] text-warn">{t.notSent}</p>
        )}

        <Lines
          title={labels.project.money.materials}
          total={materialsTotal}
          lines={day.materials.map((line) => ({
            id: line.id,
            name: line.name,
            detail: `${formatNumber(line.quantity, { decimals: true })} ${line.unit} × ${formatLek(line.unitCost)}`,
            total: line.totalCost,
          }))}
        />
        <Lines
          title={labels.project.money.labor}
          total={laborTotal}
          lines={day.labor.map((line) => ({
            id: line.id,
            name: line.roleName,
            detail: `${t.workers(line.workerCount)} · ${t.hours(formatNumber(line.hoursWorked, { decimals: true }))}`,
            total: line.totalCost,
          }))}
        />

        <div className="flex items-baseline justify-between border-t border-line pt-2.5">
          <span className="text-[15px] font-bold">{t.dayTotal}</span>
          <span className="text-[19px] font-bold tabular-nums">{formatLek(day.total)}</span>
        </div>

        {day.note && day.status !== "submitted" && (
          <div className="flex flex-col gap-1 rounded-[10px] bg-danger-soft px-3 py-2.5 text-[13px]">
            <span className="font-semibold text-danger">{t.rejectedNote}</span>
            <span>{day.note}</span>
            {day.status === "rejected" && <span className="text-ink-muted">{t.waitingTechnician}</span>}
          </div>
        )}
        {day.note && day.status === "submitted" && (
          <p className="text-[12.5px] text-ink-muted">
            {t.previousNote}: {day.note}
          </p>
        )}
      </div>

      {day.status === "submitted" && <ReviewForm dailyLogId={day.id} />}
    </aside>
  );
}

function Lines({
  title,
  total,
  lines,
}: {
  title: string;
  total: number;
  lines: { id: string; name: string; detail: string; total: number }[];
}) {
  return (
    <div className="flex flex-col gap-[7px]">
      <div className="flex justify-between text-xs font-semibold tracking-[0.03em] text-ink-muted uppercase">
        <span>{title}</span>
        <span>{formatLek(total)}</span>
      </div>
      {lines.length === 0 && <p className="text-[13px] text-ink-muted">{t.noLines}</p>}
      {lines.map((line) => (
        <div key={line.id} className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 flex-col gap-px">
            <span className="text-sm font-semibold">{line.name}</span>
            <span className="text-[12.5px] text-ink-muted">{line.detail}</span>
          </div>
          <span className="text-sm tabular-nums">{formatLek(line.total)}</span>
        </div>
      ))}
    </div>
  );
}
