import { formatLek, formatNumber, percent, share, type BudgetStatus } from "@/lib/cost";
import { daysBetween, formatLongDate, formatMonth, formatMonthYear } from "@/lib/dates";
import { labels } from "@/lib/labels";
import type { ChartDay, ProjectOverview } from "@/lib/project-overview";

const t = labels.project.money;

type Money = ProjectOverview["money"];

const card = "rounded-xl border border-line bg-surface sm:rounded-[14px]";

/** Budget · Spent · Left · Average per day. */
export function MoneyCards({ money, endDate, today }: { money: Money; endDate: Date; today: Date }) {
  const cards = [
    { label: t.budget, value: formatLek(money.budget), note: `${labels.project.deadlineSuffix} ${formatLongDate(endDate)}` },
    { label: t.spent, value: formatLek(money.spent), note: `${percent(money.spentShare)}% ${t.ofBudget}` },
    {
      label: t.left,
      value: formatLek(money.remaining),
      note: `${percent(share(Math.max(money.remaining, 0), money.budget))}% ${t.ofBudget}`,
      over: money.remaining < 0,
    },
    {
      label: t.average,
      value: money.monthAverage === null ? "—" : formatLek(money.monthAverage),
      note:
        money.monthWorkingDays === 0
          ? `${formatMonth(today)} · ${t.noDays}`
          : `${formatMonth(today)} · ${t.workingDays(money.monthWorkingDays)}`,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-5">
      {cards.map((item) => (
        <div key={item.label} className={`${card} flex flex-col gap-1 px-3.5 py-3 lg:gap-1.5 lg:px-[18px] lg:py-4`}>
          <div className="text-[12.5px] text-ink-muted lg:text-[13px]">{item.label}</div>
          <div className={`text-[17px] font-bold tabular-nums lg:text-[22px] ${item.over ? "text-danger" : ""}`}>
            {item.value}
          </div>
          <div className="hidden text-[12.5px] text-ink-muted lg:block">{item.note}</div>
        </div>
      ))}
    </div>
  );
}

const BAR: Record<BudgetStatus, { track: string; fill: string }> = {
  ok: { track: "bg-good-soft", fill: "bg-good" },
  warn: { track: "bg-warn-soft", fill: "bg-warn-bar" },
  danger: { track: "bg-danger-soft", fill: "bg-danger" },
};

/** "Buxheti dhe koha" — money spent next to time passed, and when the money runs out. */
export function BudgetAndTime({ money, status, endDate }: { money: Money; status: BudgetStatus; endDate: Date }) {
  const bar = BAR[status];

  return (
    <section className={`${card} flex flex-col gap-3 px-4 py-3.5 sm:gap-3.5 sm:px-6 sm:py-[18px]`}>
      <h2 className="text-[15px] font-bold sm:text-base">{t.budgetAndTime}</h2>
      <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2 sm:gap-7">
        <Progress label={t.budgetSpent} value={money.spentShare} track={bar.track} fill={bar.fill} />
        <Progress label={t.timePassed} value={money.timeShare} track="bg-line" fill="bg-time" />
      </div>
      <div className="flex gap-2 rounded-[10px] bg-bg px-3 py-2.5 text-[12.5px] leading-[1.45] sm:text-[13.5px]">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-px shrink-0 text-ink-muted" aria-hidden>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
        <RunOut money={money} endDate={endDate} />
      </div>
    </section>
  );
}

function RunOut({ money, endDate }: { money: Money; endDate: Date }) {
  if (money.runOut === null) return <span>{t.noPace}</span>;
  if (money.runOut >= endDate) {
    return (
      <span>
        {t.paceLead} {t.lasts}
      </span>
    );
  }
  const days = daysBetween(money.runOut, endDate);
  const gap = days >= 45 ? t.gapMonths(Math.round(days / 30.4)) : t.gapDays(days);
  return (
    <span>
      {t.paceLead} {t.runsOut} <strong>{formatLongDate(money.runOut)}</strong> — {t.beforeDeadline(gap)}
    </span>
  );
}

function Progress({ label, value, track, fill }: { label: string; value: number; track: string; fill: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-[12.5px] sm:text-[13px]">
        <span className="text-ink-muted">{label}</span>
        <span className="font-bold">{percent(value)}%</span>
      </div>
      <div className={`h-2 rounded-full ${track}`}>
        <div style={{ width: `${value * 100}%` }} className={`h-full rounded-full ${fill}`} />
      </div>
    </div>
  );
}

const CHART_HEIGHT = 130;

/** The smallest "round" axis top (1, 2 or 5 × 10ⁿ steps, four of them) above the tallest bar. */
function axis(max: number): { top: number; step: number } {
  if (max <= 0) return { top: 100_000, step: 25_000 };
  const rough = max / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough)!;
  return { top: step * 4, step };
}

/**
 * "Kosto e çdo dite" — this month so far, one bar per submitted day, the
 * month's average as a line. Desktop and tablet only, as in the design.
 */
