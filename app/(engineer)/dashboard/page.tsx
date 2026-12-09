import Link from "next/link";
import { openableProjects, requireRole } from "@/lib/auth";
import { labels } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

/**
 * A stand-in until the real Paneli (feature/engineer-dashboard): just the
 * projects you can open, each linking to its page.
 */
export default async function EngineerDashboardPage() {
  const profile = await requireRole(["engineer", "owner"]);
  const projects = await prisma.project.findMany({
    where: openableProjects(profile),
    orderBy: { name: "asc" },
    select: { id: true, name: true, location: true },
  });

  return (
    <div className="flex flex-col gap-4 px-5 py-8 sm:px-10">
      <h1 className="text-xl font-semibold">{labels.dashboard.projects}</h1>
      {projects.length === 0 ? (
        <p className="text-sm text-ink-muted">{labels.dashboard.noProjects}</p>
      ) : (
        <ul className="flex max-w-xl flex-col gap-2.5">
          {projects.map((project) => (
            <li key={project.id}>
              <Link
                href={`/projects/${project.id}`}
                className="flex min-h-14 items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3"
              >
                <span className="flex flex-col">
                  <span className="font-semibold">{project.name}</span>
                  <span className="text-[13px] text-ink-muted">{project.location}</span>
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-ink-muted" aria-hidden>
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
