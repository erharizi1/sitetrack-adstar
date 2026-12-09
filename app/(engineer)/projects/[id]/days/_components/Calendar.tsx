import Link from "next/link";
import { formatLek } from "@/lib/cost";
import { formatMonthYear } from "@/lib/dates";
import { labels } from "@/lib/labels";
import { monthKey, type CalendarDay, type DayKind } from "@/lib/project-days";
import { DayIcon } from "./DayIcon";

const t = labels.project.days;

const CELL: Record<DayKind, string> = {
  approved: "bg-good-soft",
  submitted: "bg-steel-soft",
  rejected: "bg-danger-soft",
  missing: "bg-warn-soft",
  rest: "border border-line",
  today: "border-2 border-accent bg-surface",
  future: "border border-line",
  outside: "",
};

/**
 * The month as a calendar — ProjectDays.dc.html. Days with a log open in the
 * panel. On phone (no design yet) each cell keeps only its number and mark.
 */
export function Calendar({
  month,
  days,
  selectedKey,
  previous,
  next,
  hrefFor,
}: {
  month: Date;
  days: CalendarDay[];
  selectedKey: string | null;
  previous: string | null;
  next: string | null;
  hrefFor: (params: { month: string; day?: string }) => string;
}) {
  const monthParam = monthKey(month);

  return (
    <section className="flex flex-col gap-3 self-start rounded-xl border border-line bg-surface px-3 py-3.5 sm:rounded-[14px] sm:px-5 sm:py-[18px] lg:flex-1">
      <div className="flex items-center justify-between px-1 sm:px-0">
        <h2 className="text-[15px] font-bold sm:text-base">{formatMonthYear(month)}</h2>
        <div className="flex gap-1.5">
          <MonthLink href={previous ? hrefFor({ month: previous }) : null} label={t.previous} direction="previous" />
          <MonthLink href={next ? hrefFor({ month: next }) : null} label={t.next} direction="next" />
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-[11px] font-semibold tracking-[0.03em] text-ink-muted uppercase sm:gap-2 sm:text-xs">
        {t.weekdays.map((weekday) => (
          <div key={weekday} className="text-center sm:pl-2.5 sm:text-left">
            {weekday}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {days.map((day) => (
          <Cell
            key={day.key}
            day={day}
            selected={day.key === selectedKey}
            href={day.openable ? hrefFor({ month: monthParam, day: day.key }) : null}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-1 pt-0.5 text-xs text-ink-muted sm:px-0 sm:text-[12.5px]">
        {(["approved", "submitted", "rejected", "missing", "aboveAverage", "marker"] as const).map((name) => (
          <span key={name} className="flex items-center gap-1.5">
            <DayIcon name={name} size={14} />
            {t.legend[name]}
          </span>
        ))}
      </div>
    </section>
  );
}

function Cell({ day, selected, href }: { day: CalendarDay; selected: boolean; href: string | null }) {
  const mark =
    day.kind === "approved" || day.kind === "submitted" || day.kind === "rejected" || day.kind === "missing"
      ? day.kind
      : null;
  const number =
    day.kind === "outside" ? "text-[#d1d5db]" : day.kind === "today" ? "font-bold text-accent" : day.kind === "rest" || day.kind === "future" ? "text-ink-muted" : "";

  const body = (
    <>
      <div className="flex items-center justify-between gap-1">
        <span className={`text-[13px] font-semibold ${number}`}>{day.day}</span>
        <span className="flex items-center gap-0.5">
          {day.marker && day.kind !== "future" && day.kind !== "outside" && <DayIcon name="marker" size={12} />}
          {mark && <DayIcon name={mark} />}
        </span>
      </div>
      <div className="hidden min-w-0 sm:block">
        {day.total !== null ? (
          <span className="flex items-center gap-1 text-[12.5px] font-semibold tabular-nums">
            <span className="truncate">{formatLek(day.total)}</span>
            {day.aboveAverage && <DayIcon name="aboveAverage" size={13} />}
          </span>
        ) : day.kind === "missing" ? (
          <span className="text-[12.5px] font-semibold text-warn">{t.missing}</span>
        ) : day.kind === "rest" ? (
          <span className="text-xs text-time">{t.rest}</span>
        ) : day.kind === "today" ? (
          <span title={t.today} className="block truncate text-[11.5px] font-semibold text-accent">
            {t.today}
          </span>
        ) : day.marker && day.kind !== "outside" ? (
          <span className="flex items-center gap-1 text-xs font-semibold">
            <DayIcon name="marker" size={13} />
            <span className="truncate">{day.marker}</span>
          </span>
        ) : null}
      </div>
      {/* Phone: no room for words — just a dot for an important date or a dear day. */}
      <div className="flex justify-center gap-1 sm:hidden">
        {day.aboveAverage && <DayIcon name="aboveAverage" size={11} />}
        {day.marker && day.kind === "future" && <DayIcon name="marker" size={11} />}
      </div>
    </>
  );

  const style = `flex h-14 min-w-0 flex-col justify-between rounded-lg px-1.5 py-1.5 sm:h-[72px] sm:rounded-[10px] sm:px-2.5 sm:py-2 ${CELL[day.kind]} ${
    selected ? "ring-2 ring-ink" : ""
  }`;

  return href ? (
    <Link href={href} scroll={false} aria-current={selected ? "date" : undefined} className={`${style} hover:brightness-[0.97]`}>
      {body}
    </Link>
  ) : (
    <div className={style}>{body}</div>
  );
}

function MonthLink({ href, label, direction }: { href: string | null; label: string; direction: "previous" | "next" }) {
  const icon = (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={direction === "previous" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"} />
    </svg>
  );
  const style = "flex h-11 w-11 items-center justify-center rounded-[10px] border border-line text-ink-muted sm:h-9 sm:w-9";
  return href ? (
    <Link href={href} aria-label={label} scroll={false} className={style}>
      {icon}
    </Link>
  ) : (
    <span aria-disabled aria-label={label} className={`${style} opacity-40`}>
      {icon}
    </span>
  );
}
