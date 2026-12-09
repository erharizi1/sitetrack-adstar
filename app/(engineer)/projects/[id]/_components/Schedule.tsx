import { daysBetween, formatDayMonth, formatLongDate, formatMonthShort, formatMonthSpan } from "@/lib/dates";
import { labels } from "@/lib/labels";
import type { ProjectOverview } from "@/lib/project-overview";

const t = labels.project;

type Phase = ProjectOverview["phases"][number];
type Upcoming = ProjectOverview["upcoming"][number];

function upcomingNote(date: Upcoming): string {
  const when = t.dates.inDays(date.inDays);
  return date.phaseEnd ? `${t.dates.phaseEnd} · ${when}` : when;
}

/** "Datat në vijim" — desktop only; on phone the next one sits in the schedule card. */
export function UpcomingDates({ dates }: { dates: Upcoming[] }) {
  return (
    <section className="hidden w-[420px] shrink-0 flex-col gap-3 rounded-[14px] border border-line bg-surface px-[22px] py-[18px] lg:flex">
      <h2 className="text-base font-bold">{t.dates.title}</h2>
      {dates.length === 0 && <p className="text-sm text-ink-muted">{t.dates.none}</p>}
      {dates.map((date) => (
        <div key={`${date.title}-${date.date.toISOString()}`} className="flex items-center gap-3">
          <div className="flex w-[52px] shrink-0 flex-col items-center gap-0.5 rounded-[10px] bg-bg py-1.5">
            <span className="text-[17px] leading-none font-bold">{date.date.getUTCDate()}</span>
            <span className="text-[11.5px] text-ink-muted">{formatMonthShort(date.date)}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold">{date.title}</span>
            <span className="text-[12.5px] text-ink-muted">{upcomingNote(date)}</span>
          </div>
        </div>
      ))}
    </section>
  );
}

function PhaseIcon({ state, size }: { state: Phase["state"]; size: number }) {
  if (state === "done") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" className="text-good" aria-hidden>
        <path d="M20 6L9 17l-5-5" />
      </svg>
    );
  }
  if (state === "current") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-steel" aria-hidden>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    );
  }
  return null;
}

function phaseName(phase: Phase): string {
  return phase.state === "current" ? `${phase.name} · ${t.schedule.inProgress}` : phase.name;
}

/** "Grafiku i punimeve" — the phases over the project's time, with a line for today. */
export function Schedule({
  phases,
  upcoming,
  startDate,
  endDate,
  today,
}: {
  phases: Phase[];
  upcoming: Upcoming[];
  startDate: Date;
  endDate: Date;
  today: Date;
}) {
  const next = upcoming[0];

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 sm:rounded-[14px] sm:px-6 sm:py-[18px]">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[15px] font-bold sm:text-base">{t.schedule.title}</h2>
        <p className="hidden text-[13px] text-ink-muted lg:block">
          {t.schedule.subtitle} · {formatLongDate(startDate)} – {t.schedule.handover} {formatLongDate(endDate)}
        </p>
      </div>

      {phases.length === 0 ? (
        <p className="text-sm text-ink-muted">{t.schedule.none}</p>
      ) : (
        <>
          <Timeline phases={phases} startDate={startDate} endDate={endDate} today={today} />
          <PhaseList phases={phases} />
        </>
      )}

      {next && (
        <div className="flex items-center gap-2 rounded-[10px] bg-bg px-3 py-2.5 text-[12.5px] lg:hidden">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
            <path d="M4 22v-7" />
          </svg>
          <span>
            {t.dates.next}: <strong>{formatDayMonth(next.date)}</strong> — {next.title}
            {next.phaseEnd && ` (${t.dates.phaseEnd})`}
          </span>
        </div>
      )}
    </section>
  );
}

/** Desktop: one bar, a segment per phase, and today as a vertical line. */
function Timeline({
  phases,
  startDate,
  endDate,
  today,
}: {
  phases: Phase[];
  startDate: Date;
  endDate: Date;
  today: Date;
}) {
  // The bar spans the whole project, or the phases if they reach further.
  const from = phases[0].startDate < startDate ? phases[0].startDate : startDate;
  const lastEnd = phases[phases.length - 1].endDate;
  const to = lastEnd > endDate ? lastEnd : endDate;
  const span = Math.max(daysBetween(from, to), 1);
  const widths = phases.map((phase) => (Math.max(daysBetween(phase.startDate, phase.endDate), 1) / span) * 100);
  const todayAt = Math.min(Math.max((daysBetween(from, today) / span) * 100, 0), 100);

  return (
    <div className="hidden flex-col gap-3 lg:flex">
      <div className="relative pt-6">
        <div className="flex h-3.5 gap-0.5 overflow-hidden rounded">
          {phases.map((phase, index) => (
            <div
              key={phase.id}
              style={{ width: `${widths[index]}%` }}
              className={phase.state === "done" ? "bg-accent" : phase.state === "current" ? "bg-accent-soft" : "bg-line"}
            >
              {phase.state === "current" && (
                <div style={{ width: `${phase.progress * 100}%` }} className="h-full bg-accent" />
              )}
            </div>
          ))}
        </div>
        <div style={{ left: `${todayAt}%` }} className="absolute top-0 -bottom-1.5 w-0.5 rounded-sm bg-ink" />
        <div
          style={{ left: `${todayAt}%` }}
          className={`absolute top-0 text-xs font-bold whitespace-nowrap ${todayAt > 80 ? "-translate-x-full pr-2" : "pl-2"}`}
        >
          {t.schedule.today} · {formatDayMonth(today)}
        </div>
      </div>
      <div className="flex gap-0.5">
        {phases.map((phase, index) => (
          <div key={phase.id} style={{ width: `${widths[index]}%` }} className="flex min-w-0 flex-col gap-0.5 pr-2">
            <span className="flex items-center gap-1.5 text-[13.5px] font-semibold">
              <PhaseIcon state={phase.state} size={13} />
              <span className="truncate">{phaseName(phase)}</span>
            </span>
            <span className="truncate text-[12.5px] text-ink-muted">
              {formatMonthSpan(phase.startDate, phase.endDate)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Phone: the phases as a list, the current one with its progress. */
function PhaseList({ phases }: { phases: Phase[] }) {
  return (
    <ol className="flex flex-col gap-3 lg:hidden">
      {phases.map((phase) => (
        <li key={phase.id} className="flex items-start gap-3">
          <div
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
              phase.state === "done"
                ? "bg-good-soft"
                : phase.state === "current"
                  ? "bg-steel-soft"
                  : "border-2 border-line"
            }`}
          >
            <PhaseIcon state={phase.state} size={13} />
          </div>
          <div className="flex min-h-6 flex-1 flex-col justify-center gap-1.5">
            <div className="flex justify-between gap-2 text-[13.5px]">
              <span className="font-semibold">{phaseName(phase)}</span>
              <span className="shrink-0 text-ink-muted">{formatMonthSpan(phase.startDate, phase.endDate)}</span>
            </div>
            {phase.state === "current" && (
              <div className="h-1.5 rounded-full bg-accent-soft">
                <div style={{ width: `${phase.progress * 100}%` }} className="h-full rounded-full bg-accent" />
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
