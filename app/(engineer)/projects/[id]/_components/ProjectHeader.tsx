import Link from "next/link";
import type { BudgetStatus } from "@/lib/cost";
import { formatLongDate } from "@/lib/dates";
import { labels } from "@/lib/labels";

const STATUS_STYLE: Record<BudgetStatus, string> = {
  ok: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
};

export function StatusChip({ status }: { status: BudgetStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold sm:text-[12.5px] ${STATUS_STYLE[status]}`}
    >
      {status === "ok" ? (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M20 6L9 17l-5-5" />
        </svg>
      ) : (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </svg>
      )}
      {labels.project.status[status]}
    </span>
  );
}

/**
 * Back to the dashboard, the project's name and status, and its four tabs.
 * Only Përmbledhje exists so far; the others arrive with their own branches.
 */
export function ProjectHeader({
  name,
  location,
  startDate,
  endDate,
  status,
  waiting,
}: {
  name: string;
  location: string;
  startDate: Date;
  endDate: Date;
  status: BudgetStatus;
  waiting: number;
}) {
  const tabs = labels.project.tabs;

  return (
    <div className="flex flex-col gap-2 border-b border-line bg-surface px-4 pt-3.5 sm:gap-2.5 sm:px-10 sm:pt-[18px]">
      <Link
        href="/dashboard"
        className="flex w-fit items-center gap-1 text-[13px] font-semibold text-steel sm:text-[13.5px]"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M15 18l-6-6 6-6" />
        </svg>
        {labels.project.back}
      </Link>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3 sm:justify-start">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{name}</h1>
          <StatusChip status={status} />
        </div>
        <p className="text-[12.5px] text-ink-muted sm:text-sm">
          {location} ·{" "}
          <span className="sm:hidden">
            {labels.project.deadlineSuffix} {formatLongDate(endDate)}
          </span>
          <span className="hidden sm:inline">
            {formatLongDate(startDate)} – {formatLongDate(endDate)}
          </span>
        </p>
      </div>

      <nav className="flex gap-5 overflow-x-auto pt-1 sm:gap-7">
        <span
          aria-current="page"
          className="border-b-2 border-accent pt-2.5 pb-[11px] text-sm font-semibold whitespace-nowrap text-accent sm:pb-3 sm:text-[14.5px]"
        >
          {tabs.overview}
        </span>
        {[
          { label: tabs.days, badge: waiting },
          { label: tabs.team, badge: 0 },
          { label: tabs.materials, badge: 0 },
        ].map((tab) => (
          <span
            key={tab.label}
            aria-disabled
            title={labels.project.soon}
            className="flex cursor-default items-center gap-1.5 border-b-2 border-transparent pt-2.5 pb-[11px] text-sm font-semibold whitespace-nowrap text-ink-muted/70 sm:pb-3 sm:text-[14.5px]"
          >
            {tab.label}
            {tab.badge > 0 && (
              <span className="min-w-5 rounded-full bg-steel-soft px-1.5 text-center text-xs text-steel">
                {tab.badge}
              </span>
            )}
          </span>
        ))}
      </nav>
    </div>
  );
}
