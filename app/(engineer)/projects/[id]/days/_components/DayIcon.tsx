/** The small status marks used on the calendar, its legend and the day panel. */
export type DayIconName = "approved" | "submitted" | "rejected" | "missing" | "aboveAverage" | "marker";

const PATHS: Record<DayIconName, { color: string; width: number; d: React.ReactNode }> = {
  approved: { color: "text-good", width: 2.6, d: <path d="M20 6L9 17l-5-5" /> },
  submitted: {
    color: "text-steel",
    width: 2.4,
    d: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
  rejected: { color: "text-danger", width: 2.6, d: <path d="M18 6L6 18M6 6l12 12" /> },
  missing: {
    color: "text-warn",
    width: 2.4,
    d: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12h8" />
      </>
    ),
  },
  aboveAverage: {
    color: "text-warn",
    width: 2.4,
    d: (
      <>
        <path d="M22 7l-8.5 8.5-5-5L2 17" />
        <path d="M16 7h6v6" />
      </>
    ),
  },
  marker: {
    color: "text-ink",
    width: 2.2,
    d: (
      <>
        <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
        <path d="M4 22v-7" />
      </>
    ),
  },
};

export function DayIcon({ name, size = 15 }: { name: DayIconName; size?: number }) {
  const icon = PATHS[name];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={icon.width}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${icon.color}`}
      aria-hidden
    >
      {icon.d}
    </svg>
  );
}
