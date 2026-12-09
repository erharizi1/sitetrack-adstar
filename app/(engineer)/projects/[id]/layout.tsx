import { notFound } from "next/navigation";
import { canOpenProject, requireRole } from "@/lib/auth";
import { todayInAlbania } from "@/lib/dates";
import { loadProjectHeader } from "@/lib/project-overview";
import { ProjectHeader } from "./_components/ProjectHeader";

/**
 * The project's header and tabs, around whichever tab is open. Each tab's
 * page checks access again — a layout alone isn't a safe place for that.
 */
export default async function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requireRole(["engineer", "owner"]);
  // Someone else's project looks the same as one that doesn't exist.
  if (!canOpenProject(profile, id)) notFound();

  const header = await loadProjectHeader(id, todayInAlbania());
  if (!header) notFound();

  return (
    <>
      <ProjectHeader {...header} />
      {children}
    </>
  );
}