export function DailyCostChart({ chart, average, today }: { chart: ChartDay[]; average: number | null; today: Date }) {
  const totals = chart.flatMap((day) => (day.kind === "logged" ? [day.total] : []));
  const { top, step } = axis(Math.max(...totals, average ?? 0, 0));
  const y = (value: number) => (value / top) * CHART_HEIGHT;
  // Few days → room for words; a full month → compact marks.
  const roomy = chart.length <= 12;

  return (
    <section className={`${card} hidden flex-col gap-3 px-6 py-[18px] sm:flex`}>
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-bold">{t.perDay}</h2>
        <p className="text-[13px] text-ink-muted">{formatMonthYear(today)}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex">
          <div className="relative w-16" style={{ height: CHART_HEIGHT }}>
            {[0, 1, 2, 3, 4].map((tick) => (
              <span
                key={tick}
                style={{ bottom: y(tick * step) - 7 }}
                className="absolute right-2.5 text-[11.5px] text-ink-muted tabular-nums"
              >
                {formatNumber(tick * step)}
              </span>
            ))}
          </div>
          <div className="relative flex-1 border-b border-[#d1d5db]" style={{ height: CHART_HEIGHT }}>
            {[1, 2, 3, 4].map((tick) => (
              <div key={tick} style={{ bottom: y(tick * step) - 1 }} className="absolute inset-x-0 h-px bg-line" />
            ))}
            {average !== null && (
              <>
                <div style={{ bottom: y(average) }} className="absolute inset-x-0 z-10 h-px bg-ink-muted" />
                <div
                  style={{ bottom: y(average) + 4 }}
                  className="absolute left-1.5 z-10 bg-surface px-1 text-[11.5px] text-ink-muted"
                >
                  {t.averageLine} {formatLek(average)}
                </div>
              </>
            )}
            <div className="absolute inset-0 flex items-end">
              {chart.map((day) => (
                <div key={day.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  {day.kind === "logged" && (
                    <>
                      {day.aboveAverage && (
                        <span
                          title={formatLek(day.total)}
                          className="flex items-center gap-0.5 text-xs font-semibold whitespace-nowrap text-warn"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <path d="M22 7l-8.5 8.5-5-5L2 17" />
                            <path d="M16 7h6v6" />
                          </svg>
                          {roomy && <span className="text-ink">{formatLek(day.total)}</span>}
                        </span>
                      )}
                      <div
                        title={formatLek(day.total)}
                        style={{ height: Math.max(y(day.total), 2) }}
                        className="w-[min(24px,70%)] rounded-t bg-accent"
                      />
                    </>
                  )}
                  {day.kind === "missing" &&
                    (roomy ? (
                      <span className="mb-1 text-[11.5px] text-ink-muted">{t.missing}</span>
                    ) : (
                      <div title={t.missing} className="mb-px h-3 w-[min(24px,70%)] rounded-t border border-dashed border-ink-muted/60" />
                    ))}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex pl-16">
          {chart.map((day) => (
            <div
              key={day.day}
              className={`min-w-0 flex-1 text-center text-[11.5px] ${day.kind === "rest" ? "text-time" : "text-ink-muted"}`}
            >
              {day.kind === "rest" ? (roomy ? `${day.day} · ${t.restDay}` : t.restDay) : day.day}
            </div>
          ))}
        </div>
        {!roomy && (
          <p className="pl-16 text-[11.5px] text-ink-muted">
            <span className="mr-1 inline-block h-2.5 w-3 rounded-t-sm border border-dashed border-ink-muted/60 align-[-1px]" />
            {t.missing} · {t.restDay} = {labels.project.restDayName}
          </p>
        )}
      </div>
    </section>
  );
}

/** "Ku shkojnë paratë" — materials vs labor, then the biggest single items. */
export function MoneyBreakdown({
  split,
  items,
}: {
  split: ProjectOverview["split"];
  items: ProjectOverview["items"];
}) {
  const total = split.materials + split.labor;
  const materialsShare = share(split.materials, total);
  const biggest = items[0]?.total ?? 0;

  return (
    <section className={`${card} flex flex-col gap-3 px-4 py-3.5 sm:gap-3.5 lg:w-[420px] lg:shrink-0 lg:px-[22px] lg:py-[18px]`}>
      <h2 className="text-[15px] font-bold sm:text-base">{t.whereMoneyGoes}</h2>
      {total === 0 ? (
        <p className="text-sm text-ink-muted">{t.nothingYet}</p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <div className="flex h-3 gap-0.5 overflow-hidden rounded sm:h-3.5">
              {split.materials > 0 && <div style={{ width: `${materialsShare * 100}%` }} className="bg-accent" />}
              {split.labor > 0 && <div className="flex-1 bg-labor" />}
            </div>
            <div className="flex flex-col gap-1 text-[12.5px] sm:text-[13px]">
              <Legend color="bg-accent" label={t.materials} amount={split.materials} pct={percent(materialsShare)} />
              <Legend color="bg-labor" label={t.labor} amount={split.labor} pct={100 - percent(materialsShare)} />
            </div>
          </div>
          <div className="flex flex-col gap-2.5 border-t border-line pt-2.5 sm:gap-3 sm:pt-3">
            <h3 className="hidden text-xs font-semibold tracking-[0.03em] text-ink-muted uppercase lg:block">
              {t.biggest}
            </h3>
            {items.map((item, index) => (
              <div key={`${item.kind}-${item.name}`} className={`flex flex-col gap-1 sm:gap-[5px] ${index >= 3 ? "hidden lg:flex" : ""}`}>
                <div className="flex justify-between gap-3 text-[13px] sm:text-[13.5px]">
                  <span className="font-semibold">{item.name}</span>
                  <span className="tabular-nums">{formatLek(item.total)}</span>
                </div>
                <div className="flex h-[7px] sm:h-2">
                  <div
                    style={{ width: `${share(item.total, biggest) * 100}%` }}
                    className={`rounded-r ${item.kind === "material" ? "bg-accent" : "bg-labor"}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function Legend({ color, label, amount, pct }: { color: string; label: string; amount: number; pct: number }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-[3px] ${color}`} />
      {label} <strong>{formatLek(amount)}</strong> · {pct}%
    </span>
  );
}
